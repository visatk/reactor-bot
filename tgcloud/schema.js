import { table, integer, text, boolean, json, index, sql } from 'sdk/db';

// One row per chat (channel / group / supergroup) the bot has been added to.
export const chats = table('chats', {
  chatId:  integer('chat_id').primaryKey(),
  type:    text('type').notNull(),                       // channel | group | supergroup
  title:   text('title'),
  ownerId: integer('owner_id'),                          // user who added the bot; may configure it in DM
  enabled: boolean('enabled').notNull().default(true),
  mode:    text('mode').notNull().default('random'),     // random | cycle | fixed
  big:     boolean('big').notNull().default(false),      // big reaction animation
  emojis:  json('emojis'),                               // the pool to pick from
  reacted: integer('reacted').notNull().default(0),
  created: integer('created_at').default(sql`(unixepoch())`),
}, (t) => ({
  ownerIdx: index('idx_chats_owner').on(t.ownerId),
}));
