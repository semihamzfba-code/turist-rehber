/** Ders planı: hangi gün, hangi ders, hangi adımlar. */
import type { Content, Phase, ProgramDay, Question, Section, Session, State, Step, Unit, Word } from './types.ts';
import { dueWords, errorQuestions, logOf, wordAllowance } from './progress.ts';
import { DRILL_UNIT } from './build.ts';
import { ieltsName } from './ielts.ts';
import { shuffle, type Rng } from './util.ts';

export const LESSON_SEC = 25 * 60;
/** Aşamaların bitiş anı (saniye): 3 + 7 + 11 + 4 dk */
export const PHASE_END = [180, 600, 1260, 1500];
export const LESSONS_PER_DAY = 3;

export const dayOf = (c: Content, s: State) => c.program[s.day];
export const programDone = (c: Content, s: State) => s.day >= c.program.length;
export const isExamSlot = (c: Content, s: State) => dayOf(c, s)?.kind === 'sinav' && s.slot === 2;
export const slotTitles = (p: Pick<ProgramDay, 'kind' | 'levelExam' | 'ielts'>) =>
  p.kind === 'normal' ? ['Kelime ve gramer', 'Dinleme, okuma, cümle kurma', 'Pratik'] : ['Kelime ve gramer', 'Tekrar ve hata defteri', p.ielts ? `IELTS: ${ieltsName(p.ielts.secs)}` : p.levelExam ? 'Seviye sonu sınavı' : 'Deneme sınavı'];

export function seenUnits(c: Content, s: State): Unit[] {
  return c.program.filter((p, i) => (i < s.day || (i === s.day && s.slot > 0)) && !s.skipped?.includes(p.unit)).map((p) => c.units[p.unit]);
}
export function findWord(c: Content, en: string): { word: Word; unit: Unit } | undefined {
  for (const unit of Object.values(c.units)) { const word = unit.words.find((w) => w[0] === en); if (word) return { word, unit }; }
}

export type WordKind = 'mean' | 'en' | 'gap' | 'spell';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gapRe = (en: string) => new RegExp(`(^|[^A-Za-z])${esc(en)}(?![A-Za-z])`, 'i');
export const canGap = (w: Word) => gapRe(w[0]).test(w[3]);

export function wordQuestion(c: Content, en: string, kind: WordKind, rng: Rng): Question {
  const { word: [e, tr, , ex, exTr], unit } = findWord(c, en)!;
  const base = { id: `w:${en}:${kind}`, unit: unit.id, word: en, w: `${e} = ${tr}. Örnek: ${ex} (${exTr})` };
  if (kind === 'spell') return { ...base, t: 'spell', q: tr, a: [e], say: e };
  const others = shuffle(unit.words.filter((w) => w[0] !== en && w[1] !== tr), rng).slice(0, 3);
  if (kind === 'mean') return { ...base, t: 'choose', q: `“${e}” ne demek?`, o: [tr, ...others.map((w) => w[1])], a: 0, say: e };
  if (kind === 'en') return { ...base, t: 'choose', q: `“${tr}” İngilizcede nasıl denir?`, o: [e, ...others.map((w) => w[0])], a: 0 };
  return { ...base, t: 'choose', q: `${ex.replace(gapRe(en), '$1___')}\n${exTr}`, o: [e, ...others.map((w) => w[0])], a: 0 };
}
const KINDS: WordKind[] = ['mean', 'en', 'gap', 'spell'];
export const kindsFor = (c: Content, en: string) => KINDS.filter((k) => k !== 'gap' || canGap(findWord(c, en)!.word));

function matchQuestion(c: Content, ens: string[], rng: Rng): Question {
  const pick = shuffle(ens, rng).slice(0, 5);
  return { id: `m:${[...pick].sort().join('|')}`, t: 'match', pairs: pick.map((en) => { const w = findWord(c, en)!.word; return [w[0], w[1]] as [string, string]; }), w: 'Karıştırdığın kelimeleri sesli tekrar et.' };
}

