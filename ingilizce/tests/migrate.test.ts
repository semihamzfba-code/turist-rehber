/** İlerlemenin yeni programa taşınması. tests/data/eski-kayit/ içindeki kayıtlar 50 günlük sürümün kendi koduyla üretildi. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// @ts-ignore düz JS modülü
import { loadContent } from '../scripts/load-content.mjs';
import type { State } from '../src/lib/types.ts';
import { emptyState, parseBackup, PROGRAM_VERSION } from '../src/lib/progress.ts';
import { moveState, rewindTo, useProgram } from '../src/lib/migrate.ts';
import { addBackup, BACKUPS, fromBackup, KEY, listBackups, openState, readState } from '../src/lib/backup.ts';
import { advance, answerInSession, dayOf, finishLesson, programDone, seenUnits, startExtra, startLesson } from '../src/lib/plan.ts';
import { finishExam } from '../src/lib/exam.ts';

const c = loadContent() as import('../src/lib/types.ts').Content;
const old = c.programs[0], now = c.programs.at(-1)!;
const raw = (k: string) => readFileSync(new URL(`data/eski-kayit/${k}.json`, import.meta.url), 'utf8');
const NAMES = ['yeni', 'yarim-ders', 'uc-gun', 'yarim-deneme', 'gun-16-yarim', 'gun-18-deneme'];
/** Tarayıcı deposunun yerine geçer; `limit` dolunca hata verir. */
function disk(init: Record<string, string> = {}, limit = Infinity) {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { let n = v.length; for (const [a, b] of m) if (a !== k) n += b.length; if (n > limit) throw new Error('QuotaExceeded'); m.set(k, v); } };
}
const AT = '2026-12-23T10:00:00.000Z';
const KEEP: (keyof State)[] = ['words', 'waiting', 'errors', 'log', 'journal', 'used', 'topics', 'speed', 'settings', 'weak'];

for (const k of NAMES) test(`eski kayıt taşınır: ${k}`, () => {
  const d = disk({ [KEY]: raw(k) }), before = readState(raw(k));
  const { state: s, pending } = openState(d, c, AT);
  assert.equal(pending, false);
  for (const f of KEEP) assert.deepEqual(s[f], before[f], f);
  assert.equal(s.prog, PROGRAM_VERSION);
  // Kaldığı konu ve ders aynı.
  assert.equal(now[s.day].unit, old[before.day].unit);
  assert.equal(s.slot, before.slot);
  assert.equal(s.exams.length, before.exams.length);
  s.exams.forEach((e, i) => { assert.equal(now[e.day].unit, old[before.exams[i].day].unit); assert.equal(e.score, before.exams[i].score); });
  if (before.session) { assert.deepEqual({ ...s.session, day: 0 }, { ...before.session, day: 0 }); assert.equal(s.session!.day, s.day); }
  if (before.exam) { assert.deepEqual({ ...s.exam, day: 0 }, { ...before.exam, day: 0 }); assert.equal(s.exam!.day, s.day); }
  // Yedek, taşımadan önceki kaydın harfi harfine kopyası.
  const [b] = listBackups(d);
  assert.equal(b.text, raw(k)); assert.equal(b.why, 'guncelleme'); assert.equal(b.day, before.day);
  // İkinci açılışta yeniden taşınmaz.
  const again = openState(d, c, AT);
  assert.deepEqual(again.state, s); assert.equal(listBackups(d).length, 1);
});

test('taşınan kayıt kaldığı yerden sürer', () => {
  for (const k of ['yarim-ders', 'gun-16-yarim']) {
    const s = moveState(c, readState(raw(k))), at = s.session!.i, { day, slot } = s;
    while (s.session!.i < s.session!.steps.length) { if (s.session!.steps[s.session!.i].k === 'q') answerInSession(s.session!, true); advance(s.session!); }
    assert.ok(at > 0);
    finishLesson(c, s, '2026-12-23');
    assert.deepEqual([s.day, s.slot], [day, slot + 1], k);
    startLesson(c, s, '2026-12-23'); assert.ok(s.session!.steps.length > 5);
  }
  const e = moveState(c, readState(raw('yarim-deneme'))), day = e.day;
  assert.equal(e.exam!.answers.length, 7);
  finishExam(c, e, '2026-12-23'); assert.deepEqual([e.day, e.slot], [day + 1, 0]);
});

test('her eski gün ve ders aynı konuya düşer; geçilen yeni günler görülmüş sayılmaz', () => {
  for (let day = 0; day <= old.length; day++) for (let slot = 0; slot < (day < old.length ? 3 : 1); slot++) {
    const o = { ...emptyState(), prog: 1, day, slot }, s = moveState(c, o);
    if (day === old.length) { assert.ok(programDone(c, s)); continue; }
    assert.equal(dayOf(c, s).unit, old[day].unit); assert.equal(s.slot, slot);
    const seenOld = old.filter((_, i) => i < day || (i === day && slot > 0)).map((p) => p.unit);
    assert.deepEqual(seenUnits(c, s).map((u) => u.id), seenOld, `gün ${day + 1}`);
    assert.equal(s.skipped?.length ?? 0, now.slice(0, s.day).length - day);
  }
});

