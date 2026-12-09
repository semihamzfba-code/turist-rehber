import { LANGS, RTL_LANGS, DEFAULT_LANG, pickLang } from './util.js';

const cache = {};
let lang = DEFAULT_LANG;

export const getLang = () => lang;

export async function loadLang(l) {
  if (!cache[l]) {
    const res = await fetch(new URL(`../i18n/${l}.json`, import.meta.url));
    if (!res.ok) throw new Error(`i18n ${l}: ${res.status}`);
    cache[l] = await res.json();
  }
  return cache[l];
}

export async function initLang() {
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch { /* storage may be blocked */ }
  const chosen = pickLang(saved, navigator.languages || [navigator.language]);
  await setLang(chosen, false);
  if (chosen !== DEFAULT_LANG) await loadLang(DEFAULT_LANG);
}

export async function setLang(l, persist = true) {
  if (!LANGS.includes(l)) l = DEFAULT_LANG;
  await loadLang(l);
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = RTL_LANGS.includes(l) ? 'rtl' : 'ltr';
  if (persist) { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }
}

/** Translate a UI key, with {name} placeholders. Falls back to English, then to the key. */
export function t(key, vars = {}) {
  const s = cache[lang]?.[key] ?? cache[DEFAULT_LANG]?.[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

/** Apply translations to static markup (data-i18n, data-i18n-aria). */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  const sl = document.getElementById('search-link');
  if (sl) sl.setAttribute('aria-label', t('nav.search'));
  document.title = t('app.name');
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = t('app.tagline');
}
