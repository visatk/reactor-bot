import { db, cache } from 'sdk';
import { eq } from 'sdk/db';
import { chats } from '../schema.js';
import { PRESETS } from './emojis.js';

const key = (id) => `chat:${id}`;

export async function getChat(id) {
  const hit = await cache.get(key(id));          // cache may be empty at any time; DB is the truth
  if (hit) return hit;
  const row = await db.select().from(chats).where(eq(chats.chatId, id)).get();
  if (row) await cache.set(key(id), row, { ttl: 300 });
  return row;
}

// Make sure a row exists. Channels start enabled; groups start off (opt-in).
export async function ensureChat(chat, ownerId = null) {
  const existing = await getChat(chat.id);
  if (existing) return existing;
  await db.insert(chats).values({
    chatId: chat.id,
    type: chat.type,
    title: chat.title ?? chat.username ?? String(chat.id),
    ownerId,
    enabled: chat.type === 'channel',
    emojis: PRESETS.classic,
  }).onConflictDoNothing({ target: chats.chatId }).run();
  return getChat(chat.id);
}

export async function updateChat(id, patch) {
  await db.update(chats).set(patch).where(eq(chats.chatId, id)).run();
  await cache.delete(key(id));
}

export async function removeChat(id) {
  await db.delete(chats).where(eq(chats.chatId, id)).run();
  await cache.delete(key(id));
}

export function listOwned(userId) {
  return db.select().from(chats).where(eq(chats.ownerId, userId)).all();
}
