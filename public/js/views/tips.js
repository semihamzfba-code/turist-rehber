import { emojiIcon } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';
import { tipTotals, formatMoney } from '../lib/currency.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const [tipping, fair] = await Promise.all([loadCityFile(city, 'tipping'), loadCityFile(city, 'fairprice')]);
  if (stale()) return;
  let percent = 10;
  const card = (c) => `<details class="acc"><summary>${emojiIcon(c.icon)} ${esc(loc(c.title, lang))}</summary><div><p class="multi">${esc(loc(c.body, lang))}</p><span class="badge warn">${esc(t('common.verify'))}</span></div></details>`;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('tips.title'))}</h1>
    <h2>${esc(t('tips.calc'))}</h2>
    <div class="form">
      <label for="tip-bill">${esc(t('tips.bill'))}</label>
      <input id="tip-bill" type="text" inputmode="decimal" autocomplete="off" placeholder="0">
      <span id="tip-pct-label" class="label">${esc(t('tips.percent'))}</span>
      <div class="chips" role="group" aria-labelledby="tip-pct-label">${[0, 5, 10, 15].map((p) => `<button type="button" class="chip" data-p="${p}" aria-pressed="${p === percent}">${p}%</button>`).join('')}</div>
      <label for="tip-people">${esc(t('tips.people'))}</label>
      <input id="tip-people" type="number" inputmode="numeric" min="1" max="50" value="1">
    </div>
    <dl class="facts" id="tip-out" aria-live="polite"></dl>
    <p class="foot">${esc(t('tips.calc_note'))}</p>
    <h2>${esc(t('tips.guide'))}</h2>
    ${tipping.map(card).join('')}
    <h2>${esc(t('tips.fair'))}</h2>
    <p class="lead">${esc(t('tips.fair_intro'))}</p>
    ${fair.map(card).join('')}`;

  const $ = (s) => el.querySelector(s);
  const parse = (s) => Number(String(s).trim().replace(/\s/g, '').replace(',', '.'));
  function draw() {
    const bill = parse($('#tip-bill').value);
    const out = $('#tip-out');
    if (!($('#tip-bill').value.trim() !== '' && Number.isFinite(bill) && bill >= 0)) { out.innerHTML = ''; return; }
    const r = tipTotals(bill, percent, parse($('#tip-people').value));
    const f = (n) => formatMoney(n, lang, 'TRY');
    out.innerHTML = `<dt>${esc(t('tips.tip'))}</dt><dd>${esc(f(r.tip))}</dd><dt>${esc(t('tips.total'))}</dt><dd>${esc(f(r.total))}</dd><dt>${esc(t('tips.per_person'))}</dt><dd>${esc(f(r.perPerson))}</dd>`;
  }
  $('#tip-bill').addEventListener('input', draw);
  $('#tip-people').addEventListener('input', draw);
  el.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
    percent = Number(b.dataset.p);
    el.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));
}
