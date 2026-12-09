import { esc } from '../util.js';
import { CURRENCIES, convert, fetchRates, loadSaved, save, formatMoney } from '../lib/currency.js';

export async function render(el, _route, { lang, t, stale }) {
  if (stale()) return;
  let data = loadSaved();
  let from = 'EUR';
  let to = 'TRY';
  let amount = '100';
  const dateFmt = (iso) => (iso ? new Date(iso).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' }) : '');
  let alive = true;

  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('currency.title'))}</h1>
    <div class="form">
      <label for="cur-amount">${esc(t('currency.amount'))}</label>
      <input id="cur-amount" type="text" inputmode="decimal" autocomplete="off" value="100">
      <div class="row2">
        <div><label for="cur-from">${esc(t('currency.from'))}</label><select id="cur-from">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div><label for="cur-to">${esc(t('currency.to'))}</label><select id="cur-to">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
      </div>
      <button type="button" class="btn secondary" id="cur-swap">${esc(t('currency.swap'))}</button>
    </div>
    <p class="result" id="cur-result" aria-live="polite"></p>
    <p class="note" id="cur-status" role="status"></p>
    <p><button type="button" class="btn secondary" id="cur-refresh">${esc(t('currency.refresh'))}</button></p>
    <p class="foot">${esc(t('currency.indicative'))}</p>
    <p class="foot">${esc(t('currency.source'))}: <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Exchange Rate API</a></p>`;

  const $ = (id) => el.querySelector(id);
  $('#cur-from').value = from;
  $('#cur-to').value = to;

  const parse = (s) => Number(String(s).trim().replace(/\s/g, '').replace(',', '.'));
  function draw(online) {
    const status = $('#cur-status');
    if (!data) {
      $('#cur-result').textContent = '';
      status.textContent = t('currency.none');
      return;
    }
    const n = parse(amount);
    const out = amount.trim() === '' || !Number.isFinite(n) || n < 0 ? null : convert(n, from, to, data.rates);
    $('#cur-result').textContent = out == null ? '' : `${formatMoney(n, lang, from)} = ${formatMoney(out, lang, to)}`;
    const when = dateFmt(data.updated || data.saved);
    status.textContent = online === false ? t('currency.offline_saved', { date: when }) : t('currency.rates_saved', { date: when });
  }

  async function refresh() {
    const btn = $('#cur-refresh');
    btn.disabled = true;
    $('#cur-status').textContent = t('currency.updating');
    const fresh = await fetchRates();
    if (!alive) return;
    btn.disabled = false;
    if (fresh) { data = fresh; save(fresh); draw(true); } else draw(false);
  }

  $('#cur-amount').addEventListener('input', (e) => { amount = e.target.value; draw(); });
  $('#cur-from').addEventListener('change', (e) => { from = e.target.value; draw(); });
  $('#cur-to').addEventListener('change', (e) => { to = e.target.value; draw(); });
  $('#cur-swap').addEventListener('click', () => { [from, to] = [to, from]; $('#cur-from').value = from; $('#cur-to').value = to; draw(); });
  $('#cur-refresh').addEventListener('click', refresh);
  draw();
  refresh();
  return () => { alive = false; };
}
