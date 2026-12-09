import { react } from '../lib/react.js';

// Retry of a reaction that hit Telegram's flood control (see lib/react.js).
export default async function (input) {
  await react(input);
}
