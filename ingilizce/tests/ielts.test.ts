import test from 'node:test';
import assert from 'node:assert/strict';
import { asQuestion, band, bandFor, bandText, countWords, endSection, finishIelts, half, isRight, overall, partsOf, questionsOf, SEC_TIME, startIelts, textStats } from '../src/lib/ielts.ts';
import { emptyState, parseBackup } from '../src/lib/progress.ts';
import type { IeltsMod, IeltsQ } from '../src/lib/types.ts';
// @ts-ignore düz JS yardımcı
import { loadContent } from '../scripts/load-content.mjs';

const c = loadContent() as import('../src/lib/types.ts').Content;
const D = '2026-03-02';
const keyOf = (q: IeltsQ) => (Array.isArray(q.a) ? q.a[0] : String(q.a));
const fill = (set: string, sec: 'L' | 'R', mod: IeltsMod, n = 40) => Object.fromEntries(partsOf(c, set, sec, mod).flatMap(questionsOf).slice(0, n).map(({ q }) => [q.id, keyOf(q)]));

test('bant puanı: tablo azalmaz, yarım puana yuvarlanır', () => {
  for (const [s, m] of [['L', 'A'], ['R', 'A'], ['R', 'G']] as const) {
    let last = 0;
    for (let n = 0; n <= 40; n++) { const b = bandFor(s, m, n); assert.ok(b >= last, `${s}${m} ${n}`); last = b; }
    assert.equal(last, 9); assert.equal(bandFor(s, m, 0), 0);
  }
  assert.ok(bandFor('R', 'G', 30) < bandFor('R', 'A', 30), 'General okuma daha katı puanlanır');
  assert.deepEqual([6.125, 6.25, 6.5, 6.75, 6.7].map(half), [6, 6.5, 6.5, 7, 6.5]);
  assert.equal(bandText(6.5), '6,5'); assert.equal(bandText(undefined), '–');
});

test('boşluk cevabı: büyük harf ve boşluk önemsiz, yazım önemli, sınırı aşan cevap yanlış', () => {
  const q = { id: 'x', q: 'a ___', a: ['garden'], ev: '', w: '' } as IeltsQ;
  for (const ok of ['garden', 'Garden ', 'GARDEN.']) assert.ok(isRight(q, ok), ok);
  for (const no of ['', undefined, 'gardn', 'the big garden']) assert.ok(!isRight(q, no as string), String(no));
  assert.ok(!isRight({ ...q, a: 0 } as IeltsQ, '')); assert.ok(isRight({ ...q, a: 0 } as IeltsQ, '0'));
});

test('tam deneme: dört bölüm, puan, zayıf konu ve hata defteri', () => {
  const s = emptyState(); s.day = c.program.length - 1;
  s.ielts = { mod: 'A', results: [], draft: {} };
  const run = startIelts(s, 'T2', ['L', 'R', 'W', 'S'], false);
  assert.equal(run.remain, SEC_TIME.L);
  Object.assign(run.ans, fill('T2', 'L', 'A'), fill('T2', 'R', 'A', 20));
  assert.equal(endSection(run), false); assert.deepEqual([run.i, run.wait, run.remain], [1, true, SEC_TIME.R]);
  assert.equal(endSection(run), false); assert.equal(endSection(run), false); assert.equal(endSection(run), true);
  const r = finishIelts(c, s, D);
  assert.deepEqual(r.right, { L: 40, R: 20 });
  assert.deepEqual(s.weak.map((w) => w.unit), ['ie-03', 'ie-04']);
  assert.equal(Object.keys(s.errors).length, 5, 'boş soruların yalnız beşi deftere girer');
  assert.equal(overall(r), undefined);
  r.rate = { W1: [6, 6, 6, 6], W2: [7, 7, 6, 6], S: [6, 6, 5, 6] };
  assert.equal(band(r, 'W'), 6.5); assert.equal(band(r, 'S'), 6);
  r.given.W = 5.5; assert.equal(band(r, 'W'), 5.5);
  assert.equal(overall(r), half((9 + band(r, 'R')! + 5.5 + 6) / 4));
  assert.ok(parseBackup(JSON.stringify({ app: 'ingilizcem', state: s })).ielts?.results.length === 1, 'yedek IELTS sonuçlarını taşır');
});

test('General Training farklı okuma ve mektup getirir', () => {
  const ids = (m: IeltsMod) => partsOf(c, 'T1', 'R', m).map((p) => p.id);
  assert.notDeepEqual(ids('A'), ids('G'));
  assert.deepEqual(partsOf(c, 'T1', 'L', 'A'), partsOf(c, 'T1', 'L', 'G'));
});

test('hata defteri sorusunun doğru şıkkı gerçekten doğrudur', () => {
  for (const p of c.ielts.parts) for (const { g, q } of questionsOf(p)) {
    const e = asQuestion(p, g, q) as { o: string[]; a: number };
    if (g.type === 'gap') assert.equal(e.o[e.a], (q.a as string[])[0]);
    if (g.type === 'mcq') assert.equal(e.o[e.a], q.o![q.a as number]);
    if (g.type === 'tfng') assert.equal(e.o[e.a], ['TRUE', 'FALSE', 'NOT GIVEN'][q.a as number]);
  }
});

test('yazı ölçümü', () => {
  assert.equal(countWords("It's a well-known fact – 25% of people agree."), 8);
  const t = textStats("Overall, sales rose. However, I don't know why.", '1A');
  assert.equal(t.overview, true); assert.deepEqual(t.short, ["don't"]); assert.ok(t.linkers.includes('however')); assert.equal(t.min, 150);
  assert.deepEqual(textStats("I'm writing", '1G').short, []);
});
