/* İçerik denetimi: cevap anahtarları, boşluklar, seçenekler, dallanan diyaloglar ve havuz büyüklükleri. */
import { ruleChecker } from '../src/lib/writing/index.ts';
import { loadContent } from './load-content.mjs';
import { check, normalize, tokens, matchOption } from '../src/lib/check.ts';
import { asQuestion, evidence, isRight, optionsOf, partsOf, questionsOf, talkOf, talkSteps, tasksOf, textStats } from '../src/lib/ielts.ts';
import { PROGRAM_VERSION } from '../src/lib/progress.ts';
import { canGap } from '../src/lib/plan.ts';

const c = loadContent();
const errors = [];
const bad = (id, m) => errors.push(`${id}: ${m}`);
const KNOWN = ['fill', 'choose', 'order', 'tr', 'dict', 'error', 'dialog', 'read', 'listen'];
const seenKeys = new Map();

function question(q) {
  const id = q.id;
  if (!KNOWN.includes(q.t)) return bad(id, `bilinmeyen tür ${q.t}`);
  if (q.t !== 'dict' && !q.w) bad(id, 'açıklama (w) yok');
  if (['fill', 'dict', 'error'].includes(q.t) && !q.tr) bad(id, 'Türkçesi (tr) yok');
  const key = JSON.stringify([q.t, q.q, q.a, q.say, q.text, q.lines]);
  if (seenKeys.has(key)) bad(id, `aynı soru: ${seenKeys.get(key)}`); else seenKeys.set(key, id);
  if (q.o) {
    if (!(Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length)) bad(id, 'doğru seçenek sırası geçersiz');
    if (q.o.length < 3 || new Set(q.o.map((x) => x.toLowerCase())).size !== q.o.length) bad(id, 'seçenekler eksik ya da tekrarlı');
  } else if (q.t !== 'error') {
    if (!Array.isArray(q.a) || !q.a.length) bad(id, 'cevap yok');
    for (const a of q.a) if (!check(a, q.a).ok) bad(id, `cevap kendi denetiminden geçmiyor: ${a}`);
    if (new Set(q.a.map(normalize)).size !== q.a.length) bad(id, 'gereksiz eş cevap');
  }
  if (q.t === 'fill' && (q.q.match(/___/g) ?? []).length + (/\([a-z]+\)$/.test(q.q) ? 0 : 0) !== 1) bad(id, 'tek boşluk olmalı');
  if (q.t === 'choose' && (q.q.match(/___/g) ?? []).length > 1) bad(id, 'birden çok boşluk');
  if (q.t === 'dialog' && q.lines.filter((l) => l[1].includes('___')).length !== 1) bad(id, 'diyalogda tek boşluk olmalı');
  if (['tr', 'order', 'dict'].includes(q.t)) for (const a of q.a) if (!/^[A-Z].*[.?!]$/.test(a)) bad(id, `cümle biçimi: ${a}`);
  if (q.t === 'order') for (const a of q.a) if (/[.;:!?] /.test(a)) bad(id, `sıralama sorusunda ara noktalama kelime kutusuna yapışır: ${a}`);
  if (q.t === 'order') for (const a of q.a) if (tokens(a).slice().sort().join() !== tokens(q.a[0]).slice().sort().join()) bad(id, `aynı kelimelerle kurulamıyor: ${a}`);
  if (q.t === 'error') {
    const ws = q.q.split(' ').map((w) => w.replace(/[.,?!]/g, ''));
    if (ws.filter((w) => w === q.wrong).length !== 1) bad(id, `“${q.wrong}” cümlede tam bir kez geçmeli`);
    if (q.fix.some((f) => normalize(f) === normalize(q.wrong))) bad(id, 'düzeltme yanlışla aynı');
  }
}

