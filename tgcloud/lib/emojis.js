// Emoji a bot may use as a reaction (Bot API ReactionTypeEmoji). Bots can't use
// custom or paid reactions, and can set at most ONE reaction per message.
// If Telegram adds emoji later, add them here.
const strip = (s) => s.replace(/\uFE0F/g, '');

export const ALLOWED = [
  '👍','👎','❤','🔥','🥰','👏','😁','🤔','🤯','😱','🤬','😢','🎉','🤩','🤮','💩','🙏','👌','🕊','🤡',
  '🥱','🥴','😍','🐳','❤‍🔥','🌚','🌭','💯','🤣','⚡','🍌','🏆','💔','🤨','😐','🍓','🍾','💋','🖕','😈',
  '😴','😭','🤓','👻','👨‍💻','👀','🎃','🙈','😇','😨','🤝','✍','🤗','🫡','🎅','🎄','☃','💅','🤪','🗿',
  '🆒','💘','🙉','🦄','😘','💊','🙊','😎','👾','🤷‍♂','🤷','🤷‍♀','😡',
].map(strip);

export const PRESETS = {
  classic: ['👍', '❤', '🔥', '🎉'],
  hype:    ['🔥', '💯', '⚡', '🏆', '🤩'],
  love:    ['❤', '🥰', '😍', '😘', '💘'],
  fun:     ['😁', '🤣', '🤪', '😎', '🤯'],
};

export const MODES = ['random', 'cycle', 'fixed'];

// Longest first, so "❤‍🔥" wins over "❤" and "🤷‍♂" over "🤷".
const BY_LENGTH = [...ALLOWED].sort((a, b) => b.length - a.length);

// Free-form text -> de-duplicated list of valid reaction emoji, in order.
export function parseEmojis(input) {
  const s = strip(String(input ?? ''));
  const out = [];
  for (let i = 0; i < s.length; ) {
    const hit = BY_LENGTH.find((e) => s.startsWith(e, i));
    if (hit) { if (!out.includes(hit)) out.push(hit); i += hit.length; }
    else i += 1;
  }
  return out;
}

export const normalize = strip;
