/** Program değişince kaydı yeni programa taşır. Konum gün numarasıyla değil konuyla bulunur: kaldığın konu, kaldığın ders. */
import type { Content, State } from './types.ts';
import { PROGRAM_VERSION } from './progress.ts';

export const progOf = (s: State) => s.prog ?? 1;
/** Kaydın bağlı olduğu programı etkin yapar (eski düzende kalmayı seçen kullanıcı için eski program). */
export function useProgram(c: Content, s: State): void { c.program = c.programs[Math.min(progOf(s), c.programs.length) - 1]; }
/** `hold`: kullanıcı eski düzene dönmeyi seçti; kendisi istemeden taşınmaz. */
export const needsMove = (s: State) => progOf(s) < PROGRAM_VERSION && !s.hold;

export function moveState(c: Content, old: State): State {
  const s: State = structuredClone(old);
  const from = c.programs[progOf(old) - 1], to = c.programs[PROGRAM_VERSION - 1];
  const index = new Map(to.map((p, i) => [p.unit, i]));
  const move = (day: number) => (day >= from.length ? to.length : index.get(from[Math.max(0, day)].unit)!);
  const known = new Set(from.map((p) => p.unit));
  s.prog = PROGRAM_VERSION;
  delete s.hold;
  s.day = move(old.day);
  if (old.day >= from.length) s.slot = 0;
  if (s.session) s.session.day = move(s.session.day);
  if (s.exam) s.exam.day = move(s.exam.day);
  for (const e of s.exams) e.day = move(e.day);
  if (s.ielts?.run) s.ielts.run.day = move(s.ielts.run.day);
  for (const r of s.ielts?.results ?? []) r.day = move(r.day);
  // Araya giren, kullanıcının geçtiği yeni günler: görülmüş sayılmaz, Pratik'ten yapılabilir.
  const skipped = to.slice(0, s.day).map((p) => p.unit).filter((u) => !known.has(u) || old.skipped?.includes(u));
  if (skipped.length) s.skipped = skipped; else delete s.skipped;
  s.notice = { from: old.day, to: s.day, skipped: skipped.length };
  return s;
}

/** Programı daha erken bir güne alır. Kelimeler, seri, günlük ve puanlar kalır. */
export function rewindTo(c: Content, s: State, day: number): void {
  s.day = day; s.slot = 0;
  if (s.session?.kind === 'lesson') delete s.session;
  if (s.exam && !s.exam.extra) delete s.exam;
  if (s.ielts?.run && !s.ielts.run.extra) delete s.ielts.run;
  s.skipped = s.skipped?.filter((u) => c.program.findIndex((p) => p.unit === u) < day);
  if (!s.skipped?.length) delete s.skipped;
}