export function sectionOf(q: Question): Section {
  if (q.word || q.t === 'match' || q.t === 'spell') return 'kelime';
  if (q.t === 'listen' || q.t === 'dict') return 'dinleme';
  if (q.t === 'read') return 'okuma';
  if (q.t === 'tr' || q.t === 'order' || q.t === 'fix' || q.t === 'neg') return 'yazma';
  return 'gramer';
}

const qs = (ph: Phase, list: Question[]): Step[] => list.map((q) => ({ ph, k: 'q', q }));
const known = (c: Content, s: State, u: Unit) => u.words.map((w) => w[0]).filter((e) => s.words[e]);

/** Başta sorulan ve alıştırmalara eklenen tekrar kelimesi sayısı; süresi yetmeyenler kendiliğinden atlanıp sonraki derse kalır. */
const REVIEW_DUE = 12, EXTRA_DUE = 30;
/** Dersin ilk 3 dakikası: zayıf konular, süresi gelen kelimeler, önceki dersin soruları. */
function reviewSteps(c: Content, s: State, date: string, rng: Rng): Question[] {
  const weak = s.weak.flatMap(({ unit, s: sec }) => {
    const u = c.units[unit];
    if (!u) return [];
    if (sec === 'kelime') return shuffle(known(c, s, u), rng).slice(0, 2).map((e) => wordQuestion(c, e, 'spell', rng));
    return shuffle([...u.gram, ...u.skill, ...u.mini].filter((q) => sectionOf(q) === sec), rng).slice(0, 2);
  }).slice(0, 6);
  const due = dueWords(s, date).slice(0, REVIEW_DUE).map((e) => wordQuestion(c, e, shuffle(kindsFor(c, e), rng)[0], rng));
  const seen = seenUnits(c, s);
  const last = seen.at(-1);
  const prev = last ? shuffle(last.gram, rng).slice(0, Math.max(2, 8 - weak.length - due.length)) : [];
  return unique([...weak, ...due, ...prev]);
}
function unique(list: Question[]): Question[] {
  const ids = new Set<string>();
  return list.filter((q) => !ids.has(q.id) && ids.add(q.id));
}
/** İki listeyi dönüşümlü birleştirir. */
function mix<T>(a: T[], b: T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}

/** Ayrım çalışması 1. ayrım gününden sonra, A2 bitene kadar her derse ve denemeye karışır. */
export const drillActive = (c: Content, day: number) => {
  const from = c.program.findIndex((p) => p.unit === DRILL_UNIT);
  return from >= 0 && day > from && c.units[c.program[day]?.unit]?.level === 'A2';
};
/** Önce hiç sorulmayanlar, sonra en eskiler; türler dönüşümlü, en çok karıştırılan tür önce. Aynı cümle iki kez gelmez. */
export function drillQuestions(s: State, pool: Question[], n: number, rng: Rng): Question[] {
  const at = new Map(s.drill?.seen.map((id, i) => [id, i]));
  const rate = (k: string) => { const [r, t] = s.drill?.by[k] ?? [0, 0]; return t < 5 ? 0.5 : r / t; };
  const kinds = shuffle(['d', 's', 'r'], rng).sort((a, b) => rate(a) - rate(b));
  const lists = kinds.map((k) => shuffle(pool.filter((q) => q.id.split(':')[1] === k), rng).sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1)));
  const out: Question[] = [], used = new Set<string>(), last = () => out.at(-1)?.t;
  for (let i = 0; out.length < n && i < n * 3; i++) {
    const list = lists[i % 3].filter((q) => !used.has(q.id.split(':')[2]));
    const fresh = list.filter((q) => !at.has(q.id));
    const q = fresh.find((x) => x.t !== last()) ?? list[0];
    if (q) { out.push(q); used.add(q.id.split(':')[2]); }
  }
  return out;
}

