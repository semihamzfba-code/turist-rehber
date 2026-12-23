/* Derlenmiş uygulamayı telefon boyutunda gerçek kullanıcı gibi oynar. Önce: npm run build. Ekran görüntüsü için SHOTS=klasör.
   Parçalar bağımsızdır ve aynı anda çalışabilir: program, pratik, seviye, ileri, ielts, tam, tasima */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import { loadContent } from './load-content.mjs';
import { addWord, emptyState, recordAnswer } from '../src/lib/progress.ts';
import { finishExam, makeExam } from '../src/lib/exam.ts';
import { partsOf, talkOf, talkSteps, tasksOf } from '../src/lib/ielts.ts';
import { today } from '../src/lib/util.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const PART = process.argv[2] ?? 'program';
const PORT = { program: 4179, pratik: 4180, seviye: 4181, ileri: 4182, ielts: 4183, tam: 4184, tasima: 4185 }[PART];
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'error' });
const URL_ = `http://localhost:${PORT}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'tr-TR', reducedMotion: 'reduce', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await ctx.newPage();
page.setDefaultTimeout(process.env.CI ? 20000 : 8000);
// LAG=200: ekran geçişlerini geciktirip yavaş makineyi taklit eder (zamanlama hatalarını yakalamak için).
if (process.env.LAG) await page.addInitScript((ms) => {
  const add = window.addEventListener.bind(window);
  window.addEventListener = (t, f, o) => add(t, t === 'hashchange' ? (e) => setTimeout(() => f(e), ms) : f, o);
}, +process.env.LAG);
const problems = [];
page.on('pageerror', (e) => problems.push('hata: ' + e.message));
page.on('console', (m) => m.type() === 'error' && problems.push('konsol: ' + m.text()));
const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('ing.state.v1') ?? 'null'));
const setSt = async (fn) => { const s = await st(); fn(s); await page.evaluate(() => { location.hash = '#/'; }); await page.locator('.home').waitFor(); await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), s); await page.reload(); };
let shotNo = 0;
const taken = new Set();
async function look(name) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) problems.push(`yatay taşma ${over}px: ${name}`);
  if (process.env.SHOTS && !taken.has(name)) { taken.add(name); await page.screenshot({ path: `${process.env.SHOTS}/${String(++shotNo).padStart(2, '0')}-${name}.png`, fullPage: true }); }
}
const btn = (t) => page.getByRole('button', { name: t, exact: true });
const dayAt = (unit) => loadContent().program.findIndex((p) => p.unit === unit);
const letters = (s) => s.replace(/[.?!,]/g, '');

async function answer(q, ok, exam) {
  const root = page.locator('.q');
  const next = exam ? btn('Sonraki soru') : btn('Kontrol et');
  if (q.o) {
    const want = ok ? q.o[q.a] : q.o[(q.a + 1) % q.o.length];
    await root.locator('.opt').filter({ hasText: new RegExp('^' + want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
    if (exam) await next.click();
  } else if (q.t === 'match') {
    for (let i = 0; i < q.pairs.length; i++) { await root.locator('.match > div').first().locator('button').nth(i).click(); await root.locator(`[data-pair="${i}"]`).click(); }
  } else if (q.t === 'order') {
    let ws = letters(q.a[0]).split(' ');
    if (!ok) ws = [...ws].reverse();
    for (const w of ws) await root.locator('.chips .chip:not([disabled])').filter({ hasText: new RegExp(`^${w}$`, 'i') }).first().click();
    await next.click();
  } else if (q.t === 'error') {
    const ws = q.q.split(' ');
    await root.locator('.chip').nth(ws.findIndex((w) => letters(w) === q.wrong)).click();
    await root.locator('input').fill(ok ? q.fix[0] : 'xx');
    await next.click();
  } else { await root.locator('input').fill(ok ? letters(q.a[0]).toLowerCase() : 'xx'); await next.click(); }
}

/** Dersi sonuna kadar oynar; wrong(n) doğru dönerse n. soru yanlış yapılır. */
async function playLesson(tag, wrong) {
  let n = 0;
  const missed = new Set();
  for (let guard = 0; guard < 400; guard++) {
    if (await page.getByRole('heading', { name: 'Ders bitti' }).count()) return n;
    const s = (await st()).session;
    if (!s) { await page.waitForTimeout(50); continue; }
    const step = s.steps[s.i];
    await look(`${tag}-${step.k}${step.k === 'q' ? '-' + step.q.t : ''}`);
    if (step.k === 'q') {
      const bad = !step.rep && step.q.t !== 'match' && wrong(n) && !missed.has(step.q.id); if (bad) missed.add(step.q.id);
      n++;
      await answer(step.q, !bad, false);
      await page.locator('.fb').waitFor();
      assert.equal(await page.locator('.fb.no').count(), bad ? 1 : 0, `${step.q.id} beklenen ${bad ? 'yanlış' : 'doğru'}`);
      await look(`${tag}-geri-${bad ? 'yanlis' : 'dogru'}`);
      await btn('Devam').click();
    } else if (step.k === 'word') await btn('Sesli tekrar ettim, devam').click();
    else if (step.k === 'grammar') await btn('Anladım').click();
    else if (step.k === 'summary') await btn('Hatırladım').click();
    else if (step.k === 'own') { await page.locator('textarea').fill('My name is Ali. She have a cat.'); await btn('Kontrol et').click(); await page.locator('.sent[data-status=error]').waitFor(); await look(tag + '-own2'); await btn('Devam').click(); }
    else if (step.k === 'shadow') { while (await btn('Sonraki cümle').count()) await btn('Sonraki cümle').click(); await btn('Devam').click(); }
    else if (step.k === 'ielts') await btn('Bu etkinliği atla').click();
    else if (step.k === 'role') await playRole(tag, 'Devam');
    else if (step.k === 'picture') { await page.locator('textarea').fill('This is a family. They are happy.'); await btn('Kontrol et').click(); await page.locator('.auto').waitFor(); await look(tag + '-picture2'); await btn('Devam').click(); }
    else if (step.k === 'speed') { await btn('Başla').click(); await page.locator('.opt').first().click(); await look(tag + '-speed2'); await setSt((x) => { x.session.i++; }); await btn('Derse kaldığın yerden devam et').click(); }
    else if (step.k === 'journal') {
      const inp = page.locator('.field input');
      for (let i = 0; i < 3; i++) await inp.nth(i).fill('I am happy.');
      await btn('Kontrol et').click(); await btn('Claude’a gönder').click(); assert.equal(await page.locator('.sent.ok').count(), 3);
      assert.match(await page.evaluate(() => navigator.clipboard.readText()), /1\. I am happy\./);
      await look(tag + '-journal2'); await btn('Devam').click();
    }
  }
  throw new Error('ders bitmedi: ' + tag);
}
async function playRole(tag, end) {
  await btn('Konuşmayı başlat').click();
  await page.getByLabel('Cevabın').fill('zzz'); await btn('Söyle').click();
  await page.getByText('Karşındaki bunu anlamadı').waitFor();
  await look(tag + '-role2');
  const first = await page.locator('.opt span').first().textContent();
  await page.getByLabel('Cevabın').fill(first); await btn('Söyle').click();
  for (let i = 0; i < 12 && !(await page.getByText('Örnek iyi cevaplar').count()); i++) { if (await btn('Seçenekleri göster').count()) await btn('Seçenekleri göster').click(); await page.locator('.opt').first().click(); }
  await page.getByText('Örnek iyi cevaplar').waitFor();
  await look(tag + '-role3'); await btn(end).click();
}
const states = async () => {
  await page.locator('.slots3').waitFor();
  return page.locator('.slots3 li').evaluateAll((l) => l.map((x) => x.dataset.state).join());
};

/** Pratik parçası için: ilk iki günü ve bir denemeyi bitirmiş kayıt. */
function seeded() {
  const c = loadContent(), s = emptyState(), d = today();
  s.settings.started = true; s.day = 1; s.slot = 2;
  for (const u of ['a1-01', 'a1-02']) { c.units[u].words.forEach((w) => addWord(s, w[0], d)); c.units[u].gram.forEach((q, i) => recordAnswer(s, q, i % 3 > 0, d)); }
  const e = makeExam(c, s, false); e.answers = e.items.map((_, i) => ({ ok: i % 2 === 0, given: 'x' })); finishExam(c, s, d);
  return s;
}

try {
  await { program, pratik: practice, seviye: level, ileri: later, ielts, tam: ielts, tasima: move }[PART]();
  const p2 = problems.filter((x) => !/ERR_INTERNET|ERR_CONNECTION/.test(x));
  if (p2.length) { console.error([...new Set(p2)].join('\n')); process.exitCode = 1; } else console.log(`E2E tamam: ${PART}`);
} catch (e) { await page.screenshot({ path: `${process.env.SHOTS ?? '.'}/HATA-${PART}.png` }).catch(() => {}); console.error(e, problems); process.exitCode = 1; }
await browser.close(); process.exit();

async function program() {
  await page.goto(URL_);
  await look('ana-ilk');
  assert.equal(await states(), 'next,locked,locked');

  // Seviye testi: ilk cevaplar yanlış → A1
  await page.getByText('Önce seviye testi').click(); await btn('Teste başla').click(); await look('seviye');
  for (let i = 0; i < 4; i++) await btn('Bilmiyorum').click();
  await page.locator('.huge', { hasText: 'A1' }).waitFor(); await look('seviye-sonuc'); await btn('1. günden başla').click();

  // 1. gün 1. ders: yarıda bırak, duraklat, devam et
  await btn('Bugünkü derse başla').click();
  for (let i = 0; i < 2; i++) await btn('Sesli tekrar ettim, devam').click();
  await page.getByRole('button', { name: /Duraklat/ }).click(); await look('duraklat');
  const t1 = (await st()).session.elapsed; await page.waitForTimeout(2200);
  assert.ok((await st()).session.elapsed - t1 <= 1, 'duraklatınca süre durmalı'); await btn('Devam et').click();
  await page.reload();
  assert.equal((await st()).session.i, 2);
  await page.goto(URL_ + '#/'); await look('ana-yarim'); await btn('Derse kaldığın yerden devam et').click();
  // Süre dolunca ders kesilmez
  await setSt((s) => { s.session.elapsed = 1499; }); await btn('Derse kaldığın yerden devam et').click();
  await btn('5 dk daha').waitFor(); await look('sure-doldu'); await btn('5 dk daha').click();
  assert.equal(await btn('5 dk daha').count(), 0);
  await setSt((s) => { s.session.elapsed = 60; s.session.limit = 1500; }); await btn('Derse kaldığın yerden devam et').click();
  const n1 = await playLesson('d1', (n) => n % 6 === 3);
  await look('ders-bitti'); await btn('Molayı başlat').click(); await btn('Ana ekrana dön').click();
  assert.equal(await states(), 'done,next,locked'); await look('ana-1ders');
  const n2 = await playLesson2('d2', (n) => n % 7 === 5);
  const n3 = await playLesson2('d3', (n) => n % 5 === 4);
  // Günlük 3 ders sınırı ve sonraki güne geçiş
  await page.getByText('Bugünlük bu kadar').waitFor(); await look('bugunluk');
  assert.equal(await page.locator('h1').first().textContent(), '2. günSınav günü');
  const shift = (s) => { const back = (d) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() - 1); return x.toLocaleDateString('sv'); };
    s.log = Object.fromEntries(Object.entries(s.log).map(([d, l]) => [back(d), l])); for (const w of Object.values(s.words)) { w.due = back(w.due); w.added = back(w.added); } for (const e of Object.values(s.errors)) { e.added = back(e.added); e.dates = e.dates.map(back); } s.journal.forEach((j) => { j.date = back(j.date); }); };
  await setSt(shift);
  await btn('Bugün vaktim az (25 dk)').click(); const n0 = await playLesson('kisa', () => false); await btn('Ana ekrana dön').click();
  assert.equal(await states(), 'next,locked,locked', 'kısa program sırayı ilerletmemeli');
  await setSt((s) => { for (const l of Object.values(s.log)) l.lessons = Math.min(l.lessons, 1); });
  const n4 = await playLesson2('d4', (n) => n % 6 === 1); const n5 = await playLesson2('d5', () => false);
  console.log('derslerdeki soru sayıları:', n1, n2, n3, 'kısa', n0, n4, n5);
  // Deneme
  await page.locator('.slots3').waitFor();
  if (await page.getByText('Yine de şimdi devam et').count()) await page.getByText('Yine de şimdi devam et').click();
  await look('ana-sinav'); await btn('Bugünkü denemeye başla').click();
  for (let i = 0; i < 20; i++) {
    const e = (await st()).exam; assert.equal(e.answers.length, i);
    if (i === 3) { await page.reload(); }
    await look('sinav-' + e.items[i].q.t);
    assert.equal(await page.getByText('İpucu').count(), 0);
    await answer(e.items[i].q, i % 2 === 0, true);
    assert.equal(await page.locator('.fb').count(), 0);
  }
  await page.getByRole('heading', { name: 'Deneme 1' }).waitFor(); await look('sonuc');
  const s1 = await st(); assert.equal(s1.exams[0].score, 50); assert.equal(s1.day, 2); assert.ok(s1.weak.length);
  assert.ok(s1.exams[0].wrong.every((w) => s1.errors[w.q.id]));
  await btn('Ana ekrana dön').click();
}

async function practice() {
  await page.goto(URL_); await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), seeded()); await page.reload();
  // Süre bitince sınav kendiliğinden biter
  await page.goto(URL_ + '#/pratik/deneme'); await btn('Denemeye başla').click(); await page.locator('.q').waitFor();
  await setSt((s) => { s.exam.remain = 1; }); await page.goto(URL_ + '#/sinav'); await page.getByRole('heading', { name: 'Deneme 2' }).waitFor({ timeout: 6000 }); await look('sonuc2');
  assert.equal((await st()).day, 2, 'ek deneme programı değiştirmemeli');
  // Pratik menüsü
  await page.goto(URL_ + '#/pratik'); await look('pratik');
  for (const p of ['rol', 'gunluk', 'golge', 'golge/a1-02', 'resim', 'hiz', 'hata', 'ayrim', 'konu', 'konu/a1-01', 'deneme']) { await page.goto(URL_ + '#/pratik/' + p); await page.waitForTimeout(80); await look('p-' + p.replace('/', '-')); }
  for (const p of loadContent().pictures.map((x) => x.id)) { await page.goto(URL_ + '#/pratik/resim/' + p); await page.locator('.scene').waitFor(); await look('resim-' + p); }
  // Yazı kontrolü: hata, emin değilim, doğru; maddeler kendiliğinden işaretlenir; hata defterine girer ve düzeltilir
  await page.goto(URL_ + '#/pratik/resim/mutfak'); await page.getByRole('heading', { name: 'Mutfak' }).waitFor(); await page.locator('textarea').fill('There is a cat under the table.\nThere is two apple.\nthe fridge is near the window\nThe cat the bread quickly blue.\nThere is a horse.');
  await btn('Kontrol et').click(); await page.locator('.auto').waitFor(); await look('yazi-resim');
  assert.deepEqual(await page.locator('.sent').evaluateAll((l) => l.map((x) => x.dataset.status)), ['ok', 'error', 'ok', 'unsure', 'ok']);
  assert.deepEqual(await page.locator('.auto li').evaluateAll((l) => l.map((x) => x.dataset.ok)), ['true', 'true', 'true']);
  await page.getByText('Resimde göremediğim').waitFor(); assert.equal(await page.locator('.auto input').count(), 0);
  assert.match(await page.locator('.sent.unsure').innerText(), /Örnek: There is/);
  const own = Object.values((await st()).errors).filter((x) => x.q.t === 'fix'); assert.equal(own.length, 1); assert.equal(own[0].q.a[0], 'There are two apples.');
  await page.locator('textarea').fill('There are two apples.'); await btn('Yeniden kontrol et').click(); await page.locator('.sent').nth(1).waitFor({ state: 'detached' }); assert.equal(await page.locator('.sent.ok').count(), 1);
  await setSt((s) => { s.errors = Object.fromEntries(Object.entries(s.errors).filter(([, v]) => v.q.t === 'fix' || v.q.t === 'choose')); });
  await page.goto(URL_ + '#/pratik/hata'); await page.getByText('There is two apple.').waitFor(); await look('yazi-defter');
  await btn('Yanlışlarımdan test yap').click();
  for (let i = 0; i < 20 && !(await page.locator('.q[data-type=fix]').count()); i++) { await page.locator('.opt').first().click(); await btn('Devam').click(); }
  await look('yazi-duzelt'); await page.getByLabel('Cevabın').fill('there are two apples'); await btn('Kontrol et').click(); await page.locator('.fb.ok').waitFor();
  await page.goto(URL_ + '#/pratik/gunluk'); await page.getByRole('heading', { name: 'Günlük', exact: true }).waitFor(); for (const [i, t] of ['I am a student.', 'My brother work in a bank.', 'He like football'].entries()) await page.locator('.field input').nth(i).fill(t);
  await btn('Kontrol et').click(); await page.locator('.sent').nth(2).waitFor(); await look('yazi-gunluk'); assert.equal(await page.locator('.sent.error').count(), 2); assert.equal((await st()).journal[0].lines[1], 'My brother work in a bank.');
  await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), seeded()); await page.reload();
  await page.goto(URL_ + '#/pratik/rol/vize-b2'); await playRole('b2', 'Bitir');
  await page.goto(URL_ + '#/pratik/hata'); const errN = Object.keys((await st()).errors).length; assert.ok(errN > 5); await btn('Yanlışlarımdan test yap').click(); await page.locator('.q').waitFor();
  await page.goto(URL_ + '#/ilerleme'); await page.locator('figure').waitFor(); await look('ilerleme');
  // Yedek al, sil, geri yükle
  await page.goto(URL_ + '#/ayarlar'); await look('ayarlar');
  const [dl] = await Promise.all([page.waitForEvent('download'), btn('Yedek al (JSON)').click()]);
  const file = await dl.path(); const before = await st();
  await btn('Tüm ilerlemeyi sil').click(); await btn('Evet, sil').click(); assert.equal((await st()).day, 0);
  await page.locator('input[type=file]').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await page.getByText('yedeği değil').waitFor();
  await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(file) }); await page.getByText('Yedek yüklendi.').waitFor();
  assert.deepEqual(await st(), before);
  await page.getByLabel('Daha büyük yazı').check(); await page.goto(URL_ + '#/'); await look('buyuk-yazi');
  // Çevrimdışı
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(300);
  await ctx.setOffline(true); await server.close(); await page.reload();
  await btn('Bugünkü derse başla').or(page.getByText('Bugünlük bu kadar')).waitFor(); await look('cevrimdisi');
  await page.goto(URL_ + '#/pratik/resim/aile'); await page.getByRole('heading', { name: 'Bir aile' }).waitFor(); await page.locator('textarea').fill('She are my mother.'); await btn('Kontrol et').click(); await page.locator('.sent.error').waitFor();
}

/** 14. gün: ders + A1 sonu sınavı, 15. güne geçiş, sayaç hatası ve programın bittiği ekran. */
async function level() {
  const c = loadContent(), s = emptyState(), d = today();
  s.settings.started = true; s.day = 13; s.slot = 0;
  for (const p of c.program.slice(0, 13)) for (const w of c.units[p.unit].words) { addWord(s, w[0], '2026-01-01'); s.words[w[0]].due = '2099-01-01'; }
  await page.goto(URL_); await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), s); await page.reload();
  await look('gun14'); await btn('Bugünkü derse başla').click();
  // Cevaplanan soru, sayfa yenilenince yeniden sorulmaz ve iki kez sayılmaz
  const q = (await st()).session.steps[0].q; await answer(q, true, false); await page.locator('.fb').waitFor();
  await page.reload(); await page.locator('.lesson').waitFor();
  let ses = (await st()).session; assert.deepEqual([ses.i, ses.asked], [1, 1]);
  await playLesson('d14', (n) => n % 9 === 4); await btn('Ana ekrana dön').click();
  await setSt((x) => { x.slot = 2; }); await page.locator('.slots3').waitFor(); await look('ana-seviye');
  await btn('Seviye sonu sınavına başla').click();
  for (let i = 0; i < 30; i++) { const e = (await st()).exam; assert.equal(e.items.length, 30); await look('sv-' + e.items[i].q.t); await answer(e.items[i].q, i % 10 !== 0, true); }
  await page.getByRole('heading', { name: 'A1 sonu sınavı' }).waitFor(); await page.getByText('A1 seviyesini tamamladın').waitFor(); await look('seviye-sonu');
  let x = await st(); assert.equal(x.exams.at(-1).score, 90); assert.equal(x.day, 14);
  await btn('Ana ekrana dön').click(); await page.locator('.slots3').waitFor(); await look('gun15');
  if (await page.getByText('Yine de şimdi devam et').count()) await page.getByText('Yine de şimdi devam et').click();
  await btn('Bugünkü derse başla').click(); await playLesson('d15', () => false); await btn('Ana ekrana dön').click();
  await page.goto(URL_ + '#/pratik/deneme'); await page.getByRole('button', { name: /A1 sonu sınavını yeniden çöz/ }).waitFor(); await look('seviye-tekrar');
  await setSt((y) => { y.day = 999; y.slot = 0; }); await page.getByText(`${c.program.length} günlük program bitti`).waitFor(); await look('bitti');
}

/** B1–B2: 26. günde bitirmiş kullanıcı 27. günden sürer, B2 dersleri, 30 soruluk deneme, yeni resimler, B2 sonu sınavı. */
async function later() {
  const c = loadContent(), s = emptyState();
  s.settings.started = true; s.day = dayAt('b1-01'); s.slot = 0;
  for (const p of c.program.slice(0, s.day)) for (const w of c.units[p.unit].words) { addWord(s, w[0], '2026-01-01'); s.words[w[0]].due = '2099-01-01'; }
  await page.goto(URL_); await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), s); await page.reload();
  await page.locator('.slots3').waitFor(); await page.getByText(`${s.day + 1}. gün`).first().waitFor(); await look('gun27');
  await playLesson2('d27', (n) => n % 8 === 3); await playLesson2('d27b', () => false);
  const b1 = dayAt('b1-02'), b2 = dayAt('b2-03'), b2end = dayAt('b2-06');
  // 30 soruluk, 35 dakikalık deneme
  const learn = (upto) => { for (const p of c.program.slice(0, upto)) for (const w of c.units[p.unit].words) if (!s.words[w[0]]) { addWord(s, w[0], '2026-01-01'); s.words[w[0]].due = '2099-01-01'; } };
  learn(dayAt('b1-03')); await setSt((x) => { x.day = b1; x.slot = 2; x.words = s.words; x.log = {}; }); await btn('Bugünkü denemeye başla').click();
  await page.locator('.q').waitFor(); let e = (await st()).exam; assert.deepEqual([e.items.length, Math.round(e.remain / 60)], [30, 35]);
  for (let i = 0; i < 30; i++) { e = (await st()).exam; await look('b1-' + e.items[i].q.t); await answer(e.items[i].q, i % 5 !== 0, true); }
  await page.getByRole('heading', { name: /Deneme \d+/ }).first().waitFor(); assert.equal((await st()).exams.at(-1).score, 80); await look('b1-sonuc'); await btn('Ana ekrana dön').click();
  // B2 dersi: açıklama İngilizce, Türkçesi istenince açılır
  learn(b2); await setSt((x) => { x.day = b2; x.slot = 2; x.words = s.words; x.log = {}; });
  await page.goto(URL_ + '#/pratik/konu/b2-01'); const tr = page.getByText('Türkçe açıklama').first(); await tr.waitFor(); await tr.click(); await look('b2-gramer');
  await page.goto(URL_ + '#/'); await playLesson2('d37', () => false);
  // Yeni resimler ve yazı kontrolü
  for (const p of c.pictures.filter((x) => x.level > 'B')) {
    await page.goto(URL_ + `#/pratik/resim/${p.id}`); await page.getByRole('heading', { name: p.title }).waitFor(); await page.locator('textarea').fill(p.samples.join(' ')); await btn('Kontrol et').click();
    await page.locator('.sent').first().waitFor(); assert.equal(await page.locator('.sent.error').count(), 0, p.id); await look('resim-' + p.id);
  }
  // 40 soruluk B2 sonu sınavı
  learn(b2end + 1); await setSt((x) => { x.day = b2end; x.slot = 2; x.words = s.words; x.log = {}; }); await btn('Seviye sonu sınavına başla').click(); await page.locator('.q').waitFor();
  for (let i = 0; i < 40; i++) { e = (await st()).exam; assert.equal(e.items.length, 40); await answer(e.items[i].q, i % 10 !== 0, true); }
  await page.getByRole('heading', { name: 'B2 sonu sınavı' }).waitFor(); const x = await st(); assert.equal(x.exams.at(-1).score, 90); assert.equal(x.day, b2end + 1); await look('b2-sonu');
  await btn('Ana ekrana dön').click(); await page.getByText('Hangi IELTS’e gireceksin?').waitFor(); await look('ielts-secim');
}

