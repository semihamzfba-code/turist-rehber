/** IELTS denemeleri: bölüm seçimi, cevap denetimi, tahmini puan ve yazı ölçümleri (arayüzden bağımsız). */
import type { Content, IeltsGroup, IeltsMod, IeltsPart, IeltsQ, IeltsResult, IeltsRun, IeltsSec, IeltsState, IeltsTask, Question, State } from './types.ts';
import { check } from './check.ts';
import { logOf, recordAnswer } from './progress.ts';

export const SEC_NAMES: Record<IeltsSec, string> = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' };
export const MOD_NAMES: Record<IeltsMod, string> = { A: 'Academic', G: 'General Training' };
/** Dinlemede 30 dk + 2 dk kontrol, diğerleri gerçek sınavdaki süre. */
export const SEC_TIME: Record<IeltsSec, number> = { L: 32 * 60, R: 3600, W: 3600, S: 14 * 60 };
export const SEC_INFO: Record<IeltsSec, string> = { L: '40 soru', R: '40 soru', W: '2 görev', S: '3 bölüm' };
export const ieltsName = (secs: IeltsSec[]) => (secs.length > 1 ? 'Tam deneme' : `${SEC_NAMES[secs[0]]} denemesi`);
export const TFNG = ['TRUE', 'FALSE', 'NOT GIVEN'], YNNG = ['YES', 'NO', 'NOT GIVEN'];
export const letter = (i: number) => String.fromCharCode(65 + i);
export const ieltsOf = (s: State): IeltsState => (s.ielts ??= { results: [], draft: {} });

/** Bir bölümün kısımları. General Training okumanın 3. kısmı, Academic setinin ilk uzun metnidir. */
export function partsOf(c: Content, set: string, sec: 'L' | 'R', mod: IeltsMod): IeltsPart[] {
  const all = c.ielts.parts.filter((p) => p.set === set).sort((a, b) => a.n - b.n);
  if (sec === 'L') return all.filter((p) => p.sec === 'L');
  const read = all.filter((p) => p.sec === 'R');
  return mod === 'A' ? read : [...all.filter((p) => p.sec === 'G'), read[0]];
}
export const tasksOf = (c: Content, set: string, mod: IeltsMod): IeltsTask[] =>
  [c.ielts.writing.find((t) => t.set === set && t.kind === `1${mod}`)!, c.ielts.writing.find((t) => t.set === set && t.kind === '2')!];
export const talkOf = (c: Content, set: string) => c.ielts.speaking.find((t) => t.set === set)!;
export const questionsOf = (p: IeltsPart) => p.groups.flatMap((g) => g.qs.map((q) => ({ g, q })));
/** Konuşma soruları sırayla: [cevap anahtarı, soru, örnek cevap] */
export function talkSteps(t: ReturnType<typeof talkOf>): { id: string; part: 1 | 2 | 3; q: string; sample: string; cue?: boolean; topic?: string }[] {
  const all = [
    ...t.part1.flatMap((b) => b.qs.map(([q, sample]) => ({ part: 1 as const, q, sample, topic: b.topic }))),
    { part: 2 as const, q: t.cue.topic, sample: t.cue.sample, cue: true }, { part: 2 as const, q: t.cue.follow[0], sample: t.cue.follow[1] },
    ...t.part3.map(([q, sample]) => ({ part: 3 as const, q, sample })),
  ];
  return all.map((x, i) => ({ ...x, id: `${t.id}:${i}` }));
}

export const optionsOf = (g: IeltsGroup, q: IeltsQ): string[] => (g.type === 'tfng' ? TFNG : g.type === 'ynng' ? YNNG : q.o ?? g.opts ?? []);
/** Cevap boşlukta yazı, diğer türlerde seçeneğin sırasıdır. */
export function isRight(q: IeltsQ, given: string | undefined): boolean {
  if (!given?.trim()) return false;
  if (typeof q.a === 'number') return given === String(q.a);
  const g = given.trim().replace(/^£\s*/, '').replace(/\s*(a\.?m\.?|p\.?m\.?)$/i, (m) => (/p/i.test(m) ? ' pm' : ' am'));
  return check(g, q.a).ok || (/\d/.test(g) && q.a.some((a) => a.replace(/[.:\s]/g, '') === g.toLowerCase().replace(/[.:\s]/g, '')));
}
export function shown(g: IeltsGroup, q: IeltsQ, given: string | undefined): string {
  if (!given?.trim()) return '';
  if (g.type === 'gap') return given;
  const o = optionsOf(g, q)[+given] ?? '';
  return ['tfng', 'ynng', 'paramatch'].includes(g.type) ? o : `${letter(+given)} · ${o}`;
}
export const answerOf = (g: IeltsGroup, q: IeltsQ) => (typeof q.a === 'number' ? shown(g, q, String(q.a)) : q.a[0]);
/** Cevabın dayandığı cümle; başlık sorusunda paragrafın tamamı */
export const evidence = (p: IeltsPart, q: IeltsQ) => (q.ev[0] === '@' ? p.text!.find((t) => t[0] === q.ev.slice(1))![1] : q.ev);

