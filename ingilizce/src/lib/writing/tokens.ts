/** Cümleyi kelimelere ayırır, kısaltmaları açar ve düzeltmeleri özgün metne geri yazar. */
import { MONTHS, tagsOf, type Tag } from './lexicon.ts';

export interface Tok { t: string; raw: string; w: number; tags: Set<Tag>; stop: boolean; short: boolean }
interface Chunk { pre: string; core: string; post: string }
export interface Sent { text: string; chunks: Chunk[]; toks: Tok[]; asks: boolean; bare: string[] }

export const lower = (s: string) => s.replace(/[’‘`´]/g, "'").toLowerCase().replace(/\u0307/g, '');
const ascii = (s: string) => s.replace(/ı/g, 'i');

/** Metni cümlelere böler. "7.30", "a.m." ve "Mr." cümle sonu sayılmaz. */
export function sentences(lines: string[]): string[] {
  return lines.flatMap((l) => l.replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1\u0001').replace(/\b([ap])\.m\.(?=\s+[a-z])/gi, '$1\u0001m\u0001').replace(/\b([ap])\.m\.?/gi, '$1\u0001m.')
    .split(/\n|(?<=[.!?…]["”)]?)\s+|(?<=[a-zçğıöşü][.!?])(?=[A-ZÇĞİÖŞÜ])/)).map((x) => x.replace(/\u0001/g, '.').trim()).filter((x) => /[\p{L}\d]/u.test(x));
}

/** Kesme işareti unutulmuş kısaltmalar: yanlış sayılmaz, uyarılır. */
export const NO_APOS: Record<string, string> = {
  dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", wouldnt: "wouldn't", shouldnt: "shouldn't", couldnt: "couldn't", mustnt: "mustn't",
  im: "I'm", ive: "I've", youre: "you're", theyre: "they're", thats: "that's", theres: "there's", whats: "what's", oclock: "o'clock",
};
const NT: Record<string, string> = { "can't": 'can', cannot: 'can', "won't": 'will', "shan't": 'shall' };

function split(w: string): string[] {
  if (NT[w]) return [NT[w], 'not'];
  let m;
  if ((m = /^(\w+)n't$/.exec(w))) return [m[1], 'not'];
  if (w === "let's") return ['let', 'us'];
  if ((m = /^(\w+)'(m|re|ll|ve|d)$/.exec(w))) return [m[1], { m: 'am', re: 'are', ll: 'will', ve: 'have', d: 'would' }[m[2] as 'm']];
  if ((m = /^(he|she|it|that|there|here|what|where|who|how|when)'s$/.exec(w))) return [m[1], 'is'];
  if ((m = /^(.+)'s$/.exec(w))) return [m[1], "'s"];
  if ((m = /^(.+s)'$/.exec(w))) return [m[1], "'s"];
  return [w];
}

export function parseSent(text: string): Sent {
  const chunks = text.split(/\s+/).map((c): Chunk => {
    const m = /^([^\p{L}\d]*)(.*?)([^\p{L}\d]*)$/su.exec(c)!;
    const am = /^([ap])\.m$/i.test(m[2]);
    const own = /s['’]$/.test(m[2] + m[3].slice(0, 1)) ? m[3].slice(0, 1) : '';
    return { pre: m[1], core: m[2] + own + (am ? '' : ''), post: m[3].slice(own.length) };
  }).filter((c) => c.core || c.post);
  const toks: Tok[] = [];
  chunks.forEach((c, w) => {
    if (!c.core) { if (toks.length && /[,;:–—-]/.test(c.post)) toks.at(-1)!.stop = true; return; }
    const plain = lower(c.core);
    const word = ascii(plain);
    const full = NO_APOS[word] ? NO_APOS[word].toLowerCase() : tagsOf(plain).size ? plain : word;
    const parts = split(full);
    parts.forEach((t, k) => {
      const num = /^\d+([.:,]\d+)?(st|nd|rd|th|am|pm)?$/.test(t);
      const parted = t.includes('-') && t.split('-').every((y) => tagsOf(y).has('NUM'));
      const tags = new Set(num || parted ? (['NUM'] as Tag[]) : tagsOf(t));
      const raw = parts.length > 1 ? (k ? t : c.core.slice(0, t.length)) : c.core;
      const upper = /^\p{Lu}/u.test(c.core);
      // Küçük harfle de yazılabilen adlar (can, will, may, mark …) yalnızca büyük harfliyken addır.
      if (tags.size > 1 && tags.has('NAME') && !upper && !tags.has('DAY')) tags.delete('NAME');
      if (upper && k === 0 && toks.length > 0 && !tags.has('NAME') && t !== 'i' && (!tags.size || !(chunks[w - 1]?.post.match(/[.!?"“]/)))) {
        if (!tags.size) tags.add('NAME');
      }
      toks.push({ t, raw, w, tags, stop: k === parts.length - 1 && /[,;:]/.test(c.post), short: parts.length > 1 });
    });
  });
  // "Can" adı: "Can is my friend", "Can works", "my friend Can"
  toks.forEach((x, i) => {
    if (!x.tags.has('NAME') || !x.tags.has('M')) return;
    const n = toks[i + 1];
    const isName = i > 0 ? !/[.!?]/.test(chunks[x.w - 1]?.post ?? '') : !n || ['BE', 'M', 'X', 'VZ', 'VD', 'C', 'POSS'].some((g) => n.tags.has(g as Tag)) && !n.tags.has('S') && !n.tags.has('D') && !n.tags.has('NS');
    if (MONTHS.has(x.t) && i > 0) x.tags = new Set(['NAME']); else x.tags = new Set(isName ? ['NAME'] : ['M']);
  });
  // “I'd left / he'd better”: 3. hâl ya da “better” geliyorsa 'd = had; “she's just left” gibi cümlelerde 's = has
  toks.forEach((x, i) => {
    if (!x.short || !['would', 'is'].includes(x.t) || (x.t === 'is' && x.raw !== 'is')) return;
    let k = i + 1; while (['already', 'just', 'never', 'ever', 'always', 'not', 'also', 'only', 'recently'].includes(toks[k]?.t)) k++;
    const y = toks[k]; if (!y) return;
    if (x.t === 'would' && ((y.tags.has('VN') && !y.tags.has('V')) || y.t === 'better' || (['come', 'become', 'run', 'put', 'cut', 'let', 'read', 'hit'].includes(y.t) && k > i + 1 && toks[i + 2]?.t === 'just'))) { x.t = x.raw = 'had'; x.tags = new Set(tagsOf('had')); }
    if (x.t === 'is' && (y.t === 'been' || y.t === 'had')) { x.t = x.raw = 'has'; x.tags = new Set(tagsOf('has')); }
  });
  return { text, chunks, toks, asks: /\?/.test(text), bare: chunks.map((c) => c.core) };
}

const NOT_SHORT: Record<string, string> = { can: "can't", will: "won't", shall: "shan't", am: 'am not', may: 'may not', might: 'might not' };
/** Açılmış kelimeleri yazıya çevirir; özgün yazı kısaltmalıysa yine kısaltır. */
export function render(parts: string[], short: boolean): string {
  let s = parts.filter(Boolean).join(' ').replace(/ '(s|d|ll|m|re|ve)\b/g, "'$1");
  if (short) {
    s = s.replace(/\b(\w+) not\b/gi, (m, v) => (/^(do|does|did|is|are|was|were|have|has|had|can|will|would|should|could|must|need)$/i.test(v) ? (NOT_SHORT[v.toLowerCase()] ?? v + "n't") : m));
    s = s.replace(/\b(I) am\b/g, "I'm").replace(/\b(he|she|it|that|there) is\b/gi, "$1's").replace(/\b(you|we|they) are\b/gi, "$1're");
  }
  return s;
}

export interface Edit { from: number; to: number; right: string }
/** Düzeltmeleri kelime aralıklarına uygular (aralıklar çakışmamalı). */
export function applyEdits(s: Sent, edits: Edit[]): string {
  const out: string[] = [];
  for (let i = 0; i < s.chunks.length; i++) {
    const e = edits.find((x) => x.from === i);
    if (!e) { const c = s.chunks[i]; out.push(c.pre + c.core + c.post); continue; }
    const right = i === 0 && /^\p{Lu}/u.test(s.chunks[0].core) ? e.right[0].toUpperCase() + e.right.slice(1) : e.right;
    if (right) out.push(s.chunks[e.from].pre + right + s.chunks[e.to].post);
    else if (out.length && s.chunks[e.to].post) out[out.length - 1] += s.chunks[e.to].post;
    i = e.to;
  }
  return out.join(' ');
}
