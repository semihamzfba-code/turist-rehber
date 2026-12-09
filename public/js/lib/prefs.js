// Display preferences, stored on this device only: theme (auto/light/dark) and text size.
export const THEMES = ['auto', 'light', 'dark'];
export const SIZES = ['normal', 'large', 'xlarge'];
const KEY = 'prefs.v1';

export function load() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* ignore */ }
  return { theme: THEMES.includes(p.theme) ? p.theme : 'auto', size: SIZES.includes(p.size) ? p.size : 'normal' };
}

export function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be blocked */ }
}

export function resolveTheme(theme, prefersDark) {
  return theme === 'auto' ? (prefersDark ? 'dark' : 'light') : theme;
}

export function apply(p = load()) {
  const de = document.documentElement;
  const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = resolveTheme(p.theme, dark);
  de.dataset.theme = p.theme;
  de.dataset.themeResolved = resolved;
  de.dataset.text = p.size;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = resolved === 'dark' ? '#0a3c4c' : '#0b6e8a';
}

export function set(partial) {
  const next = { ...load(), ...partial };
  save(next);
  apply(next);
  return next;
}

export function watchSystem() {
  if (typeof matchMedia !== 'function') return;
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => apply());
}
