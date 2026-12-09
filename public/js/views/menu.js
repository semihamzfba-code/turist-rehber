import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { buildIndex, analyze, search } from '../lib/menu.js';

const base = (p) => new URL(`../../${p}`, import.meta.url).href;
const json = async (p) => { const r = await fetch(base(p)); if (!r.ok) throw new Error(p); return r.json(); };

let tessPromise = null;
/** Loads Tesseract.js only when this screen is used (the files are ~6 MB and kept out of the offline pre-cache). */
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  tessPromise ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = base('vendor/tesseract/tesseract.min.js'); s.onload = () => ok(window.Tesseract); s.onerror = () => { tessPromise = null; no(new Error('tesseract')); };
    document.head.appendChild(s);
  });
  return tessPromise;
}

/** Shrinks the photo and converts it to grey so recognition is faster and a bit more accurate. Stays on the device. */
async function prepare(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.15)'; g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

export async function render(el, _route, { lang, t, stale }) {
  const [core, en] = await Promise.all([json('data/menu/core.json'), json('data/menu/en.json')]);
  let tx = en;
  if (lang !== 'en') { try { tx = await json(`data/menu/${lang}.json`); } catch { tx = en; } }
  if (stale()) return;
  const idx = buildIndex(core);
  const W = (id) => tx.words[id] || en.words[id] || id;
  const L = (grp, id) => tx[grp]?.[id] || en[grp]?.[id] || id;

  const dishCard = (d, fuzzy) => `<article class="card mcard"><h3 lang="tr">${esc(titleOf(d))}</h3>
    <p>${esc(L('kinds', d.kind))}${fuzzy ? ` <span class="badge warn">${esc(t('menu.guess'))}</span>` : ''}</p>
    ${d.ing.length ? `<p><strong>${esc(L('labels', 'ingredients'))}:</strong> ${esc(d.ing.map(W).join(', '))}</p>` : ''}
    ${d.al.length ? `<p><strong>${esc(L('labels', 'allergens'))}:</strong> ${esc(d.al.map((a) => L('allergens', a)).join(', '))}</p>` : ''}
    <p class="tags">${d.a ? `<span class="badge warn">${esc(L('labels', 'alcohol'))}</span>` : `<span class="badge">${esc(L('labels', d.v ? 'vegetarian' : 'meat'))}</span><span class="badge">${esc(L('labels', 'halal'))}</span>`}</p>
    <p class="foot">${esc(t('menu.allergen_note'))}</p></article>`;
  const titleOf = (d) => (d.n || d.id).split(' ').map((w) => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1)).join(' ');
  const wordChip = (w, text) => `<li><b lang="tr">${esc(text)}</b> → ${esc(W(w.id))}</li>`;

  function show(results) {
    const box = el.querySelector('#m-out');
    const found = results.filter((r) => r.items.length || r.unknown.length);
    if (!found.length) { box.innerHTML = `<p class="note">${esc(t('menu.none'))}</p>`; return; }
    box.innerHTML = found.map((r) => {
      const dishes = r.items.filter((i) => i.type === 'dish');
      const words = r.items.filter((i) => i.type === 'word');
      return `<section class="mline"><p class="mraw" lang="tr">${esc(r.line)}</p>
        ${dishes.map((i) => dishCard(i.ref, i.fuzzy)).join('')}
        ${words.length ? `<ul class="mwords">${words.map((i) => wordChip(i.ref, i.text)).join('')}</ul>` : ''}
        ${r.unknown.length ? `<p class="foot">${esc(t('menu.unknown'))}: <span lang="tr">${esc(r.unknown.join(', '))}</span></p>` : ''}</section>`;
    }).join('');
  }

  el.innerHTML = `<a class="back" href="#/more">${icon('arrow-left')} ${esc(t('more.title'))}</a><h1>${icon('camera')} ${esc(t('menu.title'))}</h1>
    <p class="note">${icon('lock')} ${esc(t('menu.privacy'))}</p>
    <div class="stack">
      <label class="btn" for="m-cam">${icon('camera')}${esc(t('menu.take'))}</label><input id="m-cam" type="file" accept="image/*" capture="environment" class="sr">
      <label class="btn secondary" for="m-gal">${icon('image')}${esc(t('menu.gallery'))}</label><input id="m-gal" type="file" accept="image/*" class="sr">
    </div>
    <p class="foot" id="m-status" role="status"></p>
    <details id="m-text-d"><summary>${esc(t('menu.recognised'))}</summary><textarea id="m-text" rows="6" lang="tr" aria-label="${esc(t('menu.recognised'))}"></textarea>
      <button type="button" class="btn secondary" id="m-again">${esc(t('menu.again'))}</button></details>
    <h2>${esc(t('menu.type_title'))}</h2>
    <form class="searchbox" id="m-form" role="search">${icon('search')}<input type="search" id="m-q" lang="tr" placeholder="${esc(t('menu.type_ph'))}" aria-label="${esc(t('menu.type_title'))}" autocomplete="off"></form>
    <div id="m-out" aria-live="polite"></div>`;

  const status = (s) => { el.querySelector('#m-status').textContent = s; };
  const manual = (q) => {
    const res = search(q, idx);
    const a = analyze(q, idx);
    const dishes = res.filter((r) => r.type === 'dish').map((r) => ({ type: 'dish', ref: r.ref, text: q, fuzzy: false }));
    const words = res.filter((r) => r.type === 'word').map((r) => ({ type: 'word', ref: r.ref, text: r.ref.k[0], fuzzy: false }));
    if (res.length) show([{ line: q, items: [...dishes, ...words], unknown: [] }]); else show(a);
  };
  el.querySelector('#m-form').addEventListener('submit', (e) => { e.preventDefault(); const q = el.querySelector('#m-q').value.trim(); if (q) manual(q); });
  el.querySelector('#m-q').addEventListener('input', (e) => { const q = e.target.value.trim(); if (q.length >= 3) manual(q); else if (!q) el.querySelector('#m-out').innerHTML = ''; });
  el.querySelector('#m-again').addEventListener('click', () => show(analyze(el.querySelector('#m-text').value, idx)));

  async function onFile(file) {
    if (!file) return;
    el.querySelector('#m-out').innerHTML = '';
    status(t('menu.loading_ocr'));
    let worker = null;
    try {
      const [T, canvas] = await Promise.all([loadTesseract(), prepare(file)]);
      worker = await T.createWorker('tur', 1, {
        workerPath: base('vendor/tesseract/worker.min.js'), corePath: base('vendor/tesseract/tesseract-core-simd-lstm.wasm.js'), langPath: base('vendor/tesseract/lang'),
        logger: (m) => { if (m.status === 'recognizing text') status(t('menu.reading', { p: Math.round(m.progress * 100) })); },
      });
      const { data } = await worker.recognize(canvas);
      if (stale()) return;
      const text = (data.text || '').trim();
      el.querySelector('#m-text').value = text;
      if (text.length < 8) { status(t('menu.failed')); el.querySelector('#m-q').focus(); return; }
      status(t('menu.done'));
      el.querySelector('#m-text-d').open = false;
      show(analyze(text, idx));
    } catch (err) {
      console.warn('menu OCR failed', err);
      status(t('menu.failed')); el.querySelector('#m-q').focus();
    } finally { try { await worker?.terminate(); } catch { /* ignore */ } }
  }
  el.querySelector('#m-cam').addEventListener('change', (e) => onFile(e.target.files[0]));
  el.querySelector('#m-gal').addEventListener('change', (e) => onFile(e.target.files[0]));
}
