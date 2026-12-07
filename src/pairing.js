const storageKey = 'boc-cap/session-v1';

const initialSession = {
  men: '',
  women: '',
  mode: 'badminton',
  pairs: [],
};

export function parseNames(text) {
  return text.split(/\r\n|\n|\r/).flatMap((line, index) => {
    const name = line.trim();
    return name ? [{ name, index }] : [];
  });
}

export function randomIndex(count) {
  const range = 2 ** 32;
  const limit = range - range % count;
  const randomValue = new Uint32Array(1);

  do {
    crypto.getRandomValues(randomValue);
  } while (randomValue[0] >= limit);

  return randomValue[0] % count;
}

export function drawName(text, candidates) {
  const { name, index } = candidates[randomIndex(candidates.length)];
  const lines = text.split(/\r\n|\n|\r/);
  lines.splice(index, 1);
  return { name, remaining: lines.join('\n') };
}

export function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (typeof saved?.men === 'string' && typeof saved.women === 'string' && Array.isArray(saved.pairs)) {
      return {
        men: saved.men,
        women: saved.women,
        mode: saved.mode === 'pickleball' ? 'pickleball' : 'badminton',
        pairs: saved.pairs
          .filter((pair) => typeof pair?.man === 'string' && typeof pair.woman === 'string')
          .map((pair) => ({ ...pair, mode: pair.mode === 'pickleball' ? 'pickleball' : 'badminton' })),
      };
    }
  } catch {
    // Storage can be unavailable in private or embedded browsing.
  }
  return initialSession;
}

export function saveSession(session) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    // The current session continues in memory when storage is unavailable.
  }
}
