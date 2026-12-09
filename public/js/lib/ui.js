// Shared building blocks: photos, cards, skeletons, section list. One icon set (Lucide), one card style.
import { esc, loc } from '../util.js';
import { icon } from './icons.js';
import { isSponsored } from './sponsor.js';

export const SECTIONS = [
  ['account', 'user', 'section.account', 'section.account.desc'],
  ['now', 'sparkles', 'home.now', 'home.now.sub'],
  ['events', 'calendar', 'section.events', 'section.events.desc'],
  ['menu', 'camera', 'section.menu', 'section.menu.desc'],
  ['hotel', 'building-2', 'section.hotel', 'section.hotel.desc'],
  ['routes', 'route', 'nav.routes', 'routes.desc'],
  ['nearby', 'locate-fixed', 'section.nearby', 'section.nearby.desc'],
  ['mine', 'star', 'section.mine', 'section.mine.desc'],
  ['emergency', 'siren', 'section.emergency', 'section.emergency.desc'],
  ['practical', 'info', 'section.practical', 'section.practical.desc'],
  ['phrases', 'languages', 'section.phrases', 'section.phrases.desc'],
  ['food', 'utensils', 'section.food', 'section.food.desc'],
  ['season', 'cloud-sun', 'section.season', 'section.season.desc'],
  ['culture', 'handshake', 'section.culture', 'section.culture.desc'],
  ['safety', 'shield-check', 'section.safety', 'section.safety.desc'],
  ['transport', 'bus', 'section.transport', 'section.transport.desc'],
  ['currency', 'banknote', 'section.currency', 'section.currency.desc'],
  ['taxi', 'car-taxi-front', 'taxi.title', 'taxi.desc'],
  ['tips', 'receipt', 'section.tips', 'section.tips.desc'],
  ['settings', 'settings', 'section.settings', 'section.settings.desc'],
  ['add-business', 'store', 'section.business', 'section.business.desc'],
  ['premium', 'sparkles', 'section.premium', 'section.premium.desc'],
  ['contact', 'mail', 'section.contact', 'section.contact.desc'],
  ['privacy', 'lock', 'section.privacy', 'section.privacy.desc'],
  ['terms', 'file-text', 'section.terms', 'section.terms.desc'],
];

const CAT_ICON = { history: 'landmark', nature: 'trees', beach: 'umbrella', museum: 'building-2', neighborhood: 'map-pin', town: 'house', activity: 'compass', restaurant: 'utensils', tour: 'ship', food: 'utensils', route: 'route', city: 'map-pin' };

/** Photo with a graceful placeholder: if the file is missing the <img> is removed and the tinted box with an icon stays. */
export function photo(src, alt = '', cat = 'city', cls = '', eager = false) {
  const m = /^img\/(\w+)\/(?:s\/)?(.+)\.webp$/.exec(src);
  const have = !m || !HAVE || (HAVE[m[1]] || []).includes(m[2]);
  return `<span class="ph ${cls}">${icon(CAT_ICON[cat] || 'image')}${have ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : ''}</span>`;
}
let HAVE = null;
/** Load the list of existing photos (img/manifest.json). Without it every photo is tried and a missing one is removed. */
export async function loadImageManifest() {
  try { const r = await fetch(new URL('../../img/manifest.json', import.meta.url)); if (r.ok) HAVE = await r.json(); } catch { /* optional */ }
}
export const placeImg = (id) => `img/places/${id}.webp`;
export const foodImg = (id) => `img/food/${id}.webp`;
/** Small versions (420 px) for cards and strips; the large ones are used on detail screens. */
export const placeThumb = (id) => `img/places/s/${id}.webp`;
export const foodThumb = (id) => `img/food/s/${id}.webp`;
export const cityImg = (id) => `img/cities/${id}.webp`;

/** Remove broken images (placeholder underneath stays visible). Call once at start. */
export function watchImages() {
  document.addEventListener('error', (e) => { if (e.target?.tagName === 'IMG' && e.target.closest('.ph')) e.target.remove(); }, true);
}

export function placeCard(p, lang, t, { compact = false, level = 3 } = {}) {
  const name = loc(p.name, lang);
  return `<a class="pcard${compact ? ' compact' : ''}" href="#/place/${esc(p.id)}">
    ${photo(placeThumb(p.id), '', p.category)}
    <span class="pbody">
      ${isSponsored(p) ? `<span class="badge sponsor">${esc(t('sponsor.label'))}</span>` : ''}
      <h${level}>${esc(name)}</h${level}>
      <p class="oz">${esc(loc(p.ozet, lang))}</p>
      <span class="tags"><span class="badge">${esc(t('category.' + p.category))}</span><span class="badge ${p.entry?.fee === 'free' ? '' : 'warn'}">${esc(t('fee.' + p.entry?.fee))}</span></span>
      <span class="rate" data-rate="${esc(p.id)}" hidden></span>
      ${p.coords ? `<span class="dist hdist" data-hkm="${p.coords[0]},${p.coords[1]}" hidden></span>` : ''}
      ${p.coords ? `<span class="dist" data-km="${p.coords[0]},${p.coords[1]}" hidden></span>` : ''}
    </span></a>`;
}

export function skeleton(kind = 'list') {
  const card = '<div class="sk-card"><div class="sk sk-img"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>';
  if (kind === 'home') return `<div class="sk sk-hero"></div><div class="sk-grid">${'<div class="sk sk-tile"></div>'.repeat(6)}</div><div class="sk sk-line"></div><div class="sk-row">${card.repeat(3)}</div>`;
  return `<div class="sk sk-title"></div>${card.repeat(3)}`;
}

export function section(title, bodyHtml, href, t) {
  return `<section class="hsec"><div class="hhead"><h2>${esc(title)}</h2>${href ? `<a href="${esc(href)}">${esc(t('home.see_all'))}</a>` : ''}</div><div class="hscroll">${bodyHtml}</div></section>`;
}

const EMOJI = { '⚠️': 'triangle-alert', '🚦': 'traffic-cone', '🕌': 'landmark', '☀️': 'sun', '🚕': 'car-taxi-front', '🩺': 'stethoscope', '₺': 'banknote', '🔌': 'plug', '🚑': 'ambulance',
  '💧': 'droplets', '🛂': 'file-text', '🕒': 'clock', '🔎': 'search', '🚩': 'flag', '🚌': 'bus', '✈️': 'plane', '🏥': 'hospital', '👮': 'shield-check', '🎒': 'backpack', '🏛️': 'landmark',
  '💊': 'pill', '🌙': 'moon', '🤝': 'handshake', '🍵': 'coffee', '🛍️': 'shopping-bag', '📷': 'camera', '🇹🇷': 'flag', '🔥': 'flame', '🗺️': 'map', '🚐': 'bus', '👗': 'shirt', '🪸': 'waves',
  '💳': 'credit-card', '🚋': 'tram-front', '🏙️': 'building-2', '🚇': 'train-front', '⛪': 'church', '🪂': 'wind', '⛴️': 'ship', '🚪': 'door-open', '👣': 'footprints', '🍽️': 'utensils',
  '🧳': 'briefcase', '🧖': 'droplets', '📱': 'smartphone', '👕': 'shirt', '👜': 'shopping-bag', '🍸': 'wine', '⛵': 'ship', '🎈': 'wind', '🥾': 'footprints', '🏍️': 'bike', '🖼️': 'image', '🚆': 'train-front' };
/** Lucide icon for the emoji stored in the card data files (emoji are never shown). */
export const emojiIcon = (e) => icon(EMOJI[e] || 'info');
