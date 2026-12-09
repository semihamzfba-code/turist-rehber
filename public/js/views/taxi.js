import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { defaultCity } from '../data.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const data = await (await fetch(new URL('../data/taxi.json', import.meta.url))).json();
  if (stale()) return;
  const tar = data.tariffs[city] || {};
  const q = encodeURIComponent(data.official_search[city] || 'taksi ücret tarifesi');
  const val = (v) => (v == null ? '' : String(v));
  el.innerHTML = `
    <a class="back" href="#/transport">${icon('arrow-left')} ${esc(t('section.transport'))}</a>
    <h1>${esc(t('taxi.title'))}</h1>
    <p class="lead">${esc(t('taxi.desc'))}</p>
    <div class="curresult" aria-live="polite"><p class="result big"><span class="rin">${esc(t('taxi.estimate'))}</span><span class="rout" id="tx-out">–</span></p></div>
    ${tar.open == null || tar.per_km == null ? `<p class="note">${esc(t('taxi.no_tariff'))}</p>` : ''}
    <div class="form">
      <label for="tx-km">${esc(t('taxi.distance'))}</label><input id="tx-km" type="text" inputmode="decimal" autocomplete="off" value="${esc(new URLSearchParams((location.hash.split('?')[1]) || '').get('km') || '10')}">
      <label for="tx-open">${esc(t('taxi.open'))}</label><input id="tx-open" type="text" inputmode="decimal" autocomplete="off" value="${esc(val(tar.open))}">
      <label for="tx-pk">${esc(t('taxi.per_km'))}</label><input id="tx-pk" type="text" inputmode="decimal" autocomplete="off" value="${esc(val(tar.per_km))}">
      <label for="tx-min">${esc(t('taxi.min'))}</label><input id="tx-min" type="text" inputmode="decimal" autocomplete="off" value="${esc(val(tar.min))}">
    </div>
    <p class="foot">${tar.updated ? esc(t('taxi.tariff_date', { date: tar.updated })) + ' · ' : ''}${esc(t('taxi.caveat'))}</p>
    <p><a class="btn secondary" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">${icon('external-link')}${esc(t('taxi.official'))}</a></p>`;
  const n = (id) => Number(String(el.querySelector(id).value).trim().replace(',', '.'));
  const draw = () => {
    const km = n('#tx-km'); const open = n('#tx-open'); const pk = n('#tx-pk'); const min = n('#tx-min') || 0;
    const out = el.querySelector('#tx-out');
    if (![km, open, pk].every(Number.isFinite) || km < 0 || el.querySelector('#tx-open').value.trim() === '' || el.querySelector('#tx-pk').value.trim() === '') { out.textContent = '–'; return; }
    const total = Math.max(open + km * pk, min);
    out.textContent = `≈ ${new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(Math.round(total))} TRY`;
  };
  el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
  draw();
}
