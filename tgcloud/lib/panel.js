import { PRESETS, MODES } from './emojis.js';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const HELP =
`<b>Reactor bot</b> — reacts to every post in your channel.

1. Add me to your channel as an <b>administrator</b>.
2. Send /chats here to choose emoji and mode.

<b>Commands</b>
/chats — your connected chats
/emojis 🔥👍❤ — set the emoji pool for the chat you opened
In groups (admins): /react_on · /react_off

I can set one reaction per post, from Telegram's standard emoji set.`;

const icon = (type) => (type === 'channel' ? '📢' : '👥');

export function homeView(rows) {
  if (!rows.length) {
    return {
      text: '<b>No chats connected yet.</b>\n\nAdd me as an <b>administrator</b> to your channel (or group), then send /chats again.',
    };
  }
  return {
    text: '<b>Your chats</b>\nPick one to configure:',
    reply_markup: {
      inline_keyboard: rows.map((r) => [{
        text: `${icon(r.type)} ${r.title ?? r.chatId}${r.enabled ? '' : ' · off'}`,
        callback_data: `c:${r.chatId}`,
      }]),
    },
  };
}

export function chatView(chat) {
  const id = chat.chatId;
  const pool = chat.emojis?.length ? chat.emojis : PRESETS.classic;
  const text =
`<b>${esc(chat.title)}</b>
Status: ${chat.enabled ? '🟢 on' : '⚪ off'}
Mode: <b>${chat.mode}</b> · Big animation: <b>${chat.big ? 'yes' : 'no'}</b>
Emoji: ${pool.join(' ')}
Reacted to ${chat.reacted} posts

<i>random</i> = any emoji from the pool · <i>cycle</i> = in order · <i>fixed</i> = always the first
Custom pool: send /emojis 🔥👍❤`;

  return {
    text,
    reply_markup: {
      inline_keyboard: [
        [{ text: chat.enabled ? '⏸ Turn off' : '▶️ Turn on', callback_data: `t:${id}` }],
        MODES.map((m) => ({ text: (chat.mode === m ? '✓ ' : '') + m, callback_data: `m:${id}:${m}` })),
        [{ text: (chat.big ? '✓ ' : '') + 'Big animation', callback_data: `b:${id}` }],
        Object.entries(PRESETS).map(([name, list]) => ({ text: `${list[0]} ${name}`, callback_data: `p:${id}:${name}` })),
        [{ text: '‹ Back', callback_data: 'h' }],
      ],
    },
  };
}
