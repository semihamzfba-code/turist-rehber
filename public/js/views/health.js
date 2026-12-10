// Health and emergency screen for cities that have a "health" file (Alanya). 112 is the biggest thing on the screen.
import { esc, loc } from '../util.js';
import { icon } from '../lib/icons.js';
import { emojiIcon } from '../lib/ui.js';
import { defaultCity, loadCityFile, loadCities } from '../data.js';
import { loadFacilities, telHref, waHref, mapsSearch } from '../lib/health.js';

const STATE_HOSPITAL = 'Alanya Eğitim ve Araştırma Hastanesi';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const cs = await loadCities();
  if (!cs.cities.find((c) => c.id === city)?.health) { location.replace('#/emergency'); return; }
  const [cards, facilities] = await Promise.all([loadCityFile(city, 'health'), loadFacilities(city)]);
  if (stale()) return;
  const fac = (f) => `<article class="card fac"><h3>${esc(f.ad)}</h3>
    <p><span class="badge">${esc(t('health.type.' + f.tur))}</span>${f.yedi_yirmidort ? `<span class="badge">${esc(t('health.open247'))}</span>` : ''}</p>
    ${f.adres ? `<p>${esc(f.adres)}</p>` : ''}${f.diller ? `<p class="foot">${esc(t('health.langs'))}: ${esc(f.diller)}</p>` : ''}
    <div class="actions">${telHref(f.telefon) ? `<a class="btn" href="${esc(telHref(f.telefon))}">${icon('phone')}${esc(t('health.call_phone'))}</a>` : ''}
    ${waHref(f.whatsapp) ? `<a class="btn secondary" href="${esc(waHref(f.whatsapp))}" target="_blank" rel="noopener">${esc(t('health.whatsapp'))}</a>` : ''}
    ${f.lat != null && f.lng != null ? `<a class="btn secondary" href="https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}" target="_blank" rel="noopener">${icon('navigation')}${esc(t('health.directions'))}</a>` : ''}</div></article>`;
  el.innerHTML = `
    <a class="back" href="#/emergency">← ${esc(t('emergency.title'))}</a>
    <h1>${esc(t('health.title'))}</h1>
    <a class="sos" href="tel:112"><span class="sos-num">112</span><span>${esc(t('health.call'))}</span></a>
    <p class="lead">${esc(t('health.call_desc'))}</p>
    <section class="card fac" id="state-hospital"><h2 class="ct">${esc(t('health.state'))}</h2>
      <h3>${esc(STATE_HOSPITAL)}</h3><p class="foot">${esc(t('health.state_note'))}</p>
      <div class="actions"><a class="btn" href="${esc(mapsSearch(STATE_HOSPITAL + ' Alanya'))}" target="_blank" rel="noopener">${icon('navigation')}${esc(t('health.directions'))}</a></div></section>
    <section class="card fac" id="private-hospitals"><h2 class="ct">${esc(t('health.private'))}</h2><p>${esc(t('health.private_note'))}</p>
      <div class="actions"><a class="btn" href="geo:0,0?q=hospital">${esc(t('health.near_me'))}</a>
      <a class="btn secondary" href="https://www.openstreetmap.org/search?query=hospital" target="_blank" rel="noopener">${esc(t('emergency.hospital_osm'))}</a></div></section>
    ${facilities.length ? `<h2>${esc(t('health.listed'))}</h2><div id="facilities">${facilities.map(fac).join('')}</div>` : ''}
    <h2>${esc(t('health.guide'))}</h2>
    ${cards.map((c, i) => `<details class="acc" ${i === 0 ? 'open' : ''}>
      <summary>${emojiIcon(c.icon)} ${esc(loc(c.title, lang))}</summary>
      <div><p class="multi">${esc(loc(c.body, lang))}</p>${(c.links || []).map((l) => `<p><a class="btn secondary" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(loc(l.label, lang))}</a></p>`).join('')}
      ${c.verify ? `<span class="badge warn">${esc(t('common.verify'))}</span>` : ''}</div></details>`).join('')}
    <p class="note">${esc(t('health.disclaimer'))}</p>`;
}
