/** Deneme sınavı: soru seçimi, puanlama, zayıf konu çıkarma. */
import type { Content, ExamResult, ExamSession, ProgramDay, Question, Section, State, Unit } from './types.ts';
import { DRILL_UNIT } from './build.ts';
import { errorQuestions, logOf, recordAnswer } from './progress.ts';
import { drillActive, drillQuestions, kindsFor, nextSlot, sectionOf, seenUnits, wordQuestion } from './plan.ts';
import { shuffle, type Rng } from './util.ts';

export const SECTIONS: Section[] = ['kelime', 'gramer', 'dinleme', 'okuma', 'yazma'];
export const SECTION_NAMES: Record<Section, string> = { kelime: 'Kelime', gramer: 'Gramer', dinleme: 'Dinleme', okuma: 'Okuma', yazma: 'Cümle yazma' };
export const PASS = 70;
/** A1–A2: 20 soru / 20 dk; B1–B2: 30 soru / 35 dk */
export const examSize = (level: string) => (level.startsWith('A') ? { count: 20, sec: 20 * 60 } : { count: 30, sec: 35 * 60 });

/** Seviye sonu sınavı: o seviyenin bütün konularından. A: 30 soru / 30 dk, B: 40 soru / 45 dk */
export const levelExamSize = (level: string) => (level.startsWith('A') ? { count: 30, sec: 30 * 60 } : { count: 40, sec: 45 * 60 });
export const daySize = (c: Content, p: ProgramDay) => (p.levelExam ? levelExamSize : examSize)(c.units[p.unit].level);
/** Sınavı biten seviyeler; bu sınavlar Pratik menüsünden yeniden çözülebilir. */
export const doneLevels = (c: Content, s: State) => c.program.filter((p, i) => p.levelExam && i < s.day).map((p) => c.units[p.unit].level);

/** Sıradaki program denemesi: normal deneme ya da seviye sonu sınavı. */
export function makeDayExam(c: Content, s: State, rng: Rng = Math.random): ExamSession {
  const p = c.program[s.day];
  return p.levelExam ? makeLevelExam(c, s, c.units[p.unit].level, false, rng) : makeExam(c, s, false, rng);
}

const wordPool = (c: Content, s: State, u: Unit, rng: Rng) =>
  u.words.map((w) => w[0]).filter((e) => s.words[e]).flatMap((e) => kindsFor(c, e).map((k) => wordQuestion(c, e, k, rng)));

/** Her A2 denemesinde bu kadar didn't / wasn't / weren't sorusu bulunur. */
export const DRILL_IN_EXAM = 2;
const examDrill = (c: Content) => c.drill.exam.filter((x) => x.t === 'choose' || x.t === 'error');

export function makeLevelExam(c: Content, s: State, level: string, extra: boolean, rng: Rng = Math.random): ExamSession {
  const units = c.program.map((p) => c.units[p.unit]).filter((u) => u.level === level && !s.skipped?.includes(u.id));
  const topic = (u: Unit) => u.base ?? u.id; // pekiştirme günleri kendi konusuyla sayılır
  const { count, sec } = levelExamSize(level);
  const per = count / SECTIONS.length;
  const usedAt = new Map(s.used.map((id, i) => [id, i]));
  const load = new Map(units.map((u) => [topic(u), 0]));
  const ids = new Set<string>(), words = new Set<string>();
  const items: ExamSession['items'] = [];
  if (level === 'A2' && c.units[DRILL_UNIT]) for (const q of drillQuestions(s, examDrill(c), DRILL_IN_EXAM, rng)) { ids.add(q.id); items.push({ s: 'gramer', q }); load.set(DRILL_UNIT, (load.get(DRILL_UNIT) ?? 0) + 1); }
  for (const sct of SECTIONS) for (let n = items.filter((x) => x.s === sct).length; n < per; n++) {
    // En az soru alan konudan başla: sınav seviyenin tamamına yayılır.
    const order = shuffle(units, rng).sort((a, b) => load.get(topic(a))! - load.get(topic(b))!);
    const lists = order.map((u) => ({ u, qs: shuffle(sct === 'kelime' ? wordPool(c, s, u, rng) : u.exam[sct], rng).filter((q) => !ids.has(q.id) && !(q.word && words.has(q.word))) }));
    const age = (q: Question) => usedAt.get(q.id) ?? -1;
    const hit = lists.find((l) => l.qs.some((q) => age(q) < 0));
    const from = hit ?? lists.find((l) => l.qs.length);
    if (!from) break;
    const q = [...from.qs].sort((a, b) => age(a) - age(b))[0];
    ids.add(q.id); if (q.word) words.add(q.word);
    load.set(topic(from.u), load.get(topic(from.u))! + 1);
    items.push({ s: sct, q });
  }
  s.used = [...s.used.filter((id) => !ids.has(id)), ...ids];
  return (s.exam = { day: s.day, extra, level, items, answers: [], remain: sec, no: s.exams.length + 1 });
}