// Doğru sayısı → puan. Resmî ortalama tablolara yakın, yaklaşık değerlerdir; gerçek sınavda her kâğıtta biraz değişir.
const TABLE: Record<'L' | 'A' | 'G', [number, number][]> = {
  L: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1]],
  A: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1]],
  G: [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5], [3, 2], [1, 1]],
};
export const bandFor = (sec: 'L' | 'R', mod: IeltsMod, right: number) => TABLE[sec === 'L' ? 'L' : mod].find(([n]) => right >= n)?.[1] ?? 0;
/** Yarım puana yuvarlar: ,25 ve ,75 yukarı gider. */
export const half = (x: number) => Math.floor(x * 2 + 0.5) / 2;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Bölüm puanı; yazma ve konuşmada önce dışarıdan verilen puan, yoksa kendi değerlendirmen. Değerlendirilmediyse undefined. */
export function band(r: IeltsResult, sec: IeltsSec): number | undefined {
  if (!r.secs.includes(sec)) return undefined;
  if (sec === 'L' || sec === 'R') return bandFor(sec, r.mod, r.right[sec] ?? 0);
  if (r.given[sec] !== undefined) return r.given[sec];
  const full = (k: string) => (r.rate[k]?.filter((x) => x > 0).length === 4 ? mean(r.rate[k]) : undefined);
  if (sec === 'S') { const x = full('S'); return x === undefined ? undefined : half(x); }
  const a = full('W1'), b = full('W2'); // Görev 2 iki kat değerli
  return a === undefined || b === undefined ? undefined : half((a + 2 * b) / 3);
}
/** Tam denemede genel puan; dört bölümün de puanı varsa. */
export function overall(r: IeltsResult): number | undefined {
  const all = (['L', 'R', 'W', 'S'] as IeltsSec[]).map((s) => band(r, s));
  return all.every((x) => x !== undefined) ? half(mean(all as number[])) : undefined;
}
export const bandText = (x: number | undefined) => (x === undefined ? '–' : x.toFixed(1).replace('.', ','));

export function startIelts(s: State, set: string, secs: IeltsSec[], extra: boolean): IeltsRun {
  const st = ieltsOf(s);
  return (st.run = { day: s.day, extra, set, mod: (st.mod ??= 'A'), secs, i: 0, wait: true, remain: SEC_TIME[secs[0]], part: 0, played: {}, ans: {} });
}
/** Bölümü bitirir; sonraki bölümün hazırlık ekranına geçer. Son bölümse true döner. */
export function endSection(run: IeltsRun): boolean {
  if (run.i >= run.secs.length - 1) return true;
  run.i++; run.wait = true; run.part = 0; run.remain = SEC_TIME[run.secs[run.i]];
  return false;
}

/** Yanlış cevabı, metin olmadan da çözülebilen bir hata defteri sorusuna çevirir. */
export function asQuestion(p: IeltsPart, g: IeltsGroup, q: IeltsQ): Question {
  const ev = evidence(p, q);
  const right = g.type === 'gap' || g.type === 'mcq' || g.type === 'tfng' || g.type === 'ynng' || g.type === 'headings' || g.type === 'match';
  let ask = q.q, o: string[], a = 0;
  if (g.type === 'gap') o = [(q.a as string[])[0], ...g.qs.filter((x) => x !== q).map((x) => (x.a as string[])[0]).filter((x) => /\d/.test(x) === /\d/.test((q.a as string[])[0]))];
  else if (right) {
    const list = optionsOf(g, q), ok = list[q.a as number];
    o = g.type === 'tfng' || g.type === 'ynng' ? list : [ok, ...list.filter((x) => x !== ok)];
    if (g.type === 'tfng' || g.type === 'ynng') a = q.a as number;
    if (g.type === 'headings') ask = 'Choose the best heading for this paragraph.';
  } else { // Hangi ilan / hangi paragraf: cümleyi doğru ifadeyle eşleştir
    ask = 'Which one matches this text?';
    o = [q.q, ...g.qs.filter((x) => x.a !== q.a).map((x) => x.q)];
  }
  // Boşluk grubunda benzer türde başka cevap yoksa genel çeldirici
  const spare = /\d/.test(o[0]) ? ['12', '20'] : ['time', 'money'];
  o = [...new Set([...o, ...spare])].slice(0, 3);
  const base = { id: `ielts:${q.id}`, q: ask, o, a, w: q.w };
  return p.script ? { ...base, t: 'listen', say: ev } : { ...base, t: 'read', text: ev };
}

