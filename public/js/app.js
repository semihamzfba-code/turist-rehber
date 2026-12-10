import { initLang, setLang, getLang, applyStatic, t } from './i18n.js';
import { startRouter } from './router.js';
import { esc } from './util.js';
import * as prefs from './lib/prefs.js';
import { onCityChange } from './data.js';
import { skeleton, watchImages, loadImageManifest } from './lib/ui.js';
import { consumeAuthHash } from './lib/supa.js';
import { refreshContent } from './lib/content.js';
import { refreshCitySettings } from './lib/cities.js';
import { icon } from './lib/icons.js';
import { getHotel } from './lib/hotel.js';

const views = {
  home: () => import('./views/home.js'),
  now: () => import('./views/now.js'),
  hotel: () => import('./views/hotel.js'),
  menu: () => import('./views/menu.js'),
  events: () => import('./views/events.js'),
  event: () => import('./views/events.js'),
  places: () => import('./views/places.js'),
  place: () => import('./views/places.js'),
  map: () => import('./views/map.js'),
  routes: () => import('./views/routes.js'),
  route: () => import('./views/routes.js'),
  more: () => import('./views/more.js'),
  practical: () => import('./views/practical.js'),
  phrases: () => import('./views/phrases.js'),
  food: () => import('./views/food.js'),
  currency: () => import('./views/currency.js'),
  tips: () => import('./views/tips.js'),
  emergency: () => import('./views/emergency.js'),
  health: () => import('./views/health.js'),
  transport: () => import('./views/cards.js'),
  taxi: () => import('./views/taxi.js'),
  restaurants: () => import('./views/biz.js'),
  tours: () => import('./views/biz.js'),
  biz: () => import('./views/biz.js'),
  account: () => import('./views/account.js'),
  admin: () => import('./views/admin.js'),
  search: () => import('./views/search.js'),
  mine: () => import('./views/mine.js'),
  nearby: () => import('./views/nearby.js'),
  season: () => import('./views/season.js'),
  culture: () => import('./views/cards.js'),
  safety: () => import('./views/cards.js'),
  settings: () => import('./views/settings.js'),
  'add-business': () => import('./views/business.js'),
  premium: () => import('./views/premium.js'),
  privacy: () => import('./views/legal.js'),
  terms: () => import('./views/legal.js'),
  contact: () => import('./views/contact.js'),
};
const tabOf = { restaurants: 'restaurants', tours: 'tours', biz: 'restaurants', account: 'more', admin: 'more', home: 'home', now: 'home', hotel: 'more', menu: 'more', events: 'more', event: 'more', places: 'places', place: 'places', map: 'map', routes: 'more', route: 'more',
  more: 'more', practical: 'more', phrases: 'more', food: 'more', season: 'more', culture: 'more', safety: 'more',
  currency: 'more', taxi: 'more', tips: 'more', emergency: 'more', health: 'more', transport: 'more',
  search: 'home', mine: 'more', nearby: 'places', settings: 'more',
  'add-business': 'more', premium: 'more', privacy: 'more', terms: 'more', contact: 'more' };

const main = document.getElementById('main');
let current = { name: 'home', params: [] };
let cleanup = null;
let renderToken = 0;

async function render(route, { focus = true } = {}) {
  current = route;
  const token = ++renderToken;
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  document.querySelectorAll('#tabbar a').forEach((a) => {
    if (a.dataset.tab === tabOf[route.name]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const loader = views[route.name];
  main.innerHTML = skeleton(route.name === 'home' ? 'home' : 'list');
  main.setAttribute('aria-busy', 'true');
  try {
    if (!loader) throw Object.assign(new Error('not found'), { notFound: true });
    const mod = await loader();
    if (token !== renderToken) return;
    const result = await mod.render(main, route, { lang: getLang(), t, stale: () => token !== renderToken });
    if (token !== renderToken) { if (typeof result === 'function') result(); return; }
    cleanup = typeof result === 'function' ? result : null;
  } catch (err) {
    if (token !== renderToken) return;
    if (err.notFound) main.innerHTML = `<h1>${esc(t('notfound.title'))}</h1><p>${esc(t('notfound.body'))}</p><a class="btn" href="#/">${esc(t('nav.home'))}</a>`;
    else { console.error(err); main.innerHTML = `<p class="note" role="alert">${esc(t('common.error'))}</p>`; }
  }
  main.removeAttribute('aria-busy');
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

function hotelFab() {
  let a = document.getElementById('hotel-fab');
  if (!a) { a = document.createElement('a'); a.id = 'hotel-fab'; a.href = '#/hotel'; document.body.appendChild(a); }
  const has = !!getHotel();
  a.hidden = !has;
  a.innerHTML = `${icon('building-2')}<span>${esc(t('hotel.back'))}</span>`;
}

async function boot() {
  watchImages();
  await loadImageManifest();
  prefs.apply();
  prefs.watchSystem();
  await initLang();
  applyStatic();
  const sel = document.getElementById('lang-select');
  sel.value = getLang();
  sel.addEventListener('change', async () => {
    await setLang(sel.value);
    applyStatic(); hotelFab();
    document.getElementById('announcer').textContent = t('a11y.updated');
    render(current, { focus: false });
  });
  onCityChange(() => render(current, { focus: false }));
  hotelFab(); window.addEventListener('hotelchange', hotelFab);
  consumeAuthHash();
  startRouter((r) => render(r));
  // Admin-managed photos/texts: show the last saved copy at once, fetch the newest in the background (silently ignored when offline).
  const CONTENT_VIEWS = new Set(['home', 'places', 'place', 'food', 'routes', 'route', 'now', 'nearby', 'mine', 'search']);
  const syncContent = () => refreshContent().then((changed) => { if (changed && CONTENT_VIEWS.has(current.name)) render(current, { focus: false }); }).catch(() => {});
  // City list (published/hidden, order) set in the admin panel: the last saved copy is used at once, the newest is fetched in the background.
  const syncCities = () => refreshCitySettings().then((changed) => { if (changed && current.name !== 'admin') render(current, { focus: false }); }).catch(() => {});
  const syncAll = () => { syncContent(); syncCities(); };
  syncAll();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncAll(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.Capacitor?.isNativePlatform?.()) {
    // Cache-first service worker: after a new release the first visit still shows the old copy. When the new worker takes over,
    // reload once (only if an old worker was in control, and never while the user is in the admin panel typing) so the update shows at once.
    if (navigator.serviceWorker.controller) {
      let done = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done && current.name !== 'admin') { done = true; location.reload(); } });
    }
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
}
boot();
