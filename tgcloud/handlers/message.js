import { api, kv } from 'sdk';
import { ensureChat, getChat, updateChat, listOwned } from '../lib/chats.js';
import { reactToMessage } from '../lib/react.js';
import { parseEmojis } from '../lib/emojis.js';
import { HELP, homeView, chatView, esc } from '../lib/panel.js';

const say = (chat_id, text, extra = {}) => api.sendMessage({ chat_id, text, parse_mode: 'HTML', ...extra });

export default async function (message) {
  if (message.chat.type === 'private') return privateChat(message);
  return groupChat(message);
}

// ── Groups: react to every message once enabled; admins switch it with a command ──
async function groupChat(message) {
  const cmd = parseCommand(message.text);
  if (cmd && (cmd.name === 'react_on' || cmd.name === 'react_off')) {
    if (!(await isAdmin(message))) return;
    const chat = await ensureChat(message.chat, message.from?.id ?? null);
    const patch = { enabled: cmd.name === 'react_on' };
    if (!chat.ownerId && message.from && !message.from.is_bot) patch.ownerId = message.from.id;
    await updateChat(chat.chatId, patch);
    return say(message.chat.id, patch.enabled ? '🟢 Reactions are on.' : '⚪ Reactions are off.');
  }
  await reactToMessage(message);
}

async function isAdmin(message) {
  if (message.sender_chat?.id === message.chat.id) return true;          // anonymous admin
  if (!message.from) return false;
  const m = await api.getChatMember({ chat_id: message.chat.id, user_id: message.from.id });
  return m.status === 'creator' || m.status === 'administrator';
}

// ── Private chat: settings ──
async function privateChat(message) {
  const cmd = parseCommand(message.text);
  const uid = message.from.id;
  if (!cmd) return;

  if (cmd.name === 'start' || cmd.name === 'help') return say(uid, HELP);

  if (cmd.name === 'chats') {
    const view = homeView(await listOwned(uid));
    return say(uid, view.text, { reply_markup: view.reply_markup });
  }

  if (cmd.name === 'emojis') {
    const chatId = await kv.get(`sel:${uid}`);
    const chat = chatId && (await getChat(chatId));
    if (!chat || chat.ownerId !== uid) return say(uid, 'Open a chat first: send /chats and tap one.');

    const list = parseEmojis(cmd.args);
    if (!list.length) return say(uid, 'I found no emoji I can react with. Try for example: /emojis 🔥👍❤🎉');

    await updateChat(chat.chatId, { emojis: list });
    const view = chatView(await getChat(chat.chatId));
    return say(uid, `Saved for <b>${esc(chat.title)}</b>.\n\n${view.text}`, { reply_markup: view.reply_markup });
  }
}

function parseCommand(text) {
  const m = /^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(text ?? '');
  return m ? { name: m[1].toLowerCase(), args: m[2] ?? '' } : null;
}