export function makeExam(c: Content, s: State, extra: boolean, rng: Rng = Math.random): ExamSession {
  const seen = seenUnits(c, s).filter((u) => u.level !== 'IELTS');
  const recent = seen.slice(-2), old = seen.slice(0, -2);
  const { count, sec } = examSize(recent.at(-1)!.level);
  const per = count / SECTIONS.length;
  const usedAt = new Map(s.used.map((id, i) => [id, i]));
  const ids = new Set<string>(), words = new Set<string>();
  const items: ExamSession['items'] = [];
  const free = (sct: Section) => per - items.filter((x) => x.s === sct).length;
  const add = (sct: Section, q: Question) => { ids.add(q.id); if (q.word) words.add(q.word); items.push({ s: sct, q }); };

  if (recent.at(-1)!.level === 'A2' && drillActive(c, s.day)) for (const q of drillQuestions(s, examDrill(c), DRILL_IN_EXAM, rng)) add('gramer', q);

  const errMax = Math.round(count * 0.15), errSec = new Set<Section>();
  for (const q of errorQuestions(s)) {
    if (errSec.size >= errMax) break;
    const sct = sectionOf(q);
    if (q.t === 'match' || ids.has(q.id) || (q.word && words.has(q.word)) || errSec.has(sct) || !free(sct)) continue;
    errSec.add(sct); add(sct, q);
  }

  const pool = (units: Unit[], sct: Section): Question[] =>
    sct === 'kelime'
      ? units.flatMap((u) => wordPool(c, s, u, rng))
      : units.flatMap((u) => u.exam[sct]);
  const pick = (units: Unit[], sct: Section, freshOnly: boolean): boolean => {
    const list = shuffle(pool(units, sct), rng).filter((q) => !ids.has(q.id) && !s.errors[q.id] && !(q.word && words.has(q.word)));
    const fresh = list.filter((q) => !usedAt.has(q.id));
    const q = fresh[0] ?? (freshOnly ? undefined : list.sort((a, b) => usedAt.get(a.id)! - usedAt.get(b.id)!)[0]);
    if (q) add(sct, q);
    return !!q;
  };

  let oldLeft = old.length ? Math.round(count * 0.25) : 0;
  for (let round = 0; oldLeft > 0 && round < per; round++)
    for (const sct of SECTIONS) if (oldLeft > 0 && free(sct) > 0 && pick(old, sct, true)) oldLeft--;
  for (const sct of SECTIONS) {
    // Son iki konuyu dengeli dağıt
    for (let n = 0; free(sct) > 0 && n < 50; n++) {
      const u = recent[(n + SECTIONS.indexOf(sct)) % recent.length];
      if (pick([u], sct, true) || pick(recent, sct, true) || pick(old, sct, true) || pick(seen, sct, false)) continue;
      break;
    }
  }
  items.sort((a, b) => SECTIONS.indexOf(a.s) - SECTIONS.indexOf(b.s) || (a.s === 'okuma' ? textOf(a.q).localeCompare(textOf(b.q)) : 0));
  s.used = [...s.used.filter((id) => !ids.has(id)), ...ids];
  return (s.exam = { day: s.day, extra, items, answers: [], remain: sec, no: s.exams.length + 1 });
}
const textOf = (q: Question) => (q.t === 'read' ? q.text : '');

export function finishExam(c: Content, s: State, date: string): ExamResult {
  const e = s.exam!;
  const sections: ExamResult['sections'] = {};
  const wrong: ExamResult['wrong'] = [];
  e.items.forEach(({ s: sct, q }, i) => {
    const a = e.answers[i] ?? { ok: false, given: '' };
    const t = (sections[sct] ??= [0, 0]);
    t[1]++; if (a.ok) t[0]++; else wrong.push({ s: sct, q, given: a.given });
    recordAnswer(s, q, a.ok, date);
  });
  const total = e.items.length, right = total - wrong.length;
  const score = Math.round((right / total) * 100);
  const res: ExamResult = { no: e.no, date, day: e.day, extra: e.extra, ...(e.level && { level: e.level }), score, right, total, sections, wrong };
  s.exams.push(res);
  const log = logOf(s, date);
  log.exams.push(score); log.lessons++;
  if (score < PASS) {
    const keys = new Set<string>();
    s.weak = wrong.filter((w) => w.q.unit && (sections[w.s]![0] / sections[w.s]![1]) * 100 < PASS)
      .map((w) => ({ unit: w.q.unit!, s: w.s })).filter((w) => { const k = w.unit + w.s; return !keys.has(k) && keys.add(k); });
  }
  delete s.exam;
  if (!e.extra) nextSlot(c, s);
  return res;
}