/** IELTS: tür seçimi, dersler, süreli dinleme/okuma/yazma/konuşma, sonuç, alıştırmalar ve tam deneme. */
async function ielts() {
  // Ses motoru taklidi: cümleleri sayar ve hemen bitirir.
  await page.addInitScript(() => {
    window.said = [];
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ name: 'Test Female', lang: 'en-GB' }, { name: 'Test Male', lang: 'en-GB' }], speak: (u) => { window.said.push([u.text, u.voice?.name]); setTimeout(() => u.onend?.(), 1); }, cancel() {}, addEventListener() {}, removeEventListener() {} } });
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  });
  const c = loadContent(), s = emptyState();
  const learn = (n) => { for (const p of c.program.slice(0, n)) for (const w of c.units[p.unit].words) if (!s.words[w[0]]) { addWord(s, w[0], '2026-01-01'); s.words[w[0]].due = '2099-01-01'; } };
  s.settings.started = true; const D0 = dayAt('ie-01'), END = c.program.length; s.day = D0; learn(D0);
  await page.goto(URL_); await page.evaluate((x) => localStorage.setItem('ing.state.v1', JSON.stringify(x)), s); await page.reload();
  await page.getByText('Hangi IELTS’e gireceksin?').waitFor(); await look('ielts-secim'); await page.getByRole('button', { name: /^Academic/ }).click();
  if (PART === 'ielts') await playLesson2('d41', (n) => n % 9 === 3);
  learn(END);
  const jump = async (day, slot, mod = 'A') => { await setSt((x) => { x.day = day; x.slot = slot; x.words = s.words; x.log = {}; x.ielts.mod = mod; delete x.ielts.run; delete x.session; }); await page.locator('.slots3').waitFor(); };
  // 41. gün 3. ders: dinleme alıştırması dersin içinde
  if (PART === 'ielts') { await jump(D0, 2); await playLesson2('d41c', () => false); }

  const part = async (p, wrong = () => false) => {
    let k = 0;
    for (const g of p.groups) for (const q of g.qs) {
      const root = page.locator(`[data-q="${q.id}"]`);
      const bad = wrong(k++);
      if (g.type === 'gap') await root.locator('input').fill(bad ? 'xx' : q.a[0]);
      else if (['mcq', 'tfng', 'ynng'].includes(g.type)) await root.locator('.opt').nth(bad ? (q.a + 1) % 3 : q.a).click();
      else await root.locator('select').selectOption(String(bad ? (q.a ? 0 : 1) : q.a));
    }
  };
  const parts = (set, sec, mod) => partsOf(c, set, sec, mod);
  const listening = async (set, wrong) => {
    await page.getByRole('button', { name: 'Listening bölümünü başlat' }).click();
    for (const [i, p] of parts(set, 'L', 'A').entries()) {
      await btn(`${i + 1}. kısım`).click(); await page.evaluate(() => { window.said = []; });
      await look('L-' + p.id); await btn('Kaydı başlat').click(); await page.getByText('Kayıt bitti.').waitFor({ timeout: 40000 });
      const said = await page.evaluate(() => window.said);
      assert.equal(said.map((x) => x[0]).join(' ').replace(/\s+/g, ''), p.script.map((x) => x[2]).join(' ').replace(/\s+/g, ''), 'kayıt eksik okundu');
      if (new Set(p.script.map((x) => x[0][0])).size > 1) assert.equal(new Set(said.map((x) => x[1])).size, 2, 'konuşmacılar aynı sesle okundu');
      assert.equal(await btn('Yeniden dinle').count(), 0); await part(p, wrong && ((k) => wrong(i, k)));
    }
    await btn('Listening bölümünü bitir').click(); await btn('Evet, bitir').click();
  };
  const reading = async (set, mod, wrong) => {
    await btn('Reading bölümünü başlat').click();
    for (const [i, p] of parts(set, 'R', mod).entries()) { await btn(`${i + 1}. kısım`).click(); await look(`R-${p.id}-metin`); await btn('Sorular').click(); await look(`R-${p.id}-soru`); await part(p, wrong && ((k) => wrong(i, k))); }
    await btn('Reading bölümünü bitir').click(); await btn('Evet, bitir').click();
  };
  const writing = async (set, mod) => {
    await btn('Writing bölümünü başlat').click();
    for (const [i, t] of tasksOf(c, set, mod).entries()) { await btn(`Görev ${i + 1}`).click(); await look('W-' + t.id); await page.getByLabel('Yazın').fill(t.sample.join('\n\n') + (i ? '\n\nShe are happy.' : '')); }
    await btn('Writing bölümünü bitir').click(); await btn('Evet, bitir').click();
  };
  const speaking = async (set) => {
    await btn('Speaking bölümünü başlat').click();
    const steps = talkSteps(talkOf(c, set));
    for (const [i, q] of steps.entries()) {
      await page.getByText(`Soru ${i + 1} / ${steps.length}`).waitFor();
      if (q.cue) { await page.getByText('You should say:').waitFor(); await page.getByLabel('Notların').fill('my notes'); await look('S-kart'); await btn('Hazırım, konuşmaya başla').click(); await page.getByText('my notes').waitFor(); }
      await page.getByLabel('Cevabın').fill('I think so, because it is useful.'); if (!i) await look('S-soru');
      await btn(i === steps.length - 1 ? 'Konuşmayı bitir' : 'Sonraki soru').click();
    }
  };
  const rate = async (n) => { await page.getByText('Kendini değerlendir').first().waitFor(); const f = page.locator('.field select'); for (let i = 0; i < (await f.count()); i++) if (!(await f.nth(i).locator('xpath=..').innerText()).startsWith('Claude')) await f.nth(i).selectOption(String(n)); };
  let r, x;
  const res = async () => (await st()).ielts.results.at(-1);

  if (PART === 'ielts') {
  // Dinleme denemesi: yenilenince kaldığı yerden sürer
  await jump(D0 + 1, 2); await look('ana-ielts'); await btn('Bugünkü denemeye başla').click(); await look('hazirlik');
  await btn('Listening bölümünü başlat').click(); await btn('2. kısım').click(); await page.locator('input.gap, select, .opt').first().waitFor();
  await btn('1. kısım').click(); await page.locator('input.gap').first().fill('deneme'); await page.waitForTimeout(100); await page.getByRole('button', { name: /^Çık/ }).click(); await page.reload();
  await btn('Denemeye kaldığın yerden devam et').click(); assert.equal(await page.locator('input.gap').first().inputValue(), 'deneme');
  await setSt((x) => { x.ielts.run.wait = true; }); await btn('Denemeye kaldığın yerden devam et').click();
  await listening('T1', (i, k) => i === 3 && k > 5);
  await page.getByText('resmî IELTS sonucu değildir').first().waitFor(); r = await res(); assert.equal(r.right.L, 36); x = await st(); assert.deepEqual([x.day, x.slot], [D0 + 2, 0]);
  assert.equal(Object.keys(x.errors).filter((e) => e.startsWith('ielts:')).length >= 4, true); await page.locator('details.card').last().locator('summary').first().click(); await look('L-sonuc');
  // Okuma: Academic ve General
  await jump(D0 + 3, 2); await btn('Bugünkü denemeye başla').click(); await reading('T1', 'A', (i) => i > 0); r = await res(); assert.equal(r.right.R, 13); await page.getByText('%70 altında').waitFor(); await look('R-sonuc');
  await jump(D0 + 3, 2, 'G'); await btn('Bugünkü denemeye başla').click(); await reading('T1', 'G'); r = await res(); assert.deepEqual([r.right.R, r.mod], [40, 'G']);
  // Yazma
  await jump(D0 + 5, 2); await btn('Bugünkü denemeye başla').click(); await writing('T1', 'A'); await page.locator('.sent.error').waitFor(); assert.equal(await page.locator('.sent.error').count(), 1);
  await page.getByRole('button', { name: /gönder/ }).first().click(); const clip = await page.evaluate(() => navigator.clipboard.readText()); assert.match(clip, /Task Achievement/); assert.match(clip, /Grafikteki sayılar/);
  await rate(6); await page.locator('[data-band=W] b').filter({ hasText: '6,0' }).waitFor(); await look('W-sonuc');
  await page.getByLabel(/Claude ya da öğretmenin/).selectOption('5.5'); await page.locator('[data-band=W] b').filter({ hasText: '5,5' }).waitFor();
  // Konuşma
  await jump(D0 + 7, 2); await btn('Bugünkü denemeye başla').click(); await speaking('T1'); await rate(6); await page.locator('[data-band=S] b').filter({ hasText: '6,0' }).waitFor(); await look('S-sonuc');
  return;
  }
  // 50. gün: General tam deneme, sonra program biter
  await jump(END - 1, 2, 'G'); await look('ana-tam'); await btn('Bugünkü denemeye başla').click();
  await listening('T2'); await page.getByText('İstersen ara ver').waitFor(); await reading('T2', 'G'); await writing('T2', 'G'); await speaking('T2');
  await page.getByText('Tahmini genel puan').waitFor(); await rate(7); r = await res(); assert.deepEqual(r.right, { L: 40, R: 40 }); await page.locator('.huge').filter({ hasText: '8,0' }).waitFor(); await look('tam-sonuc');
  await btn('Ana ekrana dön').click(); await page.getByText(`${END} günlük program bitti`).waitFor();
  await page.goto(URL_ + '#/ilerleme'); await page.getByRole('heading', { name: 'IELTS denemeleri' }).waitFor(); await look('ielts-ilerleme');
  // Süre dolunca bölüm kendiliğinden biter
  await page.goto(URL_ + '#/pratik/ielts'); await look('ielts-menu'); await page.getByRole('button', { name: /yeniden çöz/ }).first().click(); await btn('Listening bölümünü başlat').click();
  await setSt((y) => { y.ielts.run.remain = 2; }); await btn('Kaldığın yerden devam et').click(); await page.getByText('ek deneme').waitFor(); x = await st(); assert.deepEqual([x.day, x.ielts.results.at(-1).extra], [END, true]);
  // Alıştırmalar
  for (const id of ['LP-1', 'RP-1']) {
    await page.goto(URL_ + '#/pratik/ielts/' + id); const p = c.ielts.parts.find((y) => y.id === id); await page.getByRole('heading', { name: p.sec === 'L' ? 'Listening alıştırması' : 'Reading alıştırması' }).waitFor(); if (id === 'RP-1') await btn('Sorular').click();
    await part(p, (k) => k === 0); await btn('Cevapları kontrol et').click(); await page.getByText('7 / 8 doğru').waitFor(); await look('alistirma-' + id);
  }
  for (const t of c.ielts.writing.filter((y) => y.set === 'P')) { await page.goto(URL_ + '#/pratik/ielts/' + t.id); await page.getByRole('heading', { name: t.title }).waitFor(); assert.equal(await page.getByLabel('Yazın').inputValue(), '', 'taslak başka göreve geçti'); await page.getByLabel('Yazın').fill(t.sample.join('\n\n')); await look('yazma-' + t.id); await btn('Kontrol et').click(); await page.getByText('Kesin bir dil hatası bulamadım').waitFor(); }
  await page.goto(URL_ + '#/pratik/ielts/SP1'); await page.getByText('Örnek cevap').first().waitFor(); await look('konusma-alistirma');
  // Çevrimdışı
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(300); await ctx.setOffline(true); await page.reload(); await page.getByText('Örnek cevap').first().waitFor();
}

