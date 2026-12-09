import { api, kv, BotApiError } from 'sdk';
import { getChat, updateChat, listOwned } from '../lib/chats.js';
import { chatView, homeView } from '../lib/panel.js';
import { PRESETS, MODES } from '../lib/emojis.js';

// Button taps in the settings panel (private chat with the bot).
export default async function (cq) {
  const msg = cq.message;
  const [op, a, b] = String(cq.data ?? '').split(':');
  if (!msg) return api.answerCallbackQuery({ callback_query_id: cq.id });

  let view;
  if (op === 'h') {
    view = homeView(await listOwned(cq.from.id));
  } else {
    const chatId = Number(a);
    const chat = await getChat(chatId);
    if (!chat || chat.ownerId !== cq.from.id) {
      return api.answerCallbackQuery({ callback_query_id: cq.id, text: 'This chat is not yours to configure.', show_alert: true });
    }
    if (op === 'c') await kv.set(`sel:${cq.from.id}`, chatId);                       // remembered for /emojis
    if (op === 't') await updateChat(chatId, { enabled: !chat.enabled });
    if (op === 'm' && MODES.includes(b)) await updateChat(chatId, { mode: b });
    if (op === 'b') await updateChat(chatId, { big: !chat.big });
    if (op === 'p' && PRESETS[b]) await updateChat(chatId, { emojis: PRESETS[b] });
    view = chatView(await getChat(chatId));
  }

  try {
    await api.editMessageText({
      chat_id: msg.chat.id,
      message_id: msg.message_id,
      parse_mode: 'HTML',
      text: view.text,
      reply_markup: view.reply_markup ?? { inline_keyboard: [] },
    });
  } catch (e) {
    if (!(e instanceof BotApiError && e.code === 400)) throw e;                      // "message is not modified"
  }
  await api.answerCallbackQuery({ callback_query_id: cq.id });
}
