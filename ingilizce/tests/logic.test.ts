import test from 'node:test';
import assert from 'node:assert/strict';
import { check, matchOption, normalize } from '../src/lib/check.ts';
import { addWord, dueWords, emptyState, INTERVALS, parseBackup, recordAnswer, streak, week, wordAllowance } from '../src/lib/progress.ts';
import { advance, answerInSession, finishLesson, isExamSlot, nextSlot, programDone, skipToMini, startLesson, startShort } from '../src/lib/plan.ts';
import { doneLevels, finishExam, makeDayExam, makeExam, makeLevelExam, SECTIONS } from '../src/lib/exam.ts';
import { endSection, finishIelts, startIelts } from '../src/lib/ielts.ts';
import { addDays, weekStart } from '../src/lib/util.ts';
import type { Question, State } from '../src/lib/types.ts';
// @ts-ignore düz JS yardımcı
import { loadContent } from '../scripts/load-content.mjs';

const c = loadContent() as import('../src/lib/types.ts').Content;
const D = '2026-03-02';
let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('kısaltma, büyük harf, noktalama ve Türkçe klavye farkları doğru sayılır', () => {
  for (const g of ["I'm happy.", 'i am happy', 'I’m happy', 'ı am happy', 'İ am happy!']) assert.ok(check(g, ['I am happy.']).ok, g);
  assert.ok(check("she isn't married", ['She is not married.']).ok);
  assert.ok(check("I can't swim", ['I can not swim.']).ok);
  assert.ok(check("I'm 25 years old", ['I am twenty-five years old.']).ok);
  assert.ok(!check('I is happy', ['I am happy.']).ok);
  assert.ok(!check('', ['I am happy.']).ok);
  assert.ok(check("I'd like a coffee", ['I would like a coffee.']).ok);
  assert.ok(check("he won't come", ['He will not come.']).ok);
  assert.ok(check("they didn't go", ['They did not go.']).ok);
  assert.ok(check("I'm not going to drive", ['I am not going to drive.']).ok);
  assert.ok(!check('They went not', ['They did not go.']).ok);
  assert.notEqual(normalize("Ali's house"), normalize('Ali is house'));
  assert.equal(check('i am happy', ['I am happy.']).notes.length, 3);
  assert.equal(check('I am happy.', ['I am happy.']).notes.length, 0);
});

test('rol yapmada yazılan cevap doğru dala eşlenir', () => {
  const o = ['Can I have a tea, please?', 'Can I have a coffee, please?', 'Can I have the menu, please?'];
  assert.equal(matchOption('coffee please', o), 1);
  assert.equal(matchOption('I want tea', o), 0);
  assert.equal(matchOption('hello', o), -1);
});

test('aralıklı tekrar 1, 3, 7, 14, 30 gün; yanlışta başa döner', () => {
  const s = emptyState();
  addWord(s, 'hello', D);
  const q = { id: 'w:hello:mean', word: 'hello', t: 'spell', q: '', a: ['hello'] } as Question;
  let day = D;
  const gaps = [1];
  assert.equal(s.words.hello.due, addDays(D, 1));
  for (let i = 0; i < 5; i++) { day = s.words.hello.due; recordAnswer(s, q, true, day); gaps.push((+new Date(s.words.hello.due) - +new Date(day)) / 864e5); }
  assert.deepEqual(gaps.slice(0, 5).map(Math.round), INTERVALS);
  recordAnswer(s, q, false, day);
  assert.equal(s.words.hello.due, addDays(day, 1));
});

test('hata defteri: farklı 3 günde doğru bilinince çıkar', () => {
  const s = emptyState();
  const q = { id: 'x', t: 'fill', q: '', a: ['a'] } as Question;
  recordAnswer(s, q, false, D);
  recordAnswer(s, q, true, D);
  assert.equal(s.errors.x.dates.length, 0);
  recordAnswer(s, q, true, addDays(D, 1)); recordAnswer(s, q, true, addDays(D, 1));
  assert.equal(s.errors.x.dates.length, 1);
  recordAnswer(s, q, true, addDays(D, 2));
  assert.ok(s.errors.x);
  recordAnswer(s, q, true, addDays(D, 5));
  assert.equal(s.errors.x, undefined);
});

test('günde en çok 20 yeni kelime; tekrar birikirse azalır', () => {
  const s = emptyState();
  assert.equal(wordAllowance(s, D), 20);
  for (let i = 0; i < 71; i++) s.words['k' + i] = { stage: 0, due: D, added: '2026-01-01', right: 0, wrong: 0 };
  assert.equal(wordAllowance(s, D), 10);
  for (let i = 0; i < 30; i++) s.words['m' + i] = { stage: 0, due: D, added: '2026-01-01', right: 0, wrong: 0 };
  assert.equal(wordAllowance(s, D), 5);
});