const allWords = new Set();
for (const u of Object.values(c.units)) {
  for (const q of [...u.gram, ...u.skill, ...u.mini, ...Object.values(u.exam).flat()]) question(q);
  if (u.words.length > 20 || u.words.length < (u.base ? 6 : 8) || (u.base && u.words.length > 8)) bad(u.id, `kelime sayısı ${u.words.length}`);
  if (new Set(u.words.map((w) => w[1])).size !== u.words.length) bad(u.id, 'aynı Türkçe anlam iki kez');
  for (const w of u.words) {
    if (w.length !== 5 || w.some((x) => !x)) bad(u.id, `eksik kelime alanı: ${w[0]}`);
    if (allWords.has(w[0])) bad(u.id, `kelime daha önce öğretildi: ${w[0]}`);
    allWords.add(w[0]);
    if (!canGap(w)) console.log(`  not: ${u.id} “${w[0]}” örnek cümlede birebir geçmiyor (boşluk sorusu üretilmez)`);
  }
  if (u.mini.length !== 10 || u.own.length !== 2 || u.shadow.length < 5 || u.journal.starters.length !== 3 || u.journal.samples.length !== 3) bad(u.id, 'bölüm eksik');
  for (const o of u.own) for (const s of o.samples) if (!new RegExp(o.must, 'i').test(normalize(s))) bad(u.id, `örnek cevap kendi koşulunu sağlamıyor: ${s}`);
  const min = { gramer: 8, dinleme: 5, okuma: 4, yazma: 5 };
  if (u.level !== 'IELTS') for (const [k, n] of Object.entries(min)) if (u.exam[k].length < n) bad(u.id, `sınav havuzu küçük: ${k}`);
}
for (const q of c.placement) question(q);
for (const u of Object.values(c.units)) for (const [k, t] of Object.entries(u.texts ?? {})) if (!t || ![...u.skill, ...u.exam.okuma].some((q) => q.text === t)) bad(u.id, `metin boş ya da kullanılmıyor: ${k}`);
c.program.forEach((p, i) => { if (p.day !== i + 1 || (p.kind === 'sinav') !== (i % 2 === 1)) bad(`gün ${p.day}`, 'gün sırası ya da türü yanlış'); });
for (const u of Object.values(c.units)) if (u.base) { const at = (id) => c.program.findIndex((p) => p.unit === id); if (at(u.base) < 0 || at(u.base) > at(u.id)) bad(u.id, 'pekiştirme günü konusundan önce'); }
// Taşıma: eski programların her konusu yeni programda bulunmalı.
for (const old of c.programs.slice(0, -1)) for (const p of old) if (!c.program.some((x) => x.unit === p.unit)) bad(p.unit, 'eski programdaki konu yeni programda yok');
if (c.programs.length !== PROGRAM_VERSION) bad('program', 'PROGRAM_VERSION ile program sayısı uyuşmuyor');
{ const n = {}; for (const q of [...c.drill.practice, ...c.drill.exam]) { n[q.t] = (n[q.t] ?? 0) + 1; q.t === 'neg' ? q.a.forEach((a) => { if (!check(a, q.a).ok || !/^[A-Z0-9].*\.$/.test(a)) bad(q.id, `cevap: ${a}`); }) : question(q); } console.log('  ayrım turu:', JSON.stringify(n)); }
const levels = [...new Set(c.program.map((p) => c.units[p.unit]?.level))];
for (const l of levels.filter((x) => x !== 'IELTS')) { const last = c.program.filter((p) => c.units[p.unit]?.level === l).at(-1); if (!last.levelExam || last.kind !== 'sinav') bad(l, 'seviye sonu sınavı yok'); }
if (Object.keys(c.units).length !== c.program.length) bad('program', 'programda olmayan konu var');
for (const q of c.placement) if (levels.includes(q.level) && c.units[q.from]?.level !== q.level) bad(q.id, 'konu etiketi seviyeye uymuyor');
for (const p of c.program) {
  if (!c.units[p.unit]) bad(`gün ${p.day}`, 'konu yok');
  if (p.kind === 'normal' && !p.practice && !(c.roles.some((r) => r.id === p.role) && c.pictures.some((x) => x.id === p.picture))) bad(`gün ${p.day}`, 'rol ya da resim yok');
}
for (const role of ['garson', 'doktor', 'vize']) for (const l of ['A1', 'A2', 'B1', 'B2']) if (!c.roles.some((r) => r.role === role && r.level === l)) bad(role, `${l} sürümü yok`);
for (const r of c.roles) {
  const reach = new Set(), stack = ['start'];
  while (stack.length) {
    const k = stack.pop();
    if (reach.has(k)) continue;
    reach.add(k);
    const n = r.nodes[k];
    if (!n) { bad(r.id, `düğüm yok: ${k}`); continue; }
    if (!n.n || !n.tr) bad(r.id, `metin eksik: ${k}`);
    if (!n.o.length && k !== 'end') bad(r.id, `çıkmaz: ${k}`);
    n.o.forEach((o, i) => { if (matchOption(o.t, n.o.map((x) => x.t)) !== i) bad(r.id, `yazılan cevap ayırt edilemiyor: ${k}/${o.t}`); stack.push(o.next); });
  }
  for (const k of Object.keys(r.nodes)) if (!reach.has(k)) bad(r.id, `ulaşılamayan düğüm: ${k}`);
  if (!reach.has('end')) bad(r.id, 'son yok');
}
for (const p of c.pictures) {
  const r = await ruleChecker.check({ kind: 'resim', lines: p.samples, samples: p.samples, checks: p.checks.map(([label, test]) => ({ label, test })), picture: { items: p.items.map((x) => x[0]), help: p.help.map((x) => x[0]) } });
  for (const k of r.checks) if (!k.ok) bad(p.id, `örnek cevap şu maddeyi sağlamıyor: ${k.label}`);
  for (const s of r.sentences) if (s.status !== 'ok') bad(p.id, `yazı kontrolü örnek cevabı doğru bulmuyor: ${s.text}`);
}
// IELTS: her cevap, metinde birebir geçen bir cümleye dayanmalı.
const I = c.ielts;
const errorIn = async (id, lines) => { const r = await ruleChecker.check({ kind: 'cumle', lines, samples: lines }); for (const s of r.sentences) if (s.status === 'error') bad(id, `yazı kontrolü örnekte hata buluyor: ${s.text} → ${s.fixed[0]}`); };
for (const p of I.parts) {
  const whole = (p.script ?? p.text).map((x) => x.at(-1)).join('\n');
  const seenQ = new Set();
  for (const { g, q } of questionsOf(p)) {
    if (!q.w || !q.ev) bad(q.id, 'açıklama ya da kanıt yok');
    if (seenQ.has(q.q) && g.type !== 'headings') bad(q.id, 'aynı soru iki kez'); seenQ.add(q.q);
    const ev = evidence(p, q);
    if (!whole.includes(ev)) bad(q.id, `kanıt metinde geçmiyor: ${ev}`);
    if (g.type === 'gap') {
      const max = /ONE WORD ONLY/.test(g.ins) ? 1 : /NO MORE THAN TWO/.test(g.ins) ? 2 : 0;
      if (!max) bad(q.id, 'kelime sınırı yazmıyor');
      if (q.q.split('___').length !== 2) bad(q.id, 'tek boşluk olmalı');
      if (q.a[0].replace(/\d[\d.]*/g, '').trim().split(/\s+/).filter(Boolean).length > max) bad(q.id, `cevap sınırı aşıyor: ${q.a[0]}`);
      if (!q.a.some((a) => ` ${normalize(ev)} `.includes(` ${normalize(a)} `) || ev.replace(/-/g, '').toLowerCase().includes(a.toLowerCase()))) bad(q.id, `cevap kanıtta geçmiyor: ${q.a[0]}`);
      for (const a of q.a) if (!isRight(q, a)) bad(q.id, `cevap kabul edilmiyor: ${a}`);
    } else {
      const o = optionsOf(g, q);
      if (!(q.a >= 0 && q.a < o.length) || o.length < 3 || new Set(o).size !== o.length) bad(q.id, 'seçenekler bozuk');
    }
    const e = asQuestion(p, g, q);
    if (e.o.length !== 3 || new Set(e.o).size !== 3 || !e.o[e.a]) bad(q.id, `hata defteri sorusu bozuk: ${e.o.join(' | ')}`);
  }
}
for (const set of ['T1', 'T2']) {
  for (const [sec, mod] of [['L', 'A'], ['R', 'A'], ['R', 'G']]) { const n = partsOf(c, set, sec, mod).flatMap(questionsOf).length; if (n !== 40) bad(set, `${sec}${mod}: ${n} soru (40 olmalı)`); }
  for (const m of ['A', 'G']) if (tasksOf(c, set, m).some((t) => !t)) bad(set, `yazma görevi eksik: ${m}`);
  if (talkSteps(talkOf(c, set)).length < 12) bad(set, 'konuşma eksik');
}
for (const t of I.writing) {
  const st = textStats(t.sample.join('\n\n'), t.kind);
  if (st.words < st.min) bad(t.id, `örnek cevap kısa: ${st.words}`);
  if (t.kind === '1A' ? !t.chart || !st.overview : t.kind === '1G' && t.points.length !== 3) bad(t.id, 'görev eksik');
  if (t.kind !== '1G' && st.short.length) bad(t.id, `örnekte kısaltma: ${st.short}`);
  if (t.chart?.series?.some(([, v]) => v.length !== t.chart.x.length)) bad(t.id, 'grafik verisi eksik');
  await errorIn(t.id, t.sample.filter((x) => !/^(Dear|Yours|Best|Kind)\b/.test(x)));
}
for (const t of I.speaking) await errorIn(t.id, talkSteps(t).map((q) => q.sample));
for (const p of c.program) {
  if (p.practice && !(p.practice === 'WP-1' || [...I.parts, ...I.writing, ...I.speaking].some((x) => x.id === p.practice && x.set === 'P'))) bad(`gün ${p.day}`, `alıştırma yok: ${p.practice}`);
  if (!c.units[p.unit]) bad(`gün ${p.day}`, 'konu yok');
}
if (errors.length) { console.error(`${errors.length} içerik hatası:\n` + errors.join('\n')); process.exit(1); }
console.log(`İçerik tamam: ${Object.keys(c.units).length} konu, ${allWords.size} kelime, ${seenKeys.size} yazılmış soru, ${c.roles.length} rol, ${c.pictures.length} resim; IELTS: ${I.parts.reduce((n, p) => n + questionsOf(p).length, 0)} soru, ${I.writing.length} yazma, ${I.speaking.length} konuşma.`);
