import { api } from 'sdk';
import { ensureChat, removeChat, updateChat } from '../lib/chats.js';
import { esc } from '../lib/panel.js';

// The bot was added to / removed from a chat, or its rights changed.
export default async function (upd) {
  const { chat, from, new_chat_member: me } = upd;
  if (chat.type === 'private') return;

  if (['left', 'kicked'].includes(me.status)) {
    await removeChat(chat.id);
    return;
  }

  const row = await ensureChat(chat, from?.id ?? null);
  if (!row.ownerId && from && !from.is_bot) await updateChat(chat.id, { ownerId: from.id });

  if (from && !from.is_bot) {
    const note = chat.type === 'channel'
      ? 'I will react to every new post.'
      : 'Reactions are <b>off</b> in groups by default — turn them on in /chats.';
    try {
      await api.sendMessage({
        chat_id: from.id,
        parse_mode: 'HTML',
        text: `✅ Connected to <b>${esc(chat.title)}</b>. ${note}\n\nSend /chats to choose emoji and mode.`,
      });
    } catch (_) { /* the user never opened a chat with the bot — nothing to do */ }
  }
}
