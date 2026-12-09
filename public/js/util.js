// Small helpers shared by all views.
export const LANGS = ['en', 'de', 'ru', 'tr', 'pl', 'uk', 'ar', 'nl'];
export const RTL_LANGS = ['ar'];
export const DEFAULT_LANG = 'en';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Pick the string for `lang` from a {en,de,ru,tr} object, falling back to English. */
export function loc(obj, lang) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj[DEFAULT_LANG] ?? '';
}

export function pickLang(saved, navigatorLangs = []) {
  if (LANGS.includes(saved)) return saved;
  for (const l of navigatorLangs) {
    const code = String(l).slice(0, 2).toLowerCase();
    if (LANGS.includes(code)) return code;
  }
  return DEFAULT_LANG;
}

export function formatDuration(range, hoursShort, lang) {
  if (!range) return '';
  const fmt = (n) => (lang === 'en' ? String(n) : String(n).replace('.', ','));
  const [a, b] = range;
  return a === b ? `${fmt(a)} ${hoursShort}` : `${fmt(a)}–${fmt(b)} ${hoursShort}`;
}

export function osmLink([lat, lng], zoom = 16) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;
}

/** First sentence of a text, without its final full stop. A full stop after a digit (Turkish/German
 *  ordinals such as "6. yüzyıl", "6. Jahrhundert") or after "St" is not the end of a sentence. */
export function firstSentence(text) {
  const parts = String(text).split(/(?<![\d])(?<!\bSt)\.\s+/);
  return parts[0].replace(/\.$/, '');
}