function doLesson(s: State, date: string, ok: () => boolean) {
  const ses = startLesson(c, s, date, rng);
  let n = 0;
  while (ses.i < ses.steps.length) {
    assert.ok(n++ < 400, 'ders bitmiyor');
    const st = ses.steps[ses.i];
    if (st.k === 'word') addWord(s, st.en, date);
    if (st.k === 'q') { const r = st.rep || ok(); recordAnswer(s, st.q, r, date); answerInSession(ses, r); }
    ses.elapsed += 18; // adım başına ortalama süre
    advance(ses);
  }
  assert.equal(new Set(ses.steps.map((x) => x.ph)).has(3), true);
  finishLesson(c, s, date);
  return ses;
}

test('68 günlük program: 170 ders, 25 deneme, 4 seviye sonu sınavı, 5 IELTS denemesi; sınavlar tekrarsız ve oranlı', () => {
  const s = emptyState();
  const drills = (items: { q: { id: string } }[]) => items.filter((x) => x.q.id.startsWith('ayrim:')).length;
  let lessons = 0, exams = 0, levels = 0, ielts = 0, date = D;
  const used = new Set<string>();
  while (!programDone(c, s)) {
    if (isExamSlot(c, s)) {
      const errs = new Set(Object.keys(s.errors));
      const day = s.day, plan = c.program[day].ielts;
      if (plan) {
        const run = startIelts(s, plan.set, plan.secs, false);
        while (!endSection(run)) assert.equal(run.wait, true);
        const r = finishIelts(c, s, date);
        assert.equal(r.no, ++ielts); assert.equal(s.ielts!.run, undefined);
        nextSlot(c, s);
        if (s.slot === 0) date = addDays(date, 1);
        continue;
      }
      const e = makeDayExam(c, s, rng);
      const B = c.units[c.program[day].unit].level.startsWith('B');
      if (e.level) {
        assert.equal(e.items.length, B ? 40 : 30); assert.equal(e.remain, B ? 2700 : 1800);
        for (const sct of SECTIONS) assert.equal(e.items.filter((x) => x.s === sct).length, B ? 8 : 6);
        const all = c.program.map((p) => p.unit).filter((u) => c.units[u].level === e.level);
        const topic = (u: string) => c.units[u].base ?? u;
        for (const u of all.filter((k) => !c.units[k].base)) assert.ok(e.items.some((x) => topic(x.q.unit!) === u), `${e.level} sınavında konu yok: ${u}`);
        if (e.level === 'A2') assert.ok(drills(e.items) >= 2);
        for (const x of e.items) { assert.ok(all.includes(x.q.unit!)); assert.ok(!used.has(x.q.id), 'tekrar: ' + x.q.id); used.add(x.q.id); }
        e.answers = e.items.map(() => ({ ok: true, given: 'x' }));
        const r = finishExam(c, s, date);
        assert.equal(r.score, 100); assert.equal(r.level, e.level);
        levels++;
        if (s.slot === 0) date = addDays(date, 1);
        continue;
      }
      const N = B ? 30 : 20; assert.equal(e.items.length, N); assert.equal(e.remain, B ? 2100 : 1200);
      for (const sct of SECTIONS) assert.equal(e.items.filter((x) => x.s === sct).length, N / 5);
      assert.equal(new Set(e.items.map((x) => x.q.id)).size, N);
      const fromErr = e.items.filter((x) => errs.has(x.q.id));
      assert.ok(Math.abs(fromErr.length - N * 0.15) <= 0.5, `hata defteri payı ${fromErr.length}/${N}`);
      for (const x of e.items) if (!errs.has(x.q.id)) { assert.ok(!used.has(x.q.id), 'tekrar: ' + x.q.id); used.add(x.q.id); }
      if (day > 1) {
        const recent = [c.program[day].unit, c.program[day - 1].unit];
        assert.equal(e.items.filter((x) => !errs.has(x.q.id) && !x.q.id.startsWith('ayrim:') && !recent.includes(x.q.unit!)).length, Math.round(N * 0.25));
        if (c.units[c.program[day].unit].level === 'A2' && day > c.program.findIndex((p) => p.unit === 'a2-ayrim-1')) assert.ok(drills(e.items) >= 2, `gün ${day + 1}: ayrım sorusu az`);
      }
      e.answers = e.items.map((_, i) => ({ ok: i % 2 === 0, given: 'x' }));
      const r = finishExam(c, s, date);
      assert.equal(r.score, 50); assert.equal(r.wrong.length, N / 2); assert.ok(s.weak.length > 0);
      exams++;
    } else { doLesson(s, date, () => rng() > 0.2); lessons++; }
    if (s.slot === 0) date = addDays(date, 1);
  }
  assert.deepEqual([lessons, exams, levels, ielts], [170, 25, 4, 5]);
  assert.deepEqual(s.ielts!.results.map((r) => r.secs.join('')), ['L', 'R', 'W', 'S', 'LRWS']);
  assert.deepEqual(doneLevels(c, s), ['A1', 'A2', 'B1', 'B2']);
  const learned = Object.keys(s.words).length;
  assert.equal(learned + s.waiting.length, Object.values(c.units).reduce((n, u) => n + u.words.length, 0));
  // Kalan kelimeler program bitince günlük kısa tekrarda öğretilir.
  assert.ok(s.waiting.length < (learned + s.waiting.length) * 0.1, `bekleyen kelime ${s.waiting.length}`);
  for (const [d, l] of Object.entries(s.log)) assert.ok(l.words <= 20, d);
  assert.ok(streak(s, addDays(date, -1)) >= 40);
  assert.equal(week(s, D).lessons, 21);
  const short = startShort(c, s, date, rng);
  assert.ok(short.steps.length > 10);
  assert.ok(makeExam(c, s, true, rng).items.length === 30);
  // Seviye sınavı yeniden çözülebilir; program sırası değişmez
  const again = makeLevelExam(c, s, 'A1', true, rng);
  assert.equal(again.items.length, 30);
  again.answers = again.items.map(() => ({ ok: true, given: '' }));
  const day = s.day; finishExam(c, s, date); assert.equal(s.day, day);
});

