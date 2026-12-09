import { reactToMessage } from '../lib/react.js';

// Every new post in a channel the bot administers.
export default async function (post) {
  await reactToMessage(post);
}