export function finishIelts(c: Content, s: State, date: string): IeltsResult {
  const st = ieltsOf(s), run = st.run!;
  const right: IeltsResult['right'] = {};
  for (const sec of run.secs) {
    if (sec !== 'L' && sec !== 'R') continue;
    let ok = 0, empty = 0;
    const all = partsOf(c, run.set, sec, run.mod).flatMap((p) => questionsOf(p).map((x) => ({ p, ...x })));
    for (const { p, g, q } of all) {
      const yes = isRight(q, run.ans[q.id]);
      if (yes) ok++;
      // Boş bırakılanlar defteri doldurmasın: yalnız ilk beşi eklenir.
      else if (run.ans[q.id]?.trim() || empty++ < 5) recordAnswer(s, asQuestion(p, g, q), false, date);
    }
    right[sec] = ok;
    if (ok / all.length < 0.7) for (const u of sec === 'L' ? ['ie-01', 'ie-02'] : ['ie-03', 'ie-04']) if (!s.weak.some((w) => w.unit === u)) s.weak.push({ unit: u, s: sec === 'L' ? 'dinleme' : 'okuma' });
  }
  const res: IeltsResult = { no: st.results.length + 1, date, day: run.day, extra: run.extra, set: run.set, mod: run.mod, secs: run.secs, ans: run.ans, right, rate: {}, given: {} };
  st.results.push(res);
  const log = logOf(s, date);
  log.lessons++;
  for (const sec of run.secs) if (sec === 'L' || sec === 'R') (log.bands ??= []).push(`${SEC_NAMES[sec]} ${bandText(band(res, sec))}`);
  delete st.run;
  return res;
}

const LINKERS = ['however', 'therefore', 'moreover', 'furthermore', 'in addition', 'for example', 'for instance', 'as a result', 'on the other hand', 'on the one hand', 'in contrast', 'whereas', 'although', 'while', 'because', 'firstly', 'first of all', 'secondly', 'finally', 'in conclusion', 'overall', 'nevertheless', 'then', 'after that'];
export interface TextStats { words: number; min: number; paragraphs: number; linkers: string[]; repeated: [string, number][]; short: string[]; overview: boolean }
export const countWords = (t: string) => (t.match(/[A-Za-z0-9’'£%-]*[A-Za-z0-9][A-Za-z0-9’'%-]*/g) ?? []).length;
/** Yazının ölçülebilen yanları. Puan vermez; değerlendirmeye yardım eder. */
export function textStats(text: string, kind: IeltsTask['kind'], task = ''): TextStats {
  // Görevin kendi kelimeleri (library, visits …) tekrar sayılmaz.
  const topic = new Set((task.toLowerCase().match(/[a-z]{5,}/g) ?? []).map((w) => w.slice(0, 5)));
  const low = ` ${text.toLowerCase().replace(/[’]/g, "'").replace(/[.,;:!?\n]/g, ' ').replace(/\s+/g, ' ')} `;
  const count = new Map<string, number>();
  for (const w of low.split(' ')) if (w.length > 4 && !topic.has(w.slice(0, 5)) && !['which', 'there', 'their', 'these', 'those', 'would', 'could', 'should', 'about', 'because', 'other', 'people', 'where', 'after', 'years'].includes(w)) count.set(w, (count.get(w) ?? 0) + 1);
  const words = countWords(text);
  return {
    words, min: kind === '2' ? 250 : 150, paragraphs: text.split(/\n+/).filter((p) => countWords(p) > 8).length,
    linkers: LINKERS.filter((l) => low.includes(` ${l} `)),
    repeated: [...count].filter(([, n]) => n >= Math.max(5, words / 40)).sort((a, b) => b[1] - a[1]).slice(0, 4),
    short: kind === '1G' ? [] : [...new Set(text.match(/\b\w+(?:n['’]t|['’](?:m|re|ll|ve))\b/g) ?? [])].slice(0, 5),
    overview: /\b(overall|in general|generally|it is clear that)\b/i.test(text),
  };
}