/** Eski (50 günlük) sürümün kayıtları: otomatik yedek, taşıma, kaldığı yerden sürme, eski hâline dönme, ayrım turu. */
async function move() {
  const c = loadContent(), D = JSON.stringify;
  const file = (k) => readFileSync(new URL(`../tests/data/eski-kayit/${k}.json`, import.meta.url), 'utf8');
  const disk = () => page.evaluate(() => ({ s: localStorage.getItem('ing.state.v1'), b: JSON.parse(localStorage.getItem('ing.yedek') ?? '[]') }));
  const open = async (text) => { await page.goto(URL_); await page.evaluate((x) => { localStorage.clear(); localStorage.setItem('ing.state.v1', x); }, text); await page.evaluate(() => { location.hash = '#/'; }); await page.reload(); await page.locator('.home').waitFor(); };
  const same = (a, b, f) => { for (const k of f) assert.deepEqual(a[k], b[k], k); };
  const KEEP = ['words', 'errors', 'journal', 'log', 'exams', 'used', 'topics', 'speed', 'waiting'];
  // Yeni başlamış: ilk gün
  let old = file('yeni'); await open(old);
  await page.getByRole('heading', { name: 'Program genişledi' }).waitFor(); await look('tasima-yeni'); let d = await disk(); assert.equal(d.b[0].text, old);
  assert.equal(await states(), 'next,locked,locked'); await btn('Tamam').click(); assert.equal(await page.locator('.notice').count(), 0); await page.reload(); await page.locator('.home').waitFor(); assert.equal(await page.locator('.notice').count(), 0);
  await btn('Bugünkü derse başla').click(); await page.getByText('Yeni kelime').waitFor();
  // Yarım ders: aynı soruda açılır, sonuna kadar oynanır
  old = file('yarim-ders'); await open(old); const o1 = JSON.parse(old);
  d = await disk(); assert.equal(d.b[0].text, old); let s = JSON.parse(d.s); assert.deepEqual([s.day, s.slot, s.session.i], [o1.day, o1.slot, o1.session.i]); assert.deepEqual(s.session.steps, o1.session.steps); same(s, o1, KEEP);
  await look('tasima-yarim'); await btn('Derse kaldığın yerden devam et').click(); await playLesson('t1', (n) => n % 7 === 2); await btn('Ana ekrana dön').click(); assert.equal(await states(), 'done,done,next');
  // Yarım deneme
  old = file('yarim-deneme'); await open(old); await btn('Denemeye kaldığın yerden devam et').click();
  for (let i = 7; i < 20; i++) { const e = (await st()).exam; assert.equal(e.answers.length, i); await answer(e.items[i].q, true, true); }
  await page.getByRole('heading', { name: 'Deneme 2' }).waitFor(); s = await st(); assert.deepEqual([s.day, s.slot, s.exams.length], [4, 0, 2]);
  // Birkaç gün bitirmiş: çalışır, sonra eski hâline döner, yeniden geçer
  old = file('uc-gun'); await open(old); same(await st(), JSON.parse(old), KEEP); await page.getByText('4. gün').first().waitFor();
  await playLesson2('t2', () => false); assert.equal(await states(), 'done,next,locked'); const later1 = await st();
  await page.goto(URL_ + '#/ayarlar'); await look('ayarlar-yedek'); await page.locator('[data-why=guncelleme]').getByRole('button', { name: 'Bu hâline dön' }).click(); await btn('Evet, dön').click(); await page.getByText('o andaki hâline döndü').waitFor();
  const { hold, prog, ...rest } = await st(); assert.deepEqual([hold, prog], [true, 1]); assert.deepEqual({ ...rest, v: 1 }, JSON.parse(old));
  await page.reload(); await page.getByText('Eski düzendesin (50 gün)').waitFor(); await look('eski-duzen'); await page.goto(URL_ + '#/'); await page.locator('.slots3').waitFor(); assert.equal(await states(), 'next,locked,locked'); await playLesson2('t3', () => false);
  await page.goto(URL_ + '#/ayarlar'); d = await disk(); assert.equal(JSON.parse(d.b[0].text).slot, later1.slot);
  await btn('Yeni programa geç').click(); await page.getByText('Yeni programa geçtin').waitFor(); s = await st(); assert.deepEqual([s.prog, s.hold, s.day, s.slot], [2, undefined, 3, 1]);
  // Yedek dosyası
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-why=donus]').getByRole('button', { name: 'Dosya olarak indir' }).click()]); assert.deepEqual(JSON.parse(readFileSync(await dl.path(), 'utf8')).state, later1);
  await page.locator('input[type=file]').setInputFiles({ name: 'e.json', mimeType: 'application/json', buffer: Buffer.from(D({ app: 'ingilizcem', state: JSON.parse(file('gun-18-deneme')) })) }); await page.getByText('Yedek yüklendi.').waitFor();
  // 18. günde (eski): geçmiş zaman konularını bitirmiş; pekiştirme günleri Pratik'te
  s = await st(); assert.equal(c.program[s.day].unit, 'a2-04'); assert.equal(s.skipped.length, 17);
  await page.goto(URL_ + '#/'); await page.locator('.notice').waitFor(); await look('tasima-gun18'); await page.goto(URL_ + '#/pratik'); await look('pratik-yeni'); await page.goto(URL_ + '#/pratik/pekistirme'); await look('pekistirme');
  await page.getByRole('button', { name: /Dün akşam kim neredeydi/ }).click(); await playLesson('pek', (n) => n % 8 === 5); await btn('Ana ekrana dön').click(); s = await st(); assert.deepEqual([c.program[s.day].unit, s.slot, s.extra['a2-01-p1']], ['a2-04', 2, 1]);
  await playLesson2('t4', () => false);
  // Ayrım turu
  await page.goto(URL_ + '#/pratik/ayrim'); await look('ayrim'); await btn('10 soruya başla').click(); const all = new Map([...c.drill.practice].map((q) => [q.id, q]));
  for (let i = 0; i < 10; i++) { const q = all.get(await page.locator('.q').getAttribute('data-id')); await look('ayrim-' + q.t); await answer(q, i % 4 !== 1, false); await page.locator('.fb').waitFor(); assert.equal(await page.locator('.fb.no').count(), i % 4 === 1 ? 1 : 0, q.id); if (i % 4 === 1) await look('ayrim-yanlis'); await btn('Devam').click(); }
  await page.getByText('7 / 10').first().waitFor(); await look('ayrim-son'); assert.equal(Object.keys((await st()).errors).filter((x) => x.startsWith('ayrim:')).length, 3);
  // Ayrım günleri ve erken güne dönme
  await page.goto(URL_ + '#/ayarlar'); await page.getByLabel('Gün seç').selectOption({ label: '31. gün: didn\'t mı, wasn\'t mı?' }); await look('erken-gun'); await btn('31. güne dön').click(); await page.getByText('Program 31. güne alındı').waitFor();
  await setSt((x) => { x.log = {}; }); await playLesson2('ay1', () => false); await playLesson2('ay2', () => false); await playLesson2('ay3', () => false);
  await setSt((x) => { x.slot = 2; x.log = {}; }); await btn('Bugünkü denemeye başla').click(); await page.locator('.q').waitFor(); assert.ok((await st()).exam.items.filter((x) => x.q.id.startsWith('ayrim:')).length >= 2);
  // Yedeğe yer yoksa taşınmaz, dosya istenir
  old = file('uc-gun'); await page.goto(URL_); await page.addInitScript(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'ing.yedek' && window.name !== 'serbest') throw new Error('QuotaExceeded'); return f.call(this, k, v); }; });
  await page.evaluate((x) => { localStorage.clear(); localStorage.setItem('ing.state.v1', x); }, old); await page.reload(); await page.getByRole('heading', { name: 'Önce yedek al' }).waitFor(); await look('yer-yok'); assert.equal((await disk()).s, old);
  const [d2] = await Promise.all([page.waitForEvent('download'), btn('Yedeği indir').click()]); const f2 = JSON.parse(readFileSync(await d2.path(), 'utf8')).state; assert.deepEqual(f2.words, JSON.parse(old).words); assert.equal((await disk()).s, old);
  await btn('Dosya indi, devam et').click(); await page.locator('.slots3').waitFor(); assert.equal((await st()).prog, 2);
}

async function playLesson2(tag, wrong) {
  await page.locator('.slots3').waitFor();
  if (await page.getByText('Yine de şimdi devam et').count()) await page.getByText('Yine de şimdi devam et').click();
  await btn('Bugünkü derse başla').click();
  const n = await playLesson(tag, wrong); await btn('Ana ekrana dön').click(); return n;
}