function takeWords(s: State, own: string[], date: string) {
  // Önce günün kelimeleri: dersin ve denemenin soruları onlara dayanır.
  const all = [...new Set([...own, ...s.waiting])].filter((e) => !s.words[e]);
  const n = wordAllowance(s, date);
  return { take: all.slice(0, n), defer: all.slice(n) };
}
function wordSteps(c: Content, take: string[], rng: Rng): Step[] {
  const out: Step[] = [];
  for (let i = 0; i < take.length; i += 5) {
    const group = take.slice(i, i + 5);
    out.push(...group.map((en): Step => ({ ph: 1, k: 'word', en })));
    if (group.length >= 3) out.push({ ph: 1, k: 'q', q: matchQuestion(c, group, rng) });
  }
  return out;
}

/** Sıradaki dersi kurar ve duruma yazar. */
export function startLesson(c: Content, s: State, date: string, rng: Rng = Math.random): Session {
  return (s.session = build(c, s, dayOf(c, s), s.slot, 'lesson', date, rng));
}
/** Program genişleyince geçilen bir pekiştirme gününün sıradaki dersi. */
export function startExtra(c: Content, s: State, unit: string, date: string, rng: Rng = Math.random): Session {
  const p = c.program.find((x) => x.unit === unit)!;
  return (s.session = { ...build(c, s, p, s.extra?.[unit] ?? 0, 'extra', date, rng), unit });
}
export const extraLessons = (p: ProgramDay) => (p.kind === 'normal' ? 3 : 2);
function build(c: Content, s: State, p: ProgramDay, slot: number, kind: 'lesson' | 'extra', date: string, rng: Rng): Session {
  const u = c.units[p.unit];
  const review = qs(0, reviewSteps(c, s, date, rng));
  let main: Step[] = [], ex: Step[] = [], mini: Question[] = [];
  const names = u.words.map((w) => w[0]);
  const wq = (ens: string[], n: number, kinds: WordKind[]) =>
    unique(shuffle(ens.flatMap((e) => kindsFor(c, e).filter((k) => kinds.includes(k)).map((k) => wordQuestion(c, e, k, rng))), rng)).slice(0, n);

  // Pekiştirme günü: konunun kendisinden ve önceki konulardan karışık sorular
  const before = seenUnits(c, s).filter((x) => x.id !== u.id && x.level !== 'IELTS');
  const mixed = u.base ? unique([...shuffle([...c.units[u.base].gram, ...c.units[u.base].skill], rng).slice(0, 3), ...shuffle(before.flatMap((x) => [...x.gram, ...x.skill]), rng).slice(0, 5)]) : [];
  const drill = drillActive(c, c.program.indexOf(p)) ? drillQuestions(s, c.drill.practice, 4, rng) : [];

  if (slot === 0) {
    const { take, defer } = takeWords(s, names.slice(0, u.split), date);
    s.waiting = defer;
    main = [...wordSteps(c, take, rng), ...[...u.grammar.blocks, u.grammar.compare].flatMap((g, b): Step[] => (g.mod && g.mod !== (s.ielts?.mod ?? 'A') ? [] : [{ ph: 1, k: 'grammar', unit: u.id, b }]))];
    const pool = take.length ? take : names.slice(0, u.split).filter((e) => s.words[e]);
    ex = [...qs(2, [...drill, ...mix(shuffle(u.gram, rng), wq(pool, 14, ['en', 'gap', 'spell'])), ...mixed]), { ph: 2, k: 'own', unit: u.id, i: 0 }];
    mini = [...u.mini.slice(0, 5), ...wq(pool, 3, ['mean', 'spell'])];
  } else if (slot === 1 && p.kind === 'normal') {
    const { take, defer } = takeWords(s, names.slice(u.split), date);
    s.waiting = defer;
    main = [...wordSteps(c, take, rng), { ph: 1, k: 'summary', unit: u.id }];
    const pool = [...new Set([...take, ...known(c, s, u)])];
    ex = [...qs(2, [...u.skill, ...wq(pool, 8, ['gap', 'spell'])]), { ph: 2, k: 'own', unit: u.id, i: 1 }];
    mini = [...u.mini.slice(5), ...wq(pool, 3, ['mean', 'spell'])];
  } else if (slot === 1) {
    const prev = kind === 'extra' ? u.base && c.units[u.base] : before.at(-1);
    main = [...(prev ? [{ ph: 1, k: 'summary', unit: prev.id } as Step] : []), { ph: 1, k: 'summary', unit: u.id }];
    const pool = [...known(c, s, u), ...(prev ? known(c, s, prev) : [])];
    ex = [
      ...qs(2, unique([...errorQuestions(s).slice(0, 8), ...u.skill, ...wq(pool, 8, ['gap', 'spell']), ...(prev ? shuffle(prev.skill, rng).slice(0, 5) : [])])),
      { ph: 2, k: 'own', unit: u.id, i: 1 }, { ph: 2, k: 'journal', unit: u.id },
    ];
    mini = [...u.mini.slice(5), ...wq(pool, 3, ['mean', 'spell'])];
  } else {
    main = [{ ph: 1, k: 'shadow', unit: u.id }];
    ex = [];
    if (p.role) ex.push({ ph: 2, k: 'role', id: p.role });
    if (p.picture) ex.push({ ph: 2, k: 'picture', id: p.picture });
    ex.push(p.practice ? { ph: 2, k: 'ielts', id: p.practice } : { ph: 2, k: 'speed' }, ...qs(2, errorQuestions(s).slice(0, 8)), { ph: 2, k: 'journal', unit: u.id });
    mini = [...shuffle([...u.gram, ...u.skill], rng).slice(0, 5), ...wq(known(c, s, u), 3, ['mean', 'spell'])];
  }
  // Kalan süre, tekrar günü gelen kelimelere gider. Cümle kurma ve günlük en sonda kalır.
  const asked = new Set(ex.map((st) => (st.k === 'q' ? st.q.word : undefined)));
  const extra = qs(2, dueWords(s, date).slice(REVIEW_DUE, REVIEW_DUE + EXTRA_DUE).filter((e) => !asked.has(e)).map((e) => wordQuestion(c, e, shuffle(kindsFor(c, e), rng)[0], rng)));
  const at = ex.findLastIndex((st) => st.k === 'q') + 1;
  ex.splice(at || Math.max(0, ex.length - 1), 0, ...extra);
  s.weak = [];
  return make(kind, s.day, slot, slotTitles(p)[slot], [...review, ...main, ...ex, ...qs(3, unique(mini))]);
}

