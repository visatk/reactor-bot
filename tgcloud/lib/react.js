import { api, db, cache, kv, tasks, BotApiError } from 'sdk';
import { eq, sql } from 'sdk/db';
import { chats } from '../schema.js';
import { ensureChat, getChat } from './chats.js';
import { PRESETS, normalize } from './emojis.js';

// Messages Telegram doesn't let anyone react to — skip without spending an API call.
const SERVICE_KEYS = [
  'new_chat_members', 'left_chat_member', 'new_chat_title', 'new_chat_photo', 'delete_chat_photo',
  'group_chat_created', 'supergroup_chat_created', 'channel_chat_created', 'pinned_message',
  'message_auto_delete_timer_changed', 'migrate_to_chat_id', 'migrate_from_chat_id',
];

// Entry point for a freshly received channel post / group message.
export async function reactToMessage(message) {
  if (SERVICE_KEYS.some((k) => k in message)) return;

  const chat = await ensureChat(message.chat);
  if (!chat.enabled) return;

  // An album arrives as N messages, but Telegram puts the reaction on the first one anyway.
  if (message.media_group_id &&
      !(await cache.add(`mg:${chat.chatId}:${message.media_group_id}`, 1, { ttl: 600 }))) return;

  await react({ chatId: chat.chatId, messageId: message.message_id });
}

// Also used by tasks/react.js for retries after flood control.
export async function react({ chatId, messageId, tries = 0, avoid = [] }) {
  const chat = await getChat(chatId);
  if (!chat || !chat.enabled) return;

  const emoji = await pickEmoji(chat, avoid);
  if (!emoji) return;

  try {
    await api.setMessageReaction({
      chat_id: chatId,
      message_id: messageId,
      reaction: [{ type: 'emoji', emoji }],
      is_big: !!chat.big,
    });
  } catch (e) {
    if (!(e instanceof BotApiError)) throw e;

    if (e.code === 429) {                               // flood control: try again later
      if (tries < 5) {
        const wait = Math.min((e.parameters?.retry_after ?? 5) + 1, 3600);
        await tasks.enqueue('react', { chatId, messageId, tries: tries + 1 }, { delay: wait });
      }
      return;
    }
    if (e.code === 400 && /REACTION_INVALID/i.test(e.description)) {
      // The chat doesn't allow this emoji (admins limit reactions). Re-read the
      // chat's allowed list and try another emoji.
      await cache.delete(`avail:${chatId}`);
      if (tries < 2) return react({ chatId, messageId, tries: tries + 1, avoid: [...avoid, emoji] });
      return;
    }
    if (e.code === 400) return;                         // message deleted / can't be reacted to
    if (e.code === 403) { console.log(`no access to ${chatId}: ${e.description}`); return; }
    throw e;
  }

  try {                                                 // stats must never break reacting
    await db.update(chats).set({ reacted: sql`${chats.reacted} + 1` }).where(eq(chats.chatId, chatId)).run();
  } catch (_) { /* ignore */ }
}

async function pickEmoji(chat, avoid) {
  let pool = chat.emojis?.length ? chat.emojis : PRESETS.classic;

  const avail = await availableEmoji(chat.chatId);      // null = everything is allowed
  if (avail) {
    const ok = pool.filter((e) => avail.includes(e));
    pool = ok.length ? ok : avail;                      // nothing in the pool is allowed: use whatever the chat allows
  }
  pool = pool.filter((e) => !avoid.includes(e));
  if (!pool.length) return null;

  if (chat.mode === 'fixed') return pool[0];
  if (chat.mode === 'cycle') {
    const n = await kv.incr(`cycle:${chat.chatId}`);
    return pool[(n - 1) % pool.length];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

// Emoji the chat allows as reactions. null = no restriction (field omitted).
async function availableEmoji(chatId) {
  let hit = await cache.get(`avail:${chatId}`);
  if (!hit) {
    const info = await api.getChat({ chat_id: chatId });
    const list = info.available_reactions;
    hit = list == null
      ? { all: true }
      : { list: list.filter((r) => r.type === 'emoji').map((r) => normalize(r.emoji)) };
    await cache.set(`avail:${chatId}`, hit, { ttl: 600 });
  }
  return hit.all ? null : hit.list;
}
