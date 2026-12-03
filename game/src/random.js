// Seeded randomness (mulberry32): one seed gives the same boards, tiles and relic offers, which is
// what makes the Daily Seed the same puzzle for everyone and the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (list) => list[Math.floor(next() * list.length)],
    /** A key of `table` drawn by the weight `weightOf(value, key)` returns. */
    weighted(table, weightOf) {
      let total = 0;
      for (const key in table) total += weightOf(table[key], key);
      let roll = next() * total;
      for (const key in table) {
        roll -= weightOf(table[key], key);
        if (roll < 0) return key;
      }
      return Object.keys(table)[0];
    },
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
}

/** A 32-bit seed from any text (FNV-1a), e.g. the Daily Seed's date. */
export function seedFromText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** Today's date as YYYY-MM-DD in the player's own time zone. */
export function todayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
