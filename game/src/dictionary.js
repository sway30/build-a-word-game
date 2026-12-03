// Word validation with no network and no library: words.txt (beside index.html) holds base words
// tagged by part of speech, and this module grows each into its real forms with English spelling
// rules: plurals (fox -> foxes, berry -> berries), verb forms (hop -> hopped, hopping, hopper;
// bake -> baked, baking), comparatives (big -> bigger, biggest), adverbs (quick -> quickly) and the
// re-/un- prefixes (redo, unkind). Every form goes into one Set, and every prefix of every form into
// another, so the board solver can prune a path the moment no word starts with it.

const words = new Set();
const prefixes = new Set();

const isVowel = (ch) => 'aeiou'.includes(ch);
const vowelGroups = (word) => (word.match(/[aeiouy]+/g) ?? []).length;

/** stop -> stopp: a short word ending consonant-vowel-consonant doubles its last letter. */
function doubled(word) {
  const n = word.length;
  if (n < 3 || vowelGroups(word) !== 1) return word;
  const [a, b, c] = word.slice(-3);
  if (!isVowel(a) && isVowel(b) && !isVowel(c) && !'wxy'.includes(c)) return word + c;
  return word;
}

export function plural(word) {
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

/** A suffix that starts with a vowel (-ed, -er, -est, -ing) with the stem's spelling changes. */
function suffixed(word, suffix) {
  if (suffix === 'ing') {
    if (word.endsWith('ie')) return `${word.slice(0, -2)}ying`;
    if (/[^eoy]e$/.test(word)) return `${word.slice(0, -1)}ing`;
    return `${doubled(word)}ing`;
  }
  if (word.endsWith('e')) return word + suffix.slice(1);
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}i${suffix}`;
  return doubled(word) + suffix;
}

function adverb(word) {
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ily`;
  if (/[^aeiou]le$/.test(word)) return `${word.slice(0, -1)}y`;
  return `${word}ly`;
}

/** Every form a tagged base word stands for. */
export function formsOf(tag, word) {
  switch (tag) {
    case 'N':
      return [word, plural(word)];
    case 'V': {
      const forms = [word, plural(word), suffixed(word, 'ed'), suffixed(word, 'ing'), suffixed(word, 'er')];
      if (word.length >= 3 && !word.startsWith('re')) forms.push(...forms.slice(0, 4).map((form) => `re${form}`));
      return forms;
    }
    case 'I':
      return [word, plural(word), suffixed(word, 'ing')];
    case 'A': {
      const forms = [word, adverb(word)];
      if (word.length <= 6) forms.push(suffixed(word, 'er'), suffixed(word, 'est'));
      if (word.length >= 4) forms.push(`un${word}`);
      return forms;
    }
    default:
      return [word];
  }
}

function add(word) {
  if (word.length < 3 || word.length > 12) return;
  words.add(word);
  for (let i = 1; i < word.length; i += 1) prefixes.add(word.slice(0, i));
}

/** Fill the dictionary from words.txt's text: lines of "TAG word word ...", # for comments. */
export function buildDictionary(text) {
  for (const line of text.split('\n')) {
    const tokens = line.trim().split(/\s+/);
    const tag = tokens.shift();
    if (!tag || tag.startsWith('#')) continue;
    for (const token of tokens) {
      if (/^[a-z]+$/.test(token)) for (const form of formsOf(tag, token)) add(form);
    }
  }
  return words.size;
}

export async function loadDictionary(url = './words.txt') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`words.txt: ${response.status}`);
  return buildDictionary(await response.text());
}

export const isWord = (word) => words.has(word.toLowerCase());
export const isPrefix = (text) => prefixes.has(text.toLowerCase()) || words.has(text.toLowerCase());
export const dictionarySize = () => words.size;
