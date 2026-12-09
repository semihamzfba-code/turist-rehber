import { initLang, setLang, getLang, applyStatic, t } from './i18n.js';
import { startRouter } from './router.js';
import { esc } from './util.js';
import * as prefs from './lib/prefs.js';
import { onCityChange } from './data.js';

const views = {
  home: () => import('./views/home.js'),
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
  transport: () => import('./views/cards.js'),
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
const tabOf = { home: 'home', places: 'places', place: 'places', map: 'map', routes: 'routes', route: 'routes',
  more: 'more', practical: 'more', phrases: 'more', food: 'more', season: 'more', culture: 'more', safety: 'more',
  currency: 'more', tips: 'more', emergency: 'more', transport: 'more',
  search: 'home', mine: 'more', nearby: 'places', settings: 'more',
  'add-business': 'more', premium: 'more', privacy: 'more', terms: 'more', contact: 'more' };

const main = document.getElementById('main');

// Skeleton shown at once on every navigation, so the screen is never blank while a view loads its data.
const LIST_VIEWS = new Set(['places', 'routes', 'food', 'search', 'mine', 'nearby', 'more', 'season', 'phrases', 'culture', 'safety', 'practical', 'transport', 'tips', 'emergency', 'map']);
function skeleton(name) {
  const bar = (w = '100%', h = '14px') => `<div class="sk" style="width:${w};height:${h}"></div>`;
  const card = `<div class="sk-card">${bar('55%', '18px')}${bar('90%')}</div>`;
  let body;
  if (name === 'home') body = `<div class="sk sk-hero"></div><div class="sk-grid">${'<div class="sk sk-tile"></div>'.repeat(6)}</div>${card}${card}`;
  else if (name === 'place' || name === 'route') body = `<div class="sk sk-hero"></div>${bar('70%', '26px')}${bar()}${bar('85%')}${bar('60%')}`;
  else if (LIST_VIEWS.has(name)) body = `${bar('45%', '28px')}${card.repeat(5)}`;
  else body = `${bar('50%', '28px')}${bar()}${bar('90%')}${bar('75%')}`;
  return `<div class="skeleton" role="status" aria-busy="true"><span class="sr">${esc(t('common.loading'))}</span><div aria-hidden="true">${body}</div></div>`;
}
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
  main.innerHTML = skeleton(route.name);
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
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

async function boot() {
  prefs.apply();
  prefs.watchSystem();
  await initLang();
  applyStatic();
  const sel = document.getElementById('lang-select');
  sel.value = getLang();
  sel.addEventListener('change', async () => {
    await setLang(sel.value);
    applyStatic();
    document.getElementById('announcer').textContent = t('a11y.updated');
    render(current, { focus: false });
  });
  onCityChange(() => render(current, { focus: false }));
  startRouter((r) => render(r));
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.Capacitor?.isNativePlatform?.()) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
}
boot();