/** "Bugün vaktim az": tek derslik karışık tekrar. Program sırasını ilerletmez. */
export function startShort(c: Content, s: State, date: string, rng: Rng = Math.random): Session {
  const seen = seenUnits(c, s);
  const words = Object.keys(s.words);
  const due = dueWords(s, date);
  const wordQs = (ens: string[]) => ens.map((e) => wordQuestion(c, e, shuffle(kindsFor(c, e), rng)[0], rng));
  const last = seen.slice(-2);
  const { take, defer } = takeWords(s, [], date);
  s.waiting = [...take.slice(5), ...defer];
  const mixed = shuffle(seen.flatMap((u) => [...u.gram, ...u.skill]), rng).slice(0, 14);
  const mini = unique([...shuffle(seen.flatMap((u) => u.mini), rng).slice(0, 5), ...wordQs(shuffle(words, rng).slice(0, 3))]);
  return (s.session = make('short', s.day, s.slot, 'Kısa program', [
    ...qs(0, unique(wordQs(due.length ? due.slice(0, 8) : shuffle(words, rng).slice(0, 6)))),
    ...wordSteps(c, take.slice(0, 5), rng),
    ...last.map((u): Step => ({ ph: 1, k: 'summary', unit: u.id })),
    ...qs(2, unique([...errorQuestions(s).slice(0, 8), ...mixed])),
    ...(last.length ? [{ ph: 2, k: 'journal', unit: last.at(-1)!.id } as Step] : []),
    ...qs(3, mini),
  ]));
}

