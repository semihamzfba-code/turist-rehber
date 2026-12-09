import { esc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

const GROUPS = ['basics', 'food', 'getting_around', 'emergency'];

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const phrases = await loadCityFile(city, 'phrases');
  if (stale()) return;
  const isTr = lang === 'tr';
  const meaning = (p) => (isTr ? `EN: ${p.meaning.en}<br>DE: ${p.meaning.de}<br>RU: ${p.meaning.ru}` : esc(p.meaning[lang]));

  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('section.phrases'))}</h1>
    ${isTr ? `<p class="note">${esc(t('phrases.tr_note'))}</p>` : ''}
    ${GROUPS.map((g) => `<h2>${esc(t('phrases.group.' + g))}</h2>${phrases.filter((p) => p.group === g).map((p) => `
      <div class="phrase"><button type="button" data-id="${esc(p.id)}" aria-label="${esc(p.tr)} – ${esc(t('phrases.show_large'))}">
        <span class="tr">${esc(p.tr)}</span>
        ${isTr ? '' : `<span class="pron">${esc(t('phrases.say'))}: ${esc(p.pron[lang] ?? p.pron.en)}</span>`}
        <span class="mean">${isTr ? meaning(p).replaceAll('<br>', ' · ') : meaning(p)}</span>
      </button></div>`).join('')}`).join('')}`;

  let overlay = null;
  let lastBtn = null;
  const close = () => { if (overlay) { overlay.remove(); overlay = null; lastBtn?.focus(); } };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  el.querySelectorAll('.phrase button').forEach((b) => b.addEventListener('click', () => {
    const p = phrases.find((x) => x.id === b.dataset.id);
    lastBtn = b;
    overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', p.tr);
    overlay.innerHTML = `<div class="big" lang="tr">${esc(p.tr)}</div><div class="sub">${isTr ? meaning(p) : esc(p.meaning[lang])}</div>
      <button type="button" class="btn">${esc(t('phrases.close'))}</button>`;
    document.body.appendChild(overlay);
    const btn = overlay.querySelector('button');
    btn.addEventListener('click', close);
    btn.focus();
  }));

  return () => { document.removeEventListener('keydown', onKey); close(); };
}
