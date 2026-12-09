# Reactor bot (Telegram Serverless)

Reacts to every new post in your channel with an emoji. Runs entirely on Telegram Serverless.

## Deploy

1. In @BotFather: create a bot, open it → **Serverless** → turn it on, copy the CLI access token.
2. Scaffold a project and drop these files in:
   ```bash
   npm create @tgcloud/bot reactor_bot
   cd reactor_bot
   # copy this archive's tgcloud/ folder over the generated one (replace schema.js, add the rest)
   npx tgcloud login
   npx tgcloud push
   npx tgcloud migrate
   npx tgcloud webhook sync     # so Telegram delivers channel_post, my_chat_member, callback_query
   npx tgcloud status           # should say everything is in sync
   ```
3. Add the bot to your channel as an **administrator**, then open the bot and send `/chats`.

## How it works

| File | Job |
|---|---|
| `handlers/channel_post.js` | every channel post → react |
| `handlers/my_chat_member.js` | bot added/removed → connect/forget chat, DM the person who added it |
| `handlers/message.js` | private chat: `/chats`, `/emojis`; groups: `/react_on`, `/react_off` (admins) |
| `handlers/callback_query.js` | settings buttons (on/off, mode, big animation, presets) |
| `lib/react.js` | picks the emoji, calls `setMessageReaction`, handles errors |
| `tasks/react.js` | retries a reaction after Telegram flood control (429) |

Settings per chat: on/off, mode (`random` / `cycle` / `fixed`), big animation, emoji pool.
Channels start **on**; groups start **off** and are switched on by an admin.

## Limits to know

- A bot can set **one** reaction per message, only from Telegram's standard emoji set (no custom or paid reactions). For several different reactions on each post, run the same code on several bots.
- If a channel limits its allowed reactions, the bot only uses emoji the channel allows.
- Albums get one reaction (Telegram applies it to the first item anyway).
- In groups, bots with privacy mode on only see commands. Make the bot an admin, or turn privacy mode off in BotFather, so it sees every message.
- The emoji list in `lib/emojis.js` is the set from Telegram's current docs; add new ones there if Telegram extends it.
