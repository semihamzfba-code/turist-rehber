/** Yazı kontrolünün tek giriş kapısı.
    Bugün kurallı ve çevrimdışı çalışır. İleride yapay zekâ eklemek için `WritingChecker` arayüzünü uygulayan
    bir nesne yazıp `setChecker(...)` ile takmak yeterlidir; ekranlar ve hata defteri değişmez. */
import type { Question } from '../types.ts';
import { normalize } from '../check.ts';
import { grammatical } from './parse.ts';
import { findErrors, findNotes, type Hit } from './rules.ts';
import { loadWords, markNames, spellCheck } from './spell.ts';
import { pictureWords, runCheck } from './tasks.ts';
import { applyEdits, parseSent, sentences, type Edit } from './tokens.ts';
import type { Issue, SentenceReport, WritingChecker, WritingReport, WritingTask } from './types.ts';
export type { AutoCheck, Issue, SentenceReport, WritingChecker, WritingReport, WritingTask } from './types.ts';

function polish(text: string): string {
  let out = text;
  for (let i = 0; i < 3; i++) {
    const s = parseSent(out);
    const notes = findNotes(s);
    if (!notes.length) break;
    const edits: Edit[] = notes.filter((x) => x.at >= 0).filter((x, k, a) => a.findIndex((y) => y.at === x.at) === k).map((x) => ({ from: x.at, to: x.at, right: x.right }));
    out = applyEdits(s, edits);
    const end = notes.find((x) => x.rule === 'nokta');
    if (end) out = out.replace(/[.,;:\s]+$/, '') + end.right.slice(-1);
  }
  return out[0].toLocaleUpperCase('en') + out.slice(1);
}

/** Tek cümleyi inceler. `orders`: bu görevde emir cümlesi beklenir mi? */
function inspect(text: string, orders: boolean, extra: ReadonlySet<string>): SentenceReport {
  const issues: Issue[] = [];
  let cur = text;
  let doubts: { rule: string; wrong: string; right: string[]; why: string }[] = [];
  let variants: string[] = [];
  let last = parseSent(cur);
  // Bir hata düzelince arkasındaki hata görünür hâle gelebilir; bu yüzden birkaç tur dönülür.
  for (let round = 0; round < 6; round++) {
    last = parseSent(cur);
    const sp = spellCheck(last, extra);
    if (!sp.hits.length) markNames(last);
    const g = sp.hits.length ? { hits: [] as Hit[], doubts: [] } : findErrors(last);
    doubts = [...sp.doubts, ...g.doubts];
    const taken: Hit[] = [];
    for (const h of [...sp.hits, ...g.hits]) {
      const bare = last.bare.slice(h.from, h.to + 1).join(' ');
      if (normalize(bare) === normalize(h.right) && h.rule !== 'yazim') continue;
      if (!taken.some((x) => x.from <= h.to && h.from <= x.to)) taken.push(h);
    }
    if (!taken.length) break;
    for (const h of taken.sort((a, b) => a.from - b.from)) {
      const wrong = last.bare.slice(h.from, h.to + 1).join(' ');
      const cap = (x: string) => (h.from === 0 && x ? x[0].toUpperCase() + x.slice(1) : x);
      issues.push({ level: 'error', rule: h.rule, wrong, right: [h.right, ...h.alts].map(cap), why: h.why });
    }
    const base = cur;
    cur = applyEdits(last, taken);
    const alts = taken.flatMap((h) => h.alts.map((a) => applyEdits(parseSent(base), taken.map((x) => (x === h ? { ...x, right: a } : x)))));
    variants = [...new Set([...variants.map((v) => v), ...alts])].slice(0, 12);
  }
  const sure = !doubts.length && grammatical(last.toks, last.asks, orders);
  const errors = issues.length > 0;
  for (const x of findNotes(parseSent(text))) if (!issues.some((i) => i.wrong === x.wrong)) issues.push({ level: 'note', rule: x.rule, wrong: x.wrong, right: [x.right], why: x.why });
  for (const d of doubts) if (!(orders && d.rule === 'emir')) issues.push({ level: 'unsure', ...d });
  const status = errors ? 'error' : (orders && doubts.every((d) => d.rule === 'emir') ? grammatical(last.toks, last.asks, true) : sure) ? 'ok' : 'unsure';
  // Başka doğru biçimler ancak kendileri de hatasızsa kabul edilir.
  const others = errors ? variants.filter((v) => { const p = parseSent(v); markNames(p); return !findErrors(p).hits.length; }).map(polish) : [];
  return { text, status, issues, fixed: errors ? [...new Set([polish(cur), ...others])] : [], fixedSure: sure };
}

/** Kurallı, çevrimdışı kontrolcü */
export const ruleChecker: WritingChecker = {
  id: 'kural',
  async check(task: WritingTask): Promise<WritingReport> {
    await loadWords();
    const extra = new Set([...(task.picture?.help ?? []), ...(task.picture?.items ?? []), ...task.samples].flatMap((x) => normalize(x).split(' ')));
    // Örnek cevaplarda emir cümlesi varsa bu görevde emir cümlesi doğrudur ("Turn left.").
    const orders = task.kind === 'cumle' && sentences(task.samples).some((x) => { const p = parseSent(x); return !p.asks && !grammatical(p.toks, false, false) && grammatical(p.toks, false, true); });
    const list = sentences(task.lines).map((x) => inspect(x, orders, extra));
    const text = list.map((r) => r.text).join(' ');
    return { by: 'kural', sentences: list, checks: (task.checks ?? []).map((c) => ({ label: c.label, ok: runCheck(c, task, list) })), ...(task.picture ? { picture: pictureWords(task, text) } : {}) };
  },
};

let active: WritingChecker = ruleChecker;
export function setChecker(c: WritingChecker): void { active = c; }
/** Etkin kontrolcüyle inceler; başka bir kontrolcü hata verirse kurallı kontrole döner. */
export async function checkWriting(task: WritingTask): Promise<WritingReport> {
  try { return await active.check(task); } catch (e) { if (active === ruleChecker) throw e; return ruleChecker.check(task); }
}

/** Kesin hatalı cümleleri hata defterinin anlayacağı sorulara çevirir. */
export function errorsAsQuestions(r: WritingReport): Question[] {
  return r.sentences.filter((s) => s.status === 'error' && s.fixed.length && normalize(s.fixed[0]) !== normalize(s.text)).map((s) => {
    const why = s.issues.filter((i) => i.level === 'error').map((i) => `${i.wrong} → ${i.right[0] || '(silinir)'}: ${i.why}`);
    return { id: 'yazi:' + normalize(s.text), t: 'fix', q: s.text, a: s.fixed, w: why.join(' ') + (s.fixedSure ? '' : ' (Cümlenin kalanından emin değilim.)') };
  });
}