const make = (kind: Session['kind'], day: number, slot: number, title: string, steps: Step[]): Session =>
  ({ kind, day, slot, title, steps, i: 0, elapsed: 0, limit: LESSON_SEC, asked: 0, right: 0, miniAsked: 0, miniRight: 0, newWords: 0 });

/** Bir adım bitince sonrakine geçer. Süresi dolan aşamanın kalan soruları atlanır, etkinlikler atlanmaz. */
export function advance(ses: Session): void {
  const cur = ses.steps[ses.i];
  let i = ses.i + 1;
  if (cur?.ph !== 3) {
    while (i < ses.steps.length) {
      const st = ses.steps[i];
      if (st.k === 'q' && (st.ph === 0 || st.ph === 2) && ses.elapsed >= PHASE_END[st.ph]) i++;
      else break;
    }
  }
  ses.i = i;
}
/** Alıştırmaları kısa kesip mini teste geçer (cümle kurma ve günlük gibi adımlar korunur). */
export function skipToMini(ses: Session): void {
  const rest = ses.steps.slice(ses.i + 1).filter((st) => !(st.ph === 2 && st.k === 'q'));
  ses.steps = [...ses.steps.slice(0, ses.i + 1), ...rest];
  ses.i++;
}
/** Cevabı ders içi sayaçlara işler; gerekiyorsa tekrar sorusu ekler. */
export function answerInSession(ses: Session, ok: boolean): void {
  const st = ses.steps[ses.i];
  if (st.k !== 'q') return;
  ses.answered = ses.i;
  if (!st.rep) { ses.asked++; if (ok) ses.right++; }
  if (st.ph === 3 && !st.rep) { ses.miniAsked++; if (ok) ses.miniRight++; }
  if (!ok && st.ph === 2 && !st.rep) {
    // Yanlış soru aynı alıştırma bölümünün sonunda bir kez daha gelir.
    let end = ses.i + 1;
    while (end < ses.steps.length && ses.steps[end].ph === 2 && ses.steps[end].k === 'q') end++;
    ses.steps.splice(end, 0, { ...st, rep: true });
  }
  if (!ok && st.ph === 3 && st.rep) ses.steps.push({ ...st });
  // Mini testin sonunda başarı %80 altındaysa yanlışlar doğru bilinene kadar tekrar edilir.
  const lastMini = st.ph === 3 && ses.i === ses.steps.length - 1 && !st.rep;
  if (!ok && st.ph === 3 && !st.rep) ses.miss = [...(ses.miss ?? []), { ...st, rep: true }];
  if (lastMini && ses.miniRight / ses.miniAsked < 0.8) ses.steps.push(...(ses.miss ?? []));
}

/** Dersi tamamlar: günlük kayıt + programda bir ders ilerleme. */
export function finishLesson(c: Content, s: State, date: string): void {
  const { kind, unit, slot = 0 } = s.session ?? {};
  logOf(s, date).lessons++;
  delete s.session;
  if (kind === 'lesson') nextSlot(c, s);
  if (kind === 'extra' && unit) {
    const n = slot + 1, p = c.program.find((x) => x.unit === unit);
    if (p && n < extraLessons(p)) (s.extra ??= {})[unit] = n;
    else { delete s.extra?.[unit]; s.skipped = s.skipped?.filter((x) => x !== unit); if (!s.skipped?.length) { delete s.skipped; delete s.extra; } }
  }
}
export function nextSlot(c: Content, s: State): void {
  if (programDone(c, s)) return;
  s.slot++;
  if (s.slot >= LESSONS_PER_DAY) { s.slot = 0; s.day++; }
}
