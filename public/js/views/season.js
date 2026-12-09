import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile, loadCities } from '../data.js';
import { icon } from '../lib/icons.js';
import { getWeather, codeGroup } from '../lib/weather.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const data = await loadCityFile(city, 'season');
  if (stale()) return;
  const now = new Date().getMonth() + 1;
  const monthName = (m, style = 'long') => new Date(2024, m - 1, 1).toLocaleString(lang, { month: style });
  const range = (r) => (r ? `${r[0]}–${r[1]}` : '–');
  const cur = data.months.find((m) => m.month === now);
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('season.title'))}</h1>
    <div id="wx"></div>
    <p class="note">${esc(loc(data.disclaimer, lang))}</p>
    <table class="season">
      <thead><tr><th scope="col">${esc(t('season.col.month'))}</th><th scope="col">${esc(t('season.col.day'))}</th><th scope="col">${esc(t('season.col.sea'))}</th><th scope="col">${esc(t('season.col.crowds'))}</th></tr></thead>
      <tbody>${data.months.map((m) => `<tr${m.month === now ? ' class="now" aria-current="date"' : ''}>
        <th scope="row">${esc(monthName(m.month))}</th><td>${range(m.day_c)}</td><td>${range(m.sea_c)}</td>
        <td><span class="badge crowd-${m.crowds}">${esc(t('crowds.' + m.crowds))}</span></td></tr>`).join('')}</tbody>
    </table>
    ${cur ? `<h2>${esc(t('season.now'))}: ${esc(monthName(now))}</h2>${profile(data.profiles[cur.profile], lang)}` : ''}
    <h2>${esc(t('season.profiles'))}</h2>
    ${Object.entries(data.profiles).map(([id, p]) => {
      const months = data.months.filter((m) => m.profile === id).map((m) => monthName(m.month, 'short')).join(', ');
      return `<article class="card"><h3>${esc(loc(p.title, lang))}</h3><p class="foot">${esc(t('season.months_of'))}: ${esc(months)}</p>${profile(p, lang, false)}</article>`;
    }).join('')}`;
  loadWeather(el.querySelector('#wx'), city, lang, t, stale);
}

async function loadWeather(box, city, lang, t, stale) {
  const cities = await loadCities();
  const center = cities.cities.find((c) => c.id === city)?.center;
  if (!center) { box.style.minHeight = '0'; return; }
  const w = await getWeather(city, center);
  if (!w || stale()) { if (box.isConnected) box.style.minHeight = '0'; return; }
  const when = new Date(w.at).toLocaleString(lang, { timeStyle: 'short', dateStyle: 'short' });
  box.innerHTML = `<section class="wx card" aria-label="${esc(t('weather.today'))}"><h2 class="ct">${icon('cloud-sun')} ${esc(t('weather.today'))}</h2>
    <p class="wx-main"><span class="wx-t">${w.temp}°</span><span>${esc(t('weather.code.' + codeGroup(w.code)))}</span></p>
    <p class="wx-sub">${esc(t('weather.high_low', { max: w.max, min: w.min }))} · ${esc(t('weather.wind', { w: w.wind }))} · ${esc(t('weather.uv', { uv: w.uv }))}${w.sea != null ? ' · ' + esc(t('weather.sea', { s: w.sea })) : ''}</p>
    <p class="foot">${esc(t('weather.source'))}${w.fresh ? '' : ' · ' + esc(t('weather.saved_at', { time: when }))}</p></section>`;
}

function profile(p, lang, card = true) {
  const body = `<p>${esc(loc(p.expect, lang))}</p><p><strong>${esc(loc({ en: 'What to wear', de: 'Kleidung', ru: 'Что надеть', tr: 'Ne giyilmeli' }, lang))}:</strong> ${esc(loc(p.wear, lang))}</p>`;
  return card ? `<article class="card">${body}</article>` : body;
}

