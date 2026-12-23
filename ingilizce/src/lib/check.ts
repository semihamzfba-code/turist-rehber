/** Cevap karşılaştırma: kısaltmalar, büyük harf ve noktalama farkı yanlış sayılmaz. */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const numWord = (n: number) => (n < 20 ? ONES[n] : n === 100 ? 'one hundred' : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const VARIANTS: Record<string, string> = { colour: 'color', favourite: 'favorite', mom: 'mum', tv: 'television', ok: 'okay', kilogram: 'kilo' };

export function normalize(s: string): string {
  let x = s.replace(/[’‘`´]/g, "'").toLowerCase().replace(/\u0307/g, '').replace(/ı/g, 'i');
  x = x.replace(/[.,!?;:"“”()…]/g, ' ').replace(/(\w)-(\w)/g, '$1 $2').replace(/\s+/g, ' ').trim();
  x = x
    .replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not')
    .replace(/\b(\w+)n't\b/g, '$1 not')
    .replace(/\b(\w+)'m\b/g, '$1 am').replace(/\b(\w+)'re\b/g, '$1 are')
    .replace(/\b(i|you|he|she|it|we|they|who|what)'d\b/g, '$1 would').replace(/\b(\w+)'ll\b/g, '$1 will').replace(/\b(\w+)'ve\b/g, '$1 have')
    .replace(/\b(he|she|it)'s got\b/g, '$1 has got')
    .replace(/\b(he|she|it|that|there|here|what|where|who|how|this|when)'s\b/g, '$1 is');
  return x.split(' ').map((w) => (/^\d{1,3}$/.test(w) && +w <= 100 ? numWord(+w) : VARIANTS[w] ?? w)).join(' ');
}

export interface CheckResult { ok: boolean; near: boolean; notes: string[] }

export function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

export function check(given: string, accepted: string[]): CheckResult {
  const g = normalize(given);
  // “he's / she'd” iki anlama gelir: is ya da has, would ya da had. Doğru cevaba uyan okuma geçerlidir.
  const had = given.replace(/[’‘`´]/g, "'").replace(/\b(i|you|he|she|it|we|they|who|there)'d\b/gi, '$1 had'), has = (x: string) => x.replace(/[’‘`´]/g, "'").replace(/\b(he|she|it|that|there|who|what|where|how)'s\b/gi, '$1 has');
  const reads = new Set([g, normalize(had), normalize(has(given)), normalize(has(had))]);
  const hit = accepted.find((a) => reads.has(normalize(a)));
  if (!hit || !g) {
    const near = g.length > 3 && accepted.some((a) => { const d = distance(g, normalize(a)); return d > 0 && d <= Math.max(1, Math.floor(normalize(a).length / 12)); });
    return { ok: false, near, notes: [] };
  }
  const notes: string[] = [];
  const raw = given.trim();
  const sentence = /[.?!]$/.test(hit.trim());
  if ((sentence || /^[A-Z]/.test(hit)) && /^[a-zıçşğüö]/.test(raw)) notes.push('Büyük harfle başlamalı.');
  if (/(^|\s)[iı]('|’|\s|$)/.test(raw) && /\bI\b/.test(hit)) notes.push('“I” (ben) her zaman büyük yazılır.');
  if (sentence && !/[.?!]$/.test(raw)) notes.push(hit.trim().endsWith('?') ? 'Soru cümlesinin sonuna soru işareti konur.' : 'Cümlenin sonuna nokta konur.');
  return { ok: true, near: false, notes };
}

export const tokens = (s: string) => normalize(s).split(' ').filter(Boolean);

/** Rol yapmada serbest cevabı seçeneklerle eşler; en yakın seçeneğin sırası, yoksa -1. */
export function matchOption(given: string, options: string[]): number {
  const stop = new Set('a an the i you it is am are to for of and in on my me please do have would like can'.split(' '));
  const key = (s: string) => { const all = tokens(s); const c = all.filter((w) => !stop.has(w)); return new Set(c.length ? c : all); };
  const g = new Set(tokens(given));
  if (!g.size) return -1;
  const scores = options.map((o) => { const k = key(o); const hit = [...k].filter((w) => g.has(w)).length; return hit ? hit / Math.min(k.size, 4) + hit / 100 : 0; });
  // Ayırt edici kelimesi olmayan ("yes") kısa cevaplar için tam benzerlik
  const best = Math.max(...scores);
  if (best < 0.34) return -1;
  const winners = scores.filter((s) => s === best).length;
  return winners === 1 ? scores.indexOf(best) : -1;
}