test('IELTS denemesi ve sonuçları da taşınır', () => {
  const o = { ...emptyState(), prog: 1, day: 43, slot: 2, ielts: { mod: 'A', run: { day: 43 }, results: [{ day: 41 }] } } as unknown as State;
  const s = moveState(c, o);
  assert.equal(now[s.ielts!.run!.day].unit, 'ie-04'); assert.equal(now[s.ielts!.results[0].day].unit, 'ie-02');
});

test('yedeğe dönünce eski hâl birebir gelir, eski programla sürer ve kendiliğinden taşınmaz', () => {
  const d = disk({ [KEY]: raw('gun-16-yarim') });
  const { state: s } = openState(d, c, AT);
  s.words.hello = { ...s.words.hello, right: 99 }; // taşındıktan sonra çalışıldı
  assert.ok(addBackup(d, JSON.stringify(s), 'donus', '2026-12-24T10:00:00.000Z'));
  const b = listBackups(d).find((x) => x.why === 'guncelleme')!;
  const back = fromBackup(b, PROGRAM_VERSION);
  const { hold, ...rest } = back;
  assert.equal(hold, true);
  assert.deepEqual(rest, readState(raw('gun-16-yarim')));
  d.setItem(KEY, JSON.stringify(back));
  const o = openState(d, c, AT).state;
  assert.equal(o.prog, 1); assert.equal(o.day, 15);
  try { useProgram(c, o); assert.equal(c.program.length, old.length); assert.equal(dayOf(c, o).unit, 'a2-02'); startLesson(c, { ...o, session: undefined }, '2026-12-24'); } finally { useProgram(c, s); }
  // Dönmeden önceki hâl de duruyor; sonra yeniden taşınabilir.
  assert.equal(readState(listBackups(d)[0].text).words.hello.right, 99);
  assert.equal(moveState(c, o).day, s.day);
});

test('yedek için yer yoksa kayda dokunulmaz', () => {
  const text = raw('uc-gun');
  const { state: s, pending } = openState(disk({ [KEY]: text }, text.length + 500), c, AT);
  assert.ok(pending); assert.equal(s.prog, 1); assert.equal(s.day, 3);
  const d = disk({ [KEY]: text }, text.length + 500); openState(d, c, AT);
  assert.equal(d.getItem(KEY), text); assert.equal(d.getItem(BACKUPS), null);
});

test('otomatik yedekler birikmez, güncellemeden önceki kayıt düşmez', () => {
  const d = disk({ [KEY]: raw('uc-gun') });
  const s = openState(d, c, AT).state;
  for (let i = 0; i < 8; i++) addBackup(d, JSON.stringify({ ...s, speed: i }), 'erken', `2026-12-2${i}T10:00:00.000Z`);
  const l = listBackups(d);
  assert.equal(l.length, 4); assert.equal(readState(l[0].text).speed, 7);
  assert.equal(l.find((b) => b.why === 'guncelleme')!.text, raw('uc-gun'));
});

test('bozuk kayıt kenara alınır; ilk açılışta yedek oluşmaz', () => {
  const d = disk({ [KEY]: '{bozuk' });
  assert.equal(openState(d, c, AT).state.day, 0); assert.equal(d.getItem(KEY + '.bozuk'), '{bozuk');
  const e = disk(); openState(e, c, AT); assert.equal(e.m.size, 0);
});

test('eski yedek dosyası da taşınır', () => {
  const s = parseBackup(JSON.stringify({ app: 'ingilizcem', date: AT, state: JSON.parse(raw('gun-18-deneme')) }));
  assert.equal(s.prog, 1); assert.equal(now[moveState(c, s).day].unit, 'a2-04');
});

test('geçilen pekiştirme günü Pratik’ten yapılır, program sırası değişmez', () => {
  const s = moveState(c, readState(raw('gun-18-deneme'))), at = [s.day, s.slot];
  const unit = s.skipped![0], n = s.skipped!.length;
  assert.equal(unit, 'a2-01-p1'); // deneme günü: iki dersi var, denemesi yok
  for (let k = 0; k < 2; k++) { startExtra(c, s, unit, '2026-12-23'); assert.equal(s.session!.unit, unit); assert.equal(s.session!.slot, k); finishLesson(c, s, '2026-12-23'); }
  assert.equal(s.skipped!.length, n - 1); assert.ok(seenUnits(c, s).some((u) => u.id === unit)); assert.deepEqual([s.day, s.slot], at);
});

test('program erken güne alınınca kelimeler ve puanlar kalır', () => {
  const s = moveState(c, readState(raw('gun-18-deneme'))), { words, exams } = structuredClone(s);
  rewindTo(c, s, 15);
  assert.equal(dayOf(c, s).unit, 'a2-01-p1'); assert.equal(s.skipped, undefined); assert.deepEqual(s.words, words); assert.deepEqual(s.exams, exams);
});
