/** Durum üzerinde saf işlemler: aralıklı tekrar, hata defteri, günlük kayıt. */
import type { DayLog, Question, State } from './types.ts';
import { addDays, weekStart } from './util.ts';

export const INTERVALS = [1, 3, 7, 14, 30];
export const DAILY_WORDS = 20;

/** Program sırası değişince artırılır; eski sıra content/eski/ içine konur (bkz. migrate.ts). */
export const PROGRAM_VERSION = 2;

export const emptyState = (): State => ({
  v: 1, prog: PROGRAM_VERSION, day: 0, slot: 0, words: {}, waiting: [], errors: {}, log: {}, journal: [], exams: [], used: [], weak: [], topics: {},
  speed: 0, settings: { rate: 1, big: false, started: false },
});

export function logOf(s: State, date: string): DayLog {
  return (s.log[date] ??= { sec: 0, lessons: 0, words: 0, exams: [] });
}

export const dueWords = (s: State, date: string) =>
  Object.entries(s.words).filter(([, w]) => w.due <= date).sort((a, b) => b[1].wrong - a[1].wrong || (a[1].due < b[1].due ? -1 : 1)).map(([k]) => k);

/** Tekrar birikince günlük yeni kelime hakkı azalır. */
export function wordAllowance(s: State, date: string): number {
  const due = dueWords(s, date).length;
  const cap = due > 100 ? 5 : due > 70 ? 10 : DAILY_WORDS;
  return Math.max(0, cap - (s.log[date]?.words ?? 0));
}

export function addWord(s: State, en: string, date: string): void {
  s.waiting = s.waiting.filter((w) => w !== en);
  if (s.words[en]) return;
  s.words[en] = { stage: 0, due: addDays(date, INTERVALS[0]), added: date, right: 0, wrong: 0 };
  logOf(s, date).words++;
}

function reviewWord(s: State, en: string, ok: boolean, date: string): void {
  const w = s.words[en];
  if (!w) return;
  if (!ok) { w.wrong++; w.stage = 0; w.due = addDays(date, INTERVALS[0]); return; }
  w.right++;
  if (w.due <= date) { w.stage = Math.min(w.stage + 1, INTERVALS.length - 1); w.due = addDays(date, INTERVALS[w.stage]); }
}

/** Her cevap buradan geçer: kelime tekrarı, konu başarısı ve hata defteri birlikte güncellenir. */
export function recordAnswer(s: State, q: Question, ok: boolean, date: string): void {
  if (q.word) reviewWord(s, q.word, ok, date);
  if (q.unit) { const t = (s.topics[q.unit] ??= [0, 0]); t[1]++; if (ok) t[0]++; }
  if (q.id.startsWith('ayrim:')) {
    const d = (s.drill ??= { seen: [], by: {} }), t = (d.by[q.id.split(':')[1]] ??= [0, 0]);
    t[1]++; if (ok) t[0]++;
    d.seen = [...d.seen.filter((x) => x !== q.id), q.id];
  }
  const e = s.errors[q.id];
  if (!ok) {
    if (e) { e.wrong++; e.dates = []; } else s.errors[q.id] = { q, dates: [], added: date, wrong: 1 };
  } else if (e && e.added !== date && !e.dates.includes(date)) {
    e.dates.push(date);
    if (e.dates.length >= 3) delete s.errors[q.id];
  }
}

/** Öğrencinin kendi yazdığı hatalı cümleleri deftere ekler; aynı gün yeniden kontrol etmek sayıyı artırmaz. */
export function addWritingErrors(s: State, qs: Question[], date: string): number {
  let added = 0;
  for (const q of qs) {
    const e = s.errors[q.id];
    if (!e) { s.errors[q.id] = { q, dates: [], added: date, wrong: 1 }; added++; } else if (e.added !== date) { e.q = q; e.wrong++; e.dates = []; e.added = date; added++; }
  }
  return added;
}

export const errorQuestions = (s: State) => Object.values(s.errors).sort((a, b) => b.wrong - a.wrong || a.dates.length - b.dates.length).map((e) => e.q);
/** Tanıtılan ve en az bir kez doğru bilinen kelimeler. */
export const learnedCount = (s: State) => Object.values(s.words).filter((w) => w.right > 0).length;

export function streak(s: State, date: string): number {
  const worked = (d: string) => (s.log[d]?.lessons ?? 0) > 0;
  let d = worked(date) ? date : addDays(date, -1), n = 0;
  while (worked(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function week(s: State, date: string) {
  const start = weekStart(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const sum = { start, sec: 0, lessons: 0, words: 0, exams: [] as number[], bands: [] as string[], days: [] as { date: string; min: number }[] };
  for (const d of days) {
    const l = s.log[d];
    sum.days.push({ date: d, min: Math.round((l?.sec ?? 0) / 60) });
    if (l) { sum.sec += l.sec; sum.lessons += l.lessons; sum.words += l.words; sum.exams.push(...l.exams); sum.bands.push(...(l.bands ?? [])); }
  }
  return sum;
}

export function parseBackup(text: string): State {
  const d = JSON.parse(text);
  const st = d?.app === 'ingilizcem' ? d.state : null;
  if (!st || st.v !== 1 || typeof st.day !== 'number' || typeof st.words !== 'object' || typeof st.errors !== 'object' || typeof st.log !== 'object' || !Array.isArray(st.journal) || !Array.isArray(st.exams)) throw new Error('Bu dosya bir İngilizcem yedeği değil.');
  const base = emptyState();
  return { ...base, ...st, prog: st.prog ?? 1, settings: { ...base.settings, ...st.settings } };
}
