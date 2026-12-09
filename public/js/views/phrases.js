import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { defaultCity, loadCityFile } from '../data.js';

const GROUPS = ['basics', 'food', 'getting_around', 'emergency'];

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const phrases = await loadCityFile(city, 'phrases');
  if (stale()) return;
  const isTr = lang === 'tr';
  const meaning = (p) => (isTr ? `EN: ${esc(p.meaning.en)}<br>DE: ${esc(p.meaning.de)}<br>RU: ${esc(p.meaning.ru)}` : esc(p.meaning[lang]));

  const others = (p) => ['en', 'de', 'ru'].map((l) => `<span class="ml" lang="${l}"><b>${l.toUpperCase()}</b> ${esc(p.meaning[l])}</span>`).join('');
  el.innerHTML = `
    <a class="back" href="#/more">${icon('arrow-left')} ${esc(t('more.title'))}</a>
    <h1>${esc(t('section.phrases'))}</h1>
    ${isTr ? `<p class="note">${esc(t('phrases.tr_note'))}</p>` : ''}
    ${GROUPS.map((g) => `<h2>${esc(t('phrases.group.' + g))}</h2>${phrases.filter((p) => p.group === g).map((p) => `
      <article class="pcard-phrase" data-id="${esc(p.id)}">
        ${isTr ? `<div class="own">${others(p)}</div>` : `<p class="own-line" lang="${lang}">${esc(p.meaning[lang])}</p>`}
        <p class="tr-big" lang="tr">${esc(p.tr)}</p>
        ${isTr ? '' : `<p class="pron">${esc(t('phrases.say'))}: <b>${esc(p.pron[lang] ?? p.pron.en)}</b></p>`}
        <div class="row-actions">
          <button type="button" class="btn secondary say" data-id="${esc(p.id)}">${icon('volume-2')}${esc(t('phrases.speak'))}</button>
          <button type="button" class="btn show" data-id="${esc(p.id)}">${icon('maximize')}${esc(t('phrases.show'))}</button>
        </div>
      </article>`).join('')}`).join('')}
    <p class="foot" id="voice-note" hidden>${esc(t('phrases.no_voice'))}</p>`;

  let overlay = null;
  let lastBtn = null;
  const close = () => { if (overlay) { overlay.remove(); overlay = null; lastBtn?.focus(); } };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  el.querySelectorAll('.show').forEach((b) => b.addEventListener('click', () => {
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
  el.querySelectorAll('.say').forEach((b) => b.addEventListener('click', () => {
    const p = phrases.find((x) => x.id === b.dataset.id);
    try {
      const synth = window.speechSynthesis;
      const voices = synth ? synth.getVoices() : [];
      if (!synth || (voices.length && !voices.some((v) => /^tr/i.test(v.lang)))) { el.querySelector('#voice-note').hidden = false; return; }
      synth.cancel();
      const u = new SpeechSynthesisUtterance(p.tr);
      u.lang = 'tr-TR'; u.rate = 0.85;
      synth.speak(u);
    } catch { el.querySelector('#voice-note').hidden = false; }
  }));

  return () => { document.removeEventListener('keydown', onKey); close(); };
}