test('kaçan gün programı kaydırır, birikme olmaz', () => {
  const s = emptyState();
  doLesson(s, D, () => true);
  const later = addDays(D, 12);
  doLesson(s, later, () => true);
  assert.deepEqual([s.day, s.slot], [0, 2]);
  assert.equal(streak(s, later), 1);
});

test('mini test %80 altındaysa yanlışlar tekrar gelir; mini teste geç cümle kurmayı atlamaz', () => {
  const s = emptyState();
  const ses = startLesson(c, s, D, rng);
  while (ses.steps[ses.i].ph !== 2) advance(ses);
  skipToMini(ses);
  assert.equal(ses.steps[ses.i].k, 'own');
  while (ses.steps[ses.i].ph !== 3) advance(ses);
  answerInSession(ses, true);
  assert.equal(ses.answered, ses.i);
  ses.miniAsked = ses.miniRight = 0;
  const from = ses.i, mini = ses.steps.length - from;
  for (let i = 0; i < mini; i++) { answerInSession(ses, i > 2); advance(ses); }
  assert.equal(ses.steps.length - from, mini + 3);
  assert.ok(ses.steps.at(-1)!.rep);
});

test('süresi dolan alıştırma soruları atlanır, etkinlikler kalır', () => {
  const s = emptyState();
  const ses = startLesson(c, s, D, rng);
  while (ses.steps[ses.i].ph !== 2) advance(ses);
  ses.elapsed = 1300; advance(ses);
  assert.equal(ses.steps[ses.i].k, 'own');
});

test('yedek: bozuk dosya reddedilir, geçerli dosya açılır', () => {
  assert.throws(() => parseBackup('{"a":1}'));
  const s = emptyState(); addWord(s, 'hello', D);
  assert.deepEqual(parseBackup(JSON.stringify({ app: 'ingilizcem', state: s })), s);
});

test('hafta pazartesi başlar, tekrar listesi yanlışları öne alır', () => {
  assert.equal(weekStart('2026-03-08'), '2026-03-02');
  const s = emptyState(); addWord(s, 'yes', D); addWord(s, 'no', D); s.words.no.wrong = 2;
  assert.deepEqual(dueWords(s, addDays(D, 1)), ['no', 'yes']);
});

test('didn\'t / wasn\'t / weren\'t: en az 300 soru, her A2 dersinde ayrım soruları, deneme soruları derste çıkmaz', () => {
  const written = new Set(Object.values(c.units).flatMap((u) => [...u.gram, ...u.skill, ...u.mini, ...Object.values(u.exam).flat()]).filter((q) => /didn't|wasn't|weren't/.test(JSON.stringify(q))).map((q) => q.id));
  const bank = [...c.drill.practice, ...c.drill.exam];
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  assert.ok(written.size + bank.length >= 300, `${written.size} + ${bank.length}`);
  const own = new Set(c.drill.practice.map((q) => q.id));
  const from = c.program.findIndex((p) => p.unit === 'a2-ayrim-1'), end = c.program.findIndex((p) => p.unit === 'b1-01');
  for (let day = from + 1; day < end; day++) {
    const s = emptyState(); s.day = day; startLesson(c, s, '2026-03-01');
    const got = s.session!.steps.filter((x) => x.k === 'q' && x.q.id.startsWith('ayrim:')).map((x) => (x as { q: { id: string } }).q.id);
    assert.ok(got.length >= 2, `gün ${day + 1}: ${got.length}`); assert.ok(got.every((id) => own.has(id)));
  }
});
