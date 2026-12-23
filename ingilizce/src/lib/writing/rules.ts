/** Kesin hata kuralları. İlke: kural yalnızca hatadan emin olduğumuz yerde çalışır, şüphede susar. */
import { BASE, COMPARATIVES, COMPARE, DAYS, FALSE_FORMS, ing, known, MID_ADV, MONTHS, NAMES, NATIONS, PART, PAST, PERSON, PLACES, plural, SING, SUPERLATIVES, tagsOf, third, type Tag } from './lexicon.ts';
import { laterRules } from './rules-b.ts';
import { NO_APOS, lower, render, type Edit, type Sent, type Tok } from './tokens.ts';

export interface Hit extends Edit { rule: string; alts: string[]; why: string; wrong?: string }
export interface Doubt { rule: string; wrong: string; right: string[]; why: string }
type Num = 'I' | 's' | 'p' | 'x';
interface Subj { i: number; e: number; n: Num; pron: string; sure: boolean; head: string }

const set = (s: string) => new Set(s.split(' '));
const CLAUSE = set('and but so because when while if although though that or before after until then since');
const COLLECTIVE = set('family team police class staff group fish sheep species lot number couple pair half rest');
const MEASURE = set('years year hours hour minutes minute days day weeks week months month kilos kilo euros euro pounds pound dollars dollar lira liras miles metres meters kilometres');
const JOB = PERSON;
const POSSESSIVE: Record<string, string> = { i: 'my', he: 'his', she: 'her', we: 'our', they: 'their', you: 'your' };
const OBJECT: Record<string, string> = { i: 'me', he: 'him', she: 'her', we: 'us', they: 'them' };
const SUBJECT: Record<string, string> = { me: 'I', him: 'he', us: 'we', them: 'they' };
const GIVE = set('give show send buy bring teach lend');
const PRONS = set('i you he she we they not');
const TO_VERB = set('want need hope decide plan promise');
const SAME_PAST = set('put cut read let hit cost set shut hurt');
const UNCOUNT_A = set('advice information homework furniture luggage baggage money bread weather news music traffic butter rice cheese milk housework equipment');
const NO_THE = set('school work bed home church university college hospital prison town class market sea order');
const TIME_LAST = set('week month year night summer winter spring autumn weekend monday tuesday wednesday thursday friday saturday sunday');
/** Hem fiil hem sıfat olabildiği için "didn't …" sonrasında doğru olabilen sıfatlar. */
const VERB_TOO = set('fit last light long own present correct open clean close empty dry warm cool better slow still narrow tidy dirty mean like round right wrong square sound secure well worse more most less much little even only separate complete direct');
const TIME_WORD = set('week month year night summer winter morning evening afternoon weekend');
const FEEL = set('tired married bored interested worried excited surprised scared divorced retired confused born pleased annoyed embarrassed disappointed');
const PLACE_PR = set('in on under at near behind');

/** Ünlü sesle mi başlıyor? Yazılışa değil sese bakılır. */
export function vowelSound(w: string): boolean {
  if (/^(x-|hour|honest|honou?r|heir)/.test(w)) return true;
  if (/^(uni(?!n|m)|us(e|u|a)|ut(e|i)|uk|eu|ewe|one|once|ur(i|a)n)/.test(w)) return false;
  return /^[aeiou]/.test(w);
}

export function findErrors(s: Sent): { hits: Hit[]; doubts: Doubt[] } {
  const tk = s.toks, n = tk.length;
  const hits: Hit[] = [], doubts: Doubt[] = [];
  const t = (i: number) => (i >= 0 && i < n ? tk[i].t : '');
  const is = (i: number, ...g: Tag[]) => i >= 0 && i < n && g.some((x) => tk[i].tags.has(x));
  const only = (i: number, g: Tag, ...allow: Tag[]) => is(i, g) && [...tk[i].tags].every((x) => x === g || allow.includes(x));
  const noun = (i: number) => is(i, 'N', 'NS', 'U');
  const stop = (i: number) => i < 0 || i >= n - 1 || tk[i].stop;
  /** i'den sonra yeni bir parça mı başlıyor (cümle sonu, virgül, bağlaç, edat, zarf)? */
  const closes = (i: number) => stop(i) || (!noun(i + 1) && !is(i + 1, 'A', 'VG', 'NUM', 'POSS', 'NAME') && is(i + 1, 'C', 'PR', 'TO', 'BE', 'M', 'X', 'S', 'ADV', 'NOT', 'VD', 'VZ'));
  const base = (i: number) => BASE.get(t(i)) ?? t(i);
  const isBe = (i: number) => is(i, 'BE') && t(i) !== "'s";
  const finite = (i: number) => isBe(i) || is(i, 'M', 'X') || is(i, 'VZ', 'VD') || (is(i, 'V') && !noun(i) && !is(i, 'A', 'PR'));
  const otherVerb = (from: number, to: number) => tk.some((_, i) => (i < from || i > to) && finite(i));

  /** a..b sözcüklerinin yerine geçecek yazıyı kurar; özgün metin kısaltmalıysa kısaltır. */
  const put = (rule: string, a: number, b: number, forms: string[][], why: string) => {
    let i = a, j = b;
    while (i > 0 && tk[i - 1].w === tk[a].w) i--;
    while (j < n - 1 && tk[j + 1].w === tk[b].w) j++;
    const head = tk.slice(i, a).map((x) => x.t), end = tk.slice(b + 1, j + 1).map((x) => x.t);
    const short = tk.slice(i, j + 1).some((x) => x.short);
    const right = forms.map((f) => render([...head, ...f, ...end].map((x) => (x === 'i' ? 'I' : x)), short));
    hits.push({ rule, from: tk[i].w, to: tk[j].w, right: right[0], alts: right.slice(1), why });
  };
  const raw = (a: number, b: number) => tk.slice(a, b + 1).map((x) => (x.short ? x.t : x.raw));
  const same = (i: number) => (tk[i].short ? t(i) : tk[i].raw);

  // ——— yazım ———
  tk.forEach((x, i) => {
    const f = FALSE_FORMS.get(x.t);
    if (f) put('yazim', i, i, [[f[0]]], f[1]);
  });

  laterRules({ tk, t, is, only, base, same, asks: s.asks, put });

  /** do / does / did'den sonra fiil değil sıfat ya da yer geliyorsa asıl fiil yoktur: am/is/are ya da was/were gerekir. */
  const verbless = (v: number): boolean => {
    let a = v;
    while (['very', 'so', 'too', 'really'].includes(t(a)) && !tk[a].stop) a++;
    if (a >= n) return false;
    if (FEEL.has(t(a))) return !is(a + 1, 'O', 'D');
    if (is(a, 'A') && !VERB_TOO.has(t(a)) && (!is(a, 'V', 'VD', 'VZ', 'ADV') || ['late', 'early', 'alone', 'quiet'].includes(t(a)))) return (closes(a) || (['this', 'last'].includes(t(a + 1)) && TIME_WORD.has(t(a + 2)))) && t(a + 1) !== 'down';
    if (a > v || tk.slice(v + 1).some((_, j) => is(v + 1 + j, 'V', 'VD', 'VZ') && !noun(v + 1 + j))) return false;
    return (['at', 'in', 'from'].includes(t(v)) && (noun(v + 1) || is(v + 1, 'NAME') || (is(v + 1, 'D') && noun(v + 2))) && !['first', 'all', 'last', 'least', 'fact', 'general'].includes(t(v + 1))) || (['a', 'an'].includes(t(v)) && ((noun(v + 1) && closes(v + 1)) || (is(v + 1, 'A') && noun(v + 2) && closes(v + 2))) && !['bit', 'lot'].includes(t(v + 1)));
  };
  const beFor = (aux: string, num: Num) => (aux === 'did' ? (num === 'p' ? 'were' : 'was') : num === 'I' ? 'am' : num === 's' ? 'is' : 'are');
  const beWhy = (aux: string) => `Cümlede asıl fiil yok; ${aux} kullanılmaz. ${aux === 'did' ? 'Geçmişte was / were' : 'am / is / are'} gerekir.`;
  const doneX = new Set<number>();

  // ——— özne bulma ———
  const npAt = (i: number): Subj | undefined => {
    let j = i;
    const det = is(j, 'D') && !is(j, 'WH');
    if (is(j, 'NAME') && !DAYS.has(t(j)) && !MONTHS.has(t(j)) && !PLACES.has(t(j))) { while (is(j + 1, 'NAME') && !tk[j].stop) j++; return is(j + 1, 'POSS') ? undefined : { i, e: j + 1, n: 's', pron: '', sure: NAMES.has(t(j)), head: t(j) }; }
    if (['everyone', 'everybody', 'someone', 'somebody', 'nobody'].includes(t(j))) return { i, e: j + 1, n: 's', pron: '', sure: true, head: t(j) };
    let many = false;
    if (det) {
      many = ['these', 'those', 'many', 'both', 'all', 'few', 'several'].includes(t(j)); j++;
      if (t(i) === 'a' && t(j) === 'lot' && t(j + 1) === 'of') { j += 2; if (is(j, 'D')) j++; }
    }
    if (is(j, 'NUM')) { many = many || t(j) !== 'one'; j++; }
    let poss = 0;
    while ((is(j, 'A') || t(j) === 'very') && !(noun(j) && !noun(j + 1)) && poss++ < 4) j++;
    if (!noun(j) || is(j, 'WH')) return undefined;
    if (!det && i === j && !only(j, 'NS', 'V', 'VZ') && !['mum', 'dad', 'mom', 'grandma', 'grandpa'].includes(t(j)) && !only(j, 'U', 'V')) return undefined;
    while (noun(j + 1) && !tk[j].stop && !(PERSON.has(t(j)) || PERSON.has(SING.get(t(j)) ?? '')) && !is(j + 1, 'V', 'VZ')) j++;
    if (is(j + 1, 'POSS')) {
      if (!noun(j + 2) && !(is(j + 2, 'A') && noun(j + 3))) return undefined;
      const r = npAt(is(j + 2, 'A') ? j + 3 : j + 2) ?? { i, e: (is(j + 2, 'A') ? j + 3 : j + 2) + 1, n: (is(is(j + 2, 'A') ? j + 3 : j + 2, 'NS') ? 'p' : 's') as Num, pron: '', sure: true, head: '' };
      return { ...r, i };
    }
    if (tk[j].stop && j < n - 1) return undefined;
    const h = t(j);
    const num: Num = COLLECTIVE.has(h) || MEASURE.has(h) ? 'x' : only(j, 'NS', 'V', 'VZ') || (is(j, 'NS') && !is(j, 'N', 'U')) ? 'p' : 's';
    const person = PERSON.has(h) || PERSON.has(SING.get(h) ?? '');
    return { i, e: j + 1, n: many && num === 's' ? 'x' : num, pron: '', sure: person || !is(j + 1, 'N', 'NS', 'U'), head: h };
  };
  const subjAt = (i: number, open: boolean): Subj | undefined => {
    const w = t(i);
    let r: Subj | undefined;
    if (['i', 'he', 'she', 'we', 'they'].includes(w) || (open && ['you', 'it'].includes(w))) r = { i, e: i + 1, n: w === 'i' ? 'I' : ['he', 'she', 'it'].includes(w) ? 's' : 'p', pron: w, sure: true, head: w };
    else if (open && ['this', 'that', 'these', 'those'].includes(w) && (isBe(i + 1) || is(i + 1, 'M', 'X'))) r = { i, e: i + 1, n: w === 'this' || w === 'that' ? 's' : 'p', pron: w, sure: true, head: w };
    else if (open) r = npAt(i);
    if (!r) return r;
    if (t(r.e) === 'and' && !tk[r.e - 1].stop) {
      const o = ['i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'it'].includes(t(r.e + 1)) && !noun(r.e + 2) ? { e: r.e + 2, head: '', pron: t(r.e + 1), sure: true } : npAt(r.e + 1);
      if (!o || !(finite(o.e) || is(o.e, 'VG', 'V'))) return undefined;
      const people = (x: { head: string; pron: string }) => !!x.pron || PERSON.has(x.head) || NAMES.has(x.head) || PERSON.has(SING.get(x.head) ?? '');
      return { ...r, e: o.e, n: 'p', pron: '', head: 've', sure: r.sure && o.sure && people(r) && people(o) };
    }
    return r;
  };

  const inverted = is(0, 'X') || (is(0, 'M') && is(1, 'S', 'D', 'NAME')) || (isBe(0) && is(1, 'S', 'D', 'NAME', 'NOT') && (s.asks || is(1, 'S'))) || is(0, 'WH') || (['have', 'has'].includes(t(0)) && is(1, 'S'));
  // Baştaki zaman ve yer sözleri: "In the evening my father …"
  let first = 0;
  for (let guard = 0; guard < 4; guard++) {
    if (['yesterday', 'today', 'tomorrow', 'now', 'then', 'also', 'maybe', 'usually', 'sometimes', 'yes', 'no', 'and', 'but', 'so', 'suddenly', 'finally', 'hello', 'hi', 'well', 'please', 'tonight'].includes(t(first)) && !isBe(first + 1)) first++;
    else if (['every', 'last', 'next', 'this'].includes(t(first)) && (TIME_LAST.has(t(first + 1)) || ['day', 'morning', 'evening', 'afternoon'].includes(t(first + 1))) && !isBe(first + 2) && !is(first + 2, 'N', 'NS')) first += 2;
    else if (is(first, 'PR') && !is(first, 'C')) {
      let j = first + 1;
      if (is(j, 'D')) j++;
      while (is(j, 'A') && !(noun(j) && !noun(j + 1))) j++;
      if (!(noun(j) || is(j, 'NAME', 'NUM', 'DAY'))) break;
      const isTime = ['morning', 'evening', 'afternoon', 'night', 'weekend', 'summer', 'winter', 'spring', 'autumn', 'picture', 'photo', 'end', 'room', 'house', 'garden', 'street', 'kitchen', 'city', 'town', 'park', 'left', 'right'].includes(t(j)) || is(j, 'NUM', 'DAY') || MONTHS.has(t(j)) || tk[j].stop;
      if (!isTime) break;
      first = j + 1;
    } else break;
  }

  const starts = new Map<number, boolean>();
  if (!inverted) { starts.set(0, true); starts.set(first, true); }
  for (let i = 1; i < n; i++) {
    if (tk[i - 1].stop && !inverted) starts.set(i, true);
    if (CLAUSE.has(t(i - 1)) && i > 1 && !starts.has(i)) { const c = t(i - 1); if (is(i, 'S') || (!['and', 'or', 'that', 'before', 'after', 'until', 'since', 'then'].includes(c) || tk[i - 2]?.stop)) starts.set(i, !(c === 'and' || c === 'or') || ['it'].includes(t(i))); }
    if (['i', 'he', 'she', 'we', 'they'].includes(t(i)) && !starts.has(i) && !is(i - 1, 'BE', 'M', 'X', 'NOT') && !['have', 'has', 'had', 'and', 'or', 'let'].includes(t(i - 1))) starts.set(i, false);
  }

  const seen = new Set<number>();
  for (const [i, open] of [...starts].sort((a, b) => a[0] - b[0])) {
    if (i >= n || seen.has(i)) continue;
    // "X and I am": bütün özneyi baştan okuduğumuz için ortadaki zamire bakılmaz.
    const sb = subjAt(i, open);
    if (!sb) continue;
    for (let k = sb.i; k < sb.e; k++) seen.add(k);
    if (i > 0 && ['and', 'or'].includes(t(i - 1)) && !tk.slice(0, i - 1).some((_, k) => finite(k) || is(k, 'V'))) continue;
    if (['suggest', 'recommend', 'insist', 'demand'].includes(BASE.get(t(i - 1)) ?? '') || ['suggest', 'recommend', 'insist'].includes(BASE.get(t(i - 2)) ?? '')) continue;
    if (sb.pron && GIVE.has(base(i - 1)) && is(sb.e, 'D')) { put('zamir', i, i, [[OBJECT[sb.pron] ?? sb.pron]], `Fiilden sonra “${sb.pron === 'i' ? 'I' : sb.pron}” değil “${OBJECT[sb.pron] ?? sb.pron}” gelir.`); continue; }
    clauseRules(sb);
  }

  function clauseRules(u: Subj) {
    let k = u.e;
    while (MID_ADV.has(t(k)) && k < n) k++;
    if (k >= n) return;
    const third1 = u.n === 's', pl = u.n === 'p' || u.n === 'I';
    const who = u.pron ? `“${u.pron === 'i' ? 'I' : u.pron}”` : `“${u.head === 've' ? 've ile bağlı özne' : u.head}”`;
    const pre = raw(u.pron ? u.i : k, k - 1);
    const at = u.pron && tk[u.i].w <= tk[k].w ? u.i : k;
    const lead = u.pron ? pre : [];
    const next = t(k);
    if (u.pron === 'i' && next === "'s") return;

    // Çift özne: "My mother she is"
    if (!u.pron && is(k, 'S') && k === u.e && ['he', 'she', 'it', 'they'].includes(next) && PERSON.has(u.head) && u.i === 0 && is(0, 'D') && (isBe(k + 1) || is(k + 1, 'VZ', 'X', 'M')) && !tk.some((_, j) => j > k + 1 && finite(j))) { put('cift-ozne', k - 1, k, [[same(k - 1)]], `Özne iki kez söylenmiş. “${same(k - 1)}” varken “${next}” gerekmez.`); return; }

    // I name is → My name is
    if (u.pron && POSSESSIVE[u.pron] && is(k, 'N') && !is(k, 'V') && isBe(k + 1) && k === u.e) { put('iyelik', u.i, k, [[POSSESSIVE[u.pron], same(k)]], `“Benim, onun” gibi iyelik için “${u.pron === 'i' ? 'I' : u.pron}” değil “${POSSESSIVE[u.pron]}” kullanılır.`); return; }
    if (u.pron && next === 'name' && isBe(k + 1)) { put('iyelik', u.i, k, [[POSSESSIVE[u.pron] ?? 'its', 'name']], `İsmin önünde “${POSSESSIVE[u.pron] ?? 'its'}” kullanılır.`); return; }

    if (isBe(k)) {
      const past = next === 'was' || next === 'were';
      const want = past ? (u.n === 'p' ? 'were' : 'was') : u.n === 'I' ? 'am' : u.n === 's' ? 'is' : 'are';
      const wish = next === 'were' && tk.slice(0, k).some((x) => ['if', 'wish'].includes(x.t));
      if (['this', 'that'].includes(u.pron) && next === 'are' && countOf(k + 1) === 'p') { put('be-uyum', at, k, [[u.pron === 'this' ? 'these' : 'those', 'are']], `Çoğul bir şeyi gösterirken “${u.pron === 'this' ? 'these' : 'those'} are” kullanılır.`); return; }
      const nv = t(k + 1) === 'not' ? k + 2 : -1;
      if (past && nv > 0 && u.sure && is(nv, 'V') && is(nv, 'A') && ['the', 'my', 'his', 'her', 'our', 'their', 'a'].includes(t(nv + 1)) && noun(nv + 2) && !MEASURE.has(t(nv + 2)) && !['time', 'morning', 'evening', 'afternoon', 'night', 'summer', 'winter'].includes(t(nv + 2)) && closes(nv + 2)) { put('did-was', at, nv, [[...lead, 'did', 'not', t(nv)]], `Cümlede asıl fiil var: ${t(nv)}. Fiil varsa didn't + yalın fiil kullanılır.`); return; }
      if (u.n !== 'x' && u.sure && next !== want && !wish) { put('be-uyum', at, k, [[...lead, want]], past ? `${who} ile “${want}” kullanılır.` : `${who} ile “${want}” kullanılır (I am, he/she/it is, we/you/they are).`); return; }
      let v = k + 1;
      const neg = t(v) === 'not'; if (neg) { if (stop(v)) return; v++; }
      while (MID_ADV.has(t(v))) v++;
      const human = ['i', 'he', 'she', 'we', 'they', 'you'].includes(u.pron) || (!u.pron && u.sure && (PERSON.has(u.head) || PERSON.has(SING.get(u.head) ?? '') || NAMES.has(u.head) || ['ve', 'family'].includes(u.head)));
      if (['i', 'he', 'she', 'we', 'they'].includes(u.pron) && PLACES.has(t(v)) && is(v, 'NAME') && stop(v)) { put('edat', at, v, [[...lead, ...tk.slice(k, v).map((x) => x.t), 'from', same(v)], [...lead, ...tk.slice(k, v).map((x) => x.t), 'in', same(v)]], 'Yer adından önce “from” (-li, -den) ya da “in” (-de) gerekir.'); return; }
      if (['i', 'he', 'she', 'we', 'they'].includes(u.pron) && !neg) { const j = ['a', 'an'].includes(t(v)) ? (is(v + 1, 'A') && noun(v + 2) ? v + 2 : v + 1) : v; if ((j > v ? is(j, 'N') : is(j, 'U')) && !is(j, 'V', 'VG', 'ADV', 'A') && !PERSON.has(t(j)) && !noun(j + 1) && !['bit', 'lot', 'member', 'fan', 'star', 'family', 'team'].includes(t(j))) doubts.push({ rule: 'be-isim', wrong: raw(u.i, j).join(' '), right: [], why: `“${raw(u.i, j).join(' ')}” bir kişiyi bir şeye eşitliyor. “-im var” demek istediysen have kullan.` }); }
      if (is(v, 'V') && !is(v, 'A', 'BE') && (!is(v, 'VN') || ['come', 'run', 'become'].includes(t(v))) && (human || (t(v) === 'have' && u.sure)) && v < n && !(noun(v) && is(v + 1, 'PR') && t(v + 1) === 'of')) {
        const b = t(v), subj = raw(u.i, u.e - 1), mid = tk.slice(k + 1, v).filter((x) => x.t !== 'not').map((x) => x.t);
        if (b === 'like' && !(t(v + 1) === 'to' || is(v + 1, 'VG') || only(v + 1, 'U', 'N') || only(v + 1, 'NS'))) return;
        if (b === 'agree') { put('be-fiil', at, v, [[...lead, ...(neg ? ['do', 'not'] : mid), 'agree']], '“agree” bir fiildir; önüne am/is/are gelmez.'); return; }
        const s3 = third1;
        const simple = past ? (neg ? ['did', 'not', b] : [PAST.get(b) ?? b]) : neg ? [s3 ? 'does' : 'do', 'not', b] : [s3 ? third(b) : b];
        const cont = [next, ...(neg ? ['not'] : []), ...mid, ing(b)];
        const stative = ['like', 'want', 'need', 'know', 'have', 'love', 'understand', 'believe', 'hate', 'prefer'].includes(b);
        const forms = [[...lead, ...mid, ...simple], ...(stative ? [] : [[...lead, ...cont]])];
        put('be-fiil', at, v, forms, past ? '“was/were” ile yalın fiil yan yana gelmez: ya geçmiş biçim ya da was/were + -ing.' : `am/is/are ile yalın fiil yan yana gelmez. Her zaman yapılan iş: ${subj.join(' ')} ${simple.join(' ')}. Şu an yapılan iş: ${cont.join(' ')}.`);
        return;
      }
      if ((only(v, 'VZ') || t(v) === 'lives') && human && !neg && v === k + 1) { put('be-fiil', at, v, [[...lead, u.n === 'p' || u.n === 'I' ? base(v) : t(v)], ...(u.n === 'x' ? [[...lead, base(v)]] : []), [...lead, next, ing(base(v))]], `“${t(v)}” zaten fiildir; önüne ${next} gelmez.`); return; }
      if (is(v, 'NUM') && human) { let j = v; while (is(j + 1, 'NUM')) j++; if (t(j + 1) === 'years' && stop(j + 1)) { put('yas', j + 1, j + 1, [['years', 'old']], 'Yaş söylerken “years old” denir.'); return; } }
      if (human && ['boring', 'tiring', 'confusing', 'exciting'].includes(t(v)) && u.pron) doubts.push({ rule: 'ing-ed', wrong: raw(u.i, v).join(' '), right: [t(v).replace('ing', 'ed')], why: `“${t(v)}” başkasını öyle hissettiren demektir. Kendi hissini anlatıyorsan “${t(v).replace('ing', 'ed')}” yaz.` });
      if (only(v, 'VD') && human && !neg) { put('be-fiil', at, v, [[...lead, ...tk.slice(k + 1, v).map((x) => x.t), t(v)]], `“${t(v)}” zaten geçmiş zaman fiilidir; önüne ${next} gelmez.`); return; }
      if (!past && u.sure && tk.some((x, i) => x.t === 'yesterday' || (x.t === 'ago' && is(i - 1, 'N', 'NS'))) && !tk.some((x, i) => i !== k && (finite(i) || (x.tags.has('C') && i !== 0 && !['and', 'so', 'before', 'after', 'since'].includes(x.t)))) && !is(v, 'VG')) { put('gecmis', at, k, [[...lead, u.n === 'p' ? 'were' : 'was']], '“yesterday / ago” geçmişi anlatır: was / were kullanılır.'); return; }
      articleAfterBe(v, u);
      return;
    }
    if (['do', 'does', 'did'].includes(next) && u.sure && u.n !== 'x' && t(k + 1) === 'not' && !tk[k + 1].stop && verbless(k + 2)) { doneX.add(k); put('did-was', at, k, [[...lead, beFor(next, u.n)]], beWhy(next)); return; }
    if (next === 'did' && u.pron && u.n !== 'x' && (FEEL.has(t(k + 1)) || ['afraid', 'hungry', 'thirsty', 'happy', 'sad', 'angry', 'ready', 'ill'].includes(t(k + 1))) && verbless(k + 1)) { doneX.add(k); put('did-was', at, k, [[...lead, beFor(next, u.n)]], beWhy(next)); return; }
    if (next === 'do' || next === 'does') {
      const want = third1 ? 'does' : 'do';
      if (u.n !== 'x' && u.sure && next !== want) { put('do-uyum', at, k, [[...lead, want]], third1 ? 'he / she / it (tekil özne) ile “does” kullanılır.' : 'I / you / we / they (çoğul özne) ile “do” kullanılır.'); return; }
      return;
    }
    if (is(k, 'M') || next === 'did') return;
    if (['not', 'no'].includes(next) && k === u.e) {
      if (is(k + 1, 'V') && !is(k + 1, 'A') && (u.sure || u.pron) && !(next === 'no' && noun(k + 1) && !['like', 'want', 'need', 'work', 'love', 'help'].includes(t(k + 1)))) { put('olumsuz', at, k + 1, [[...lead, third1 ? 'does' : 'do', 'not', t(k + 1)], [...lead, 'did', 'not', t(k + 1)]], `Fiili olumsuz yapmak için “${third1 ? "doesn't" : "don't"}” gerekir.`); return; }
      if (next === 'not' && (is(k + 1, 'A', 'VG') || ['a', 'an', 'the', 'my'].includes(t(k + 1))) && u.sure) { const b = u.n === 'I' ? 'am' : third1 ? 'is' : 'are'; if (u.n !== 'x') put('be-eksik', at, k, [[...lead, b, 'not']], 'Cümlede fiil yok. “değil” demek için am/is/are + not gerekir.'); return; }
    }
    const b = u.n === 'I' ? 'am' : third1 ? 'is' : 'are';
    const pb = third1 || u.n === 'I' ? 'was' : 'were';
    const missing = (end: number) => put('be-eksik', at, end, [[...lead, b, ...raw(k, end)], [...lead, pb, ...raw(k, end)]], `Türkçedeki “-im, -dir” ekleri için İngilizcede am/is/are yazılır: ${who} + ${b}.`);

    // -ing önünde be yok
    if (t(k) === 'speaking' && !u.pron && stop(k)) return; // telefonda: Paul speaking.
    if (only(k, 'VG', 'U', 'N', 'A') && u.n !== 'x' && (u.pron || (u.sure && !otherVerb(u.i, k)))) { missing(k); return; }
    // am/is/are eksik: sıfat, a/an, my …
    let a = k;
    while (['very', 'so', 'too', 'really', 'quite'].includes(t(a))) a++;
    if (a > k && u.pron && is(a, 'V') && !is(a, 'A') && t(k) === 'very') { put('sira', at, a, [[...lead, 'really', t(a)]], '“very” fiilin önüne gelmez. “really” kullanılır ya da sona “very much” yazılır.'); return; }
    if (is(a, 'A') && !is(a, 'V', 'VD', 'VZ') && u.n !== 'x' && !(noun(a + 1) && !is(a, 'NUM')) && t(a + 1) !== 'one') {
      const end = stop(a) || is(a + 1, 'C', 'PR', 'TO', 'ADV');
      if ((u.pron && !is(a, 'ADV')) || (end && u.sure && !otherVerb(u.i, a))) { missing(a); return; }
    }
    if (is(a, 'A') && is(a, 'VD', 'VN') && u.pron && u.pron !== 'it' && ['tired', 'married', 'bored', 'interested', 'worried', 'excited', 'surprised', 'scared', 'divorced', 'retired', 'confused'].includes(t(a)) && !(t(a) === 'married' && is(a + 1, 'O', 'D', 'NAME')) && !is(a + 1, 'O', 'D')) { missing(a); return; }
    if (['a', 'an'].includes(next) && (u.pron ? !['bit', 'little', 'lot', 'few'].includes(t(k + 1)) : u.sure && !otherVerb(u.i, k)) && u.n !== 'x' && noun(is(k + 1, 'A') ? k + 2 : k + 1)) { missing(k); return; }
    if (['my', 'your', 'his', 'our', 'their', 'the'].includes(next) && u.pron && u.pron !== 'it' && k === u.e && !otherVerb(u.i, k)) { missing(k); return; }
    if (is(k, 'NUM') && u.pron && (/^years?$/.test(t(k + 1)) || stop(k))) { missing(k); return; }
    if (u.pron === 'i' && is(k, 'NAME') && k === u.e && stop(k)) { missing(k); return; }
    if (['from', 'at', 'in', 'on'].includes(next) && u.pron && !['it', 'you', 'this', 'that', 'these', 'those'].includes(u.pron) && !otherVerb(u.i, k) && k === u.e && !tk.some((_, j) => j > k + 1 && is(j, 'V', 'VG'))) { missing(k); return; }
    if (JOB.has(next) && u.pron && !is(k, 'V') && closes(k) && !otherVerb(u.i, k)) { put('be-eksik', at, k, [[...lead, b, vowelSound(next) ? 'an' : 'a', next]], `am/is/are eksik: ${who} + ${b}. Meslek ve kişi adından önce de a/an gelir.`); return; }

    // yalnızca üçüncü biçim: "I seen", "I gone"
    if (is(k, 'VN') && !is(k, 'VD', 'V', 'A') && u.pron) { const v = base(k); put('fiil-bicimi', at, k, [[...lead, PAST.get(v)!], [...lead, third1 ? 'has' : 'have', t(k)]], `“${t(k)}” tek başına yüklem olmaz; geçmiş zaman biçimi “${PAST.get(v)}”.`); return; }

    // -s eki
    const amb = noun(k) || is(k, 'A', 'PR') && next !== 'like';
    const person = PERSON.has(u.head) || NAMES.has(u.head);
    if (third1 && is(k, 'V') && !SAME_PAST.has(next) && !is(k, 'VD') && next !== 'be') {
      if (u.pron ? !is(k, 'A') || !stop(k) : u.sure && (!amb || (person && !isBe(k + 1) && !is(k + 1, 'N', 'NS', 'VZ', 'VD', 'M', 'X')))) { put('s-eki', at, k, [[...lead, third(next)], [...lead, PAST.get(next) ?? next]], `Geniş zamanda he / she / it (tekil özne) ile fiile -s gelir: ${third(next)}.`); return; }
      if (!u.pron && (person || u.sure)) doubts.push({ rule: 's-eki', wrong: `${u.head} ${next}`, right: [`${u.head} ${third(next)}`], why: 'Özne tekilse fiile -s gelmesi gerekebilir.' });
    }
    if (pl && is(k, 'VZ') && next !== 'does' && (u.pron ? true : u.sure) && !isBe(k + 1)) { put('s-eki', at, k, [[...lead, base(k)]], `-s eki yalnızca he / she / it ile gelir. ${who} ile fiil yalın kalır: ${base(k)}.`); return; }
    pastCheck(u, k, at, lead);
  }

  function pastCheck(u: Subj, k: number, at: number, lead: string[]) {
    const when = tk.findIndex((x, i) => x.t === 'yesterday' || (x.t === 'last' && TIME_LAST.has(t(i + 1)) && t(i - 1) !== 'the') || x.t === 'ago');
    if (tk.some((x) => x.t === 'since')) return;
    if (when < 0 || tk.some((x, i) => i !== k && (isBe(i) || is(i, 'M', 'X') || (is(i, 'V', 'VD', 'VZ') && !noun(i) && !is(i, 'PR', 'A') && t(i - 1) !== 'to') || (x.tags.has('C') && !['and', 'but', 'so', 'before', 'after', 'since', 'than'].includes(x.t))))) return;
    const v = base(k);
    if ((is(k, 'V') || is(k, 'VZ')) && !is(k, 'VD') && (u.pron || !noun(k)) && PAST.has(v)) put('gecmis', at, k, [[...lead, PAST.get(v)!]], `“${t(when)}${t(when) === 'last' ? ' ' + t(when + 1) : ''}” geçmişi anlatır; fiil geçmiş zamanda olmalı: ${PAST.get(v)}.`);
  }

  function articleAfterBe(v: number, u: Subj) {
    if (v >= n || u.n === 'p' || u.n === 'x' || t(v - 1) === 'the') return;
    let j = v;
    while (['very', 'really'].includes(t(j)) || (is(j, 'A') && !noun(j) && is(j + 1, 'N', 'A'))) j++;
    if (only(j, 'N', 'V') && closes(j) && !['last', 'next', 'every', 'this', 'more'].includes(t(j - 1)) && !is(v, 'D', 'NUM') && !(j === v && is(j, 'V') && !JOB.has(t(j))) && !['worst', 'best', 'more', 'most', 'last', 'next', 'first', 'other'].includes(t(v)) && !/est$/.test(t(v))) {
      const art = vowelSound(t(v)) ? 'an' : 'a';
      put('a-an-eksik', v, j, [[art, ...raw(v, j)], ['the', ...raw(v, j)]], JOB.has(t(j)) ? `Meslek ve kişi adından önce a/an gelir: ${art} ${raw(v, j).join(' ')}.` : `Tekil sayılabilen isim tek başına kalmaz: ${art} ${raw(v, j).join(' ')}.`);
    }
  }

  // ——— there is / there are ———
  tk.forEach((_, i) => {
    if (t(i) !== 'there' && t(i + 1) !== 'there') return;
    if (t(i) === 'there' && (i === 0 || i === first || CLAUSE.has(t(i - 1)) || tk[i - 1]?.stop)) {
      if (['have', 'has'].includes(t(i + 1)) && t(i + 2) !== 'been' && !(is(i + 2, 'ADV') && t(i + 3) === 'been')) {
        const p = countOf(i + 2); if (p !== 'x') put('there', i, i + 1, [[same(i), p === 'p' ? 'are' : 'is']], '“var” demek için “there have” değil “there is / there are” kullanılır.');
        return;
      }
      if (!isBe(i + 1) && (['a', 'an', 'many', 'some'].includes(t(i + 1)) || is(i + 1, 'NUM')) && !otherVerb(i, i) && countOf(i + 1) !== 'x') { put('there', i, i, [[same(i), countOf(i + 1) === 'p' ? 'are' : 'is']], '“var” demek için “there” yetmez; “there is / there are” gerekir.'); return; }
    }
    const at = t(i) === 'there' && isBe(i + 1) && (i === 0 || (is(0, 'PR') && !tk.slice(0, i).some((_, q) => finite(q))) || i === first || CLAUSE.has(t(i - 1)) || tk[i - 1]?.stop) ? i : isBe(i) && t(i + 1) === 'there' && i === 0 ? i : -1;
    if (at < 0) return;
    const b = t(at) === 'there' ? at + 1 : at;
    let j = at + 2;
    if (t(j) === 'not') j++;
    const c = countOf(j);
    if (c === 'x') return;
    const past = ['was', 'were'].includes(t(b));
    const want = past ? (c === 'p' ? 'were' : 'was') : c === 'p' ? 'are' : 'is';
    if (t(b) !== want) put('there', at, at + 1, [at === b ? [want, 'there'] : [same(at), want]], c === 'p' ? 'Çoğul bir şey için “there are” (geçmişte “there were”) kullanılır.' : 'Tekil ya da sayılmayan bir şey için “there is” (geçmişte “there was”) kullanılır.');
    else if (only(j, 'N', 'V') && closes(j) && !is(j + 1, 'BE')) put('a-an-eksik', j, j, [[vowelSound(t(j)) ? 'an' : 'a', same(j)]], `Tekil sayılabilen isim tek başına kalmaz: ${vowelSound(t(j)) ? 'an' : 'a'} ${t(j)}.`);
  });
  /** j'den başlayan isim öbeği tekil mi çoğul mu? Emin değilse 'x'. */
  function countOf(j: number): Num {
    const w = t(j);
    if (['a', 'an'].includes(w)) { if (['lot', 'few', 'couple', 'number', 'little', 'bit', 'hundred', 'thousand'].includes(t(j + 1))) return w === 'a' && t(j + 1) === 'few' ? 'p' : t(j + 1) === 'lot' && t(j + 2) === 'of' ? countOf(j + 3) : 'x'; return 's'; }
    if (is(j, 'NUM')) { return w === 'one' || w === '1' ? 's' : MEASURE.has(t(j + 1)) ? 'x' : 'p'; }
    if (['many', 'several', 'these', 'those', 'few'].includes(w)) return 'p';
    let k = j;
    if (is(k, 'D')) k++;
    let g = 0;
    while (is(k, 'A') && !(noun(k) && !noun(k + 1)) && g++ < 4) k++;
    while (noun(k) && noun(k + 1) && !tk[k].stop && !is(k, 'NS')) k++;
    if (!noun(k) || COLLECTIVE.has(t(k))) return 'x';
    if (is(k, 'NS')) return is(k, 'N', 'U') ? 'x' : 'p';
    if (t(k + 1) === 'and') return is(k, 'U') ? 's' : 'x';
    return 's';
  }

  // ——— sözcük sözcük kurallar ———
  for (let i = 0; i < n; i++) {
    const w = t(i), x: Tok = tk[i];
    const nx = t(i + 1);

    // aynı kelime iki kez
    if (i && w === t(i - 1) && !['that', 'had', 'very', 'no', 'bye', 'yes'].includes(w) && !tk[i - 1].stop && !is(i, 'NUM', 'NAME')) { hits.push({ rule: 'tekrar', from: tk[i - 1].w, to: x.w, right: same(i - 1), alts: [], why: 'Aynı kelime iki kez yazılmış.' }); continue; }

    // a / an
    if ((w === 'a' || w === 'an') && i + 1 < n && !tk[i].stop && x.raw.length === w.length && !(x.raw === 'A' && i > 0)) {
      if (['a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that'].includes(nx) && (noun(i + 2) || is(i + 2, 'A'))) { put('a-an', i, i + 1, [[same(i + 1)], [w]], 'İsimden önce bu kelimelerden yalnızca biri gelir.'); continue; }
      if (NATIONS.has(nx) && closes(i + 1)) { put('a-sayilmaz', i, i + 1, [[same(i + 1)]], 'Dil adından önce a/an gelmez.'); continue; }
      if (is(i + 1, 'NUM') && !['hundred', 'thousand', 'million', 'half', 'quarter', 'one'].includes(nx) && (only(i + 2, 'N', 'V') || only(i + 2, 'NS', 'V', 'VZ')) && !noun(i + 3)) { put('a-cogul', i, i + 1, [[same(i + 1)]], 'Sayıdan önce a/an gelmez.'); continue; }
      if (is(i + 1, 'N', 'A', 'NS', 'U') && !['a.m', 'p.m'].includes(nx)) {
        const j = is(i + 1, 'A') && !(noun(i + 1) && !noun(i + 2)) ? i + 2 : i + 1;
        if (only(j, 'NS', 'V', 'VZ') && !is(j + 1, 'POSS') && !['few', 'couple', 'lot', 'number'].includes(nx) && !noun(j + 1)) { const one = SING.get(t(j)) ?? t(j); const keep = raw(i + 1, j - 1); put('a-cogul', i, j, [...(one !== t(j) ? [[vowelSound(keep[0] ?? one) ? 'an' : 'a', ...keep, one]] : []), [...keep, same(j)]], '“a / an” yalnızca tekil isimle kullanılır; çoğul isimle kullanılmaz.'); continue; }
        if (UNCOUNT_A.has(t(j)) && !['little', 'bit', 'few'].includes(nx) && !noun(j + 1) && !tagsOf(t(j)).has('N')) { put('a-sayilmaz', i, j, [raw(i + 1, j), ...(tk.some((y) => y.t === 'not') ? [] : [['some', ...raw(i + 1, j)]])], `“${t(j)}” sayılmaz; önüne a/an gelmez.`); continue; }
        const want = vowelSound(nx) ? 'an' : 'a';
        if (want !== w && /^[a-z]/.test(nx)) { put('a-an', i, i + 1, [[want, same(i + 1)]], want === 'an' ? `“${nx}” ünlü sesle başlar; önüne “an” gelir.` : `“${nx}” ünsüz sesle başlar; önüne “a” gelir.`); continue; }
      }
    }

    // this/these, sayı ve many ile tekil-çoğul
    if (['this', 'these', 'those'].includes(w)) {
      const j = is(i + 1, 'A') && !(noun(i + 1) && !noun(i + 2)) ? i + 2 : i + 1;
      if (w === 'this' && only(j, 'NS', 'VZ') && !noun(j + 1)) { put('this-these', i, j, [['these', ...raw(i + 1, j)], ...(SING.has(t(j)) ? [['this', ...raw(i + 1, j - 1), SING.get(t(j))!]] : [])], 'Çoğul isimle “these” kullanılır.'); continue; }
      if (w !== 'this' && only(j, 'N', 'V') && !noun(j + 1)) { put('this-these', i, j, [[w === 'these' ? 'this' : 'that', ...raw(i + 1, j)], [w, ...raw(i + 1, j - 1), plural(t(j))]], `“${w}” çoğul isimle kullanılır. Tekil için “${w === 'these' ? 'this' : 'that'}”.`); continue; }
    }
    const numeral = is(i, 'NUM') && !['one', '1', 'half', 'quarter', 'zero'].includes(w) && !/[:.]|st$|nd$|rd$|th$/.test(w) && !is(i + 1, 'NUM');
    if ((numeral && !['at', 'number', 'room', 'gate', 'bus', 'page', 'past', 'to', 'flight', 'platform', 'line'].includes(t(i - 1))) || w === 'many' || (w === 'few' && t(i - 1) === 'a') || w === 'several') {
      const j = is(i + 1, 'A') && !(noun(i + 1) && !noun(i + 2)) ? i + 2 : i + 1;
      if (only(j, 'N', 'V') && !tk[i].stop && !noun(j + 1) && !is(j + 1, 'A') && t(j) !== 'lira') { put('cogul', i, j, [[...raw(i, j - 1), plural(t(j))]], `Birden fazla olunca isim çoğul olur: ${plural(t(j))}.`); continue; }
      if (is(j, 'U') && !is(j, 'NS', 'A') && ['many', 'few'].includes(w) && !noun(j + 1)) { put('much-many', i, j, [[w === 'many' ? 'much' : 'little', ...raw(i + 1, j)], ...(w === 'many' ? [['a', 'lot', 'of', ...raw(i + 1, j)]] : [])], `“${t(j)}” sayılmaz; “${w}” yerine “${w === 'many' ? 'much' : 'little'}” kullanılır.`); continue; }
    }
    if ((w === 'one' || w === '1') && only(i + 1, 'NS') && !noun(i + 2)) { const one = SING.get(nx); if (one) { put('cogul', i, i + 1, [[w, one]], '“one” ile isim tekil kalır.'); continue; } }
    if ((w === 'much' || (w === 'little' && t(i - 1) === 'a')) && only(i + 1, 'NS')) { put('much-many', i, i + 1, [[w === 'much' ? 'many' : 'few', same(i + 1)]], `“${nx}” sayılabilir ve çoğuldur; “${w === 'much' ? 'many' : 'a few'}” kullanılır.`); continue; }

    // do/does/did + yalın fiil
    if (is(i, 'X') && !doneX.has(i)) {
      let v = -1;
      if (nx === 'not' && (i === 0 || is(i - 1, 'WH')) && s.asks) { const u = subjAt(i + 2, true); if (u && u.n !== 'x' && u.sure && u.e < n && !tk[u.e - 1].stop && verbless(u.e)) { put('did-was', i, i, [[beFor(w, u.n)]], beWhy(w)); continue; } }
      if (nx === 'not') v = i + 2;
      else if ((i === 0 || is(i - 1, 'WH') || i === first) && (s.asks || is(i + 1, 'S'))) {
        const u = subjAt(i + 1, true);
        if (u) {
          v = u.e;
          if (u.n !== 'x' && u.sure && v < n && !tk[v - 1].stop && verbless(v)) { put('did-was', i, i, [[beFor(w, u.n)]], beWhy(w)); continue; }
          if (u.n !== 'x' && u.sure && w !== 'did' && is(v, 'V') && (w === 'does') !== (u.n === 's')) { put('do-uyum', i, i, [[u.n === 's' ? 'does' : 'do']], u.n === 's' ? 'he / she / it (tekil özne) sorusunda “does” kullanılır.' : 'I / you / we / they (çoğul özne) sorusunda “do” kullanılır.'); continue; }
        }
      }
      while (v > 0 && MID_ADV.has(t(v))) v++;
      if (v > 0 && v < n) {
        if (nx === 'not' && isBe(v) && v === i + 2) { const b = t(v); put('be-fiil', i, v, [[b, 'not']], 'am/is/are kendi başına olumsuz olur: am not, is not, are not. “don’t” gerekmez.'); continue; }
        if (nx === 'not' && is(v, 'M') && !noun(v)) { put('modal', i, v, [[t(v), 'not']], `“${t(v)}” kendi başına olumsuz olur: ${render([t(v), 'not'], true)}.`); continue; }
        if ((is(v, 'VZ') || is(v, 'VD')) && !is(v, 'V') && !(noun(v) && nx !== 'not')) { put('do-yalin', v, v, [[base(v)]], `“${w}${nx === 'not' ? "n't" : ''}” kullanılınca fiil yalın kalır: ${base(v)}.`); continue; }
        if (nx !== 'not' && w !== 'did' && ['i', 'you', 'he', 'she', 'we', 'they', 'it'].includes(t(v - 1)) && (only(v, 'VG', 'U', 'N', 'A') || (is(v, 'A') && !is(v, 'V') && !noun(v + 1)))) { const p1 = t(v - 1); put('do-be', i, i, [[p1 === 'i' ? 'am' : ['he', 'she', 'it'].includes(p1) ? 'is' : 'are']], 'Sıfatla ve -ing ile soru do / does değil am/is/are ile kurulur.'); continue; }
        if (only(v, 'VG', 'U', 'N', 'A') && nx === 'not') { put('do-yalin', v, v, [[base(v)]], `“${w}n't” sonrasında fiil yalın kalır: ${base(v)}.`); continue; }
      }
    }
    // can/will/should + yalın fiil
    if (is(i, 'M') && !is(i, 'NAME') && !is(i - 1, 'D')) {
      let v = i + 1;
      if (t(v) === 'not') v++;
      if (i === 0 || is(i - 1, 'WH')) { const u = subjAt(v, true); if (u && u.sure) v = u.e; else if (!is(v, 'V', 'VZ', 'VD', 'VG', 'TO')) v = n; }
      while (MID_ADV.has(t(v))) v++;
      const why = `“${w}” kelimesinden sonra fiil yalın gelir`;
      if (t(v) === 'to' && is(v + 1, 'V')) { put('modal', v, v + 1, [[same(v + 1)]], why + '; “to” gelmez.'); continue; }
      if (t(v) === 'be' && only(v + 1, 'V')) { put('modal', v, v + 1, PRONS.has(t(i - 1)) || !PART.has(t(v + 1)) ? [[same(v + 1)]] : [['be', PART.get(t(v + 1))!], [same(v + 1)]], why + '; araya “be” girmez.'); continue; }
      if (isBe(v)) { put('modal', v, v, [['be']], why + ': be.'); continue; }
      if (t(i) === 'must' && only(v, 'VD', 'VN') && !is(v + 1, 'D', 'O') && PART.get(base(v)) === t(v)) { put('modal', v, v, [['be', same(v)], [base(v)]], 'Edilgen cümlede “must” sonrasında be + 3. hâl gelir.'); continue; }
      if ((is(v, 'VZ', 'VD') || only(v, 'VG', 'U', 'N', 'A')) && !is(v, 'V') && v < n) { put('modal', v, v, [[base(v)]], why + `: ${base(v)}.`); continue; }
      if (is(v, 'A') && !is(v, 'V', 'ADV', 'VN') && !noun(v) && closes(v) && v < n) { put('modal', v, v, [['be', same(v)]], 'Sıfattan önce “be” gerekir.'); continue; }
    }
    // to + yalın fiil
    if (w === 'to') {
      if ((is(i + 1, 'VD', 'VZ')) && !is(i + 1, 'V', 'A') && !noun(i + 1)) { put('to-yalin', i, i + 1, [[w, base(i + 1)]], `“to” kelimesinden sonra fiil yalın gelir: to ${base(i + 1)}.`); continue; }
      if (is(i + 1, 'VG') && !is(i + 1, 'U') && (['want', 'need', 'decide', 'hope', 'plan'].includes(base(i - 1)) && is(i - 1, 'V', 'VZ', 'VD') || (t(i - 1) === 'like' && t(i - 2) === 'would') || (t(i - 1) === 'going' && is(i + 2, 'D', 'NAME', 'TO', 'O')))) { put('to-yalin', i, i + 1, [[w, base(i + 1)]], `“${t(i - 1)} to” sonrasında fiil yalın gelir: to ${base(i + 1)}.`); continue; }
    }
    const verbHere = is(i, 'V', 'VZ', 'VD') && (is(i - 1, 'S', 'M', 'NOT') || MID_ADV.has(t(i - 1)) || PERSON.has(t(i - 1)) || is(i - 1, 'NAME', 'X'));
    // want go → want to go
    if ((TO_VERB.has(base(i)) || (['like', 'love'].includes(w) && t(i - 1) === 'would')) && verbHere && t(i - 1) !== 'to' && only(i + 1, 'V') && !(w === 'need' && t(i - 1) === 'not')) { put('to-eksik', i, i + 1, [[w, 'to', nx]], `“${w}” ile ikinci fiil arasına “to” gelir.`); continue; }
    if (['like', 'love', 'hate'].includes(base(i)) && verbHere && t(i - 1) !== 'would' && only(i + 1, 'V')) { put('to-eksik', i, i + 1, [[w, ing(nx)], [w, 'to', nx]], `“${w}” kelimesinden sonra fiil -ing alır: ${ing(nx)}.`); continue; }
    if (['enjoy', 'suggest', 'deny', 'avoid', 'dislike'].includes(base(i)) && !is(i, 'NS') && nx === 'to' && only(i + 2, 'V', 'N', 'U', 'VD', 'VN')) { put('to-ing', i, i + 2, [[w, ing(t(i + 2))]], `“${base(i)}” kelimesinden sonra fiil -ing alır.`); continue; }
    // have + üçüncü biçim
    if (['have', 'has', 'had'].includes(w) && !is(i - 1, 'M')) { const v = nx === 'not' || ['never', 'already', 'just', 'ever'].includes(nx) ? i + 2 : i + 1; if (is(v, 'VD') && !is(v, 'VN', 'V', 'A') && !noun(v)) { put('fiil-bicimi', v, v, [[PART.get(base(v))!]], `“${w}” sonrasında üçüncü biçim gelir: ${PART.get(base(v))}.`); continue; } }
    // listen music → listen to music
    if (base(i) === 'listen' && !is(i, 'N') && i + 1 < n && !stop(i) && (is(i + 1, 'O', 'D') || only(i + 1, 'U') || (is(i + 1, 'A') && noun(i + 2) && !is(i + 1, 'ADV')))) { put('edat', i, i, [[same(i), 'to']], '“dinlemek” için “listen to” denir.'); continue; }
    if (base(i) === 'wait' && is(i + 1, 'O') && !stop(i)) { put('edat', i, i, [[same(i), 'for']], '“birini beklemek” için “wait for” denir.'); continue; }
    if (['go', 'come', 'return'].includes(base(i)) && !is(i, 'N') && nx === 'to' && ['home', 'there', 'here', 'abroad', 'upstairs', 'downstairs', 'shopping', 'swimming'].includes(t(i + 2)) && !noun(i + 3) && !is(i + 3, 'POSS')) { put('edat', i, i + 2, [[same(i), same(i + 2)]], `“${t(i + 2)}” kelimesinden önce “to” gelmez.`); continue; }
    if (base(i) === 'go' && ['school', 'work', 'bed', 'university', 'hospital'].includes(nx) && closes(i + 1)) { put('edat', i, i + 1, [[same(i), 'to', same(i + 1)]], 'Gidilen yerden önce “to” gelir.'); continue; }
    if (base(i) === 'go' && i > 0 && ['the', 'my', 'a'].includes(nx) && is(i + 2, 'N') && !['way', 'mile', 'day', 'week', 'month', 'year', 'hour', 'minute', 'time', 'morning', 'evening', 'night'].includes(t(i + 2)) && !is(i + 2, 'A')) { put('edat', i, i + 1, [[same(i), 'to', same(i + 1)]], 'Gidilen yerden önce “to” gelir.'); continue; }
    if (base(i) === 'go' && i > 0 && is(i + 1, 'NAME') && PLACES.has(nx)) { put('edat', i, i + 1, [[same(i), 'to', same(i + 1)]], 'Gidilen yerden önce “to” gelir.'); continue; }
    if (base(i) === 'arrive' && nx === 'to' && (is(i + 2, 'NAME', 'D'))) { const big = PLACES.has(t(i + 2)); put('edat', i, i + 1, big ? [[same(i), 'in']] : [[same(i), 'at'], [same(i), 'in']], '“arrive” ile “to” değil, “at” (yer) ya da “in” (şehir, ülke) kullanılır.'); continue; }
    if (['ask', 'tell', 'call'].includes(base(i)) && nx === 'to' && is(i + 2, 'O') && is(i - 1, 'S', 'M', 'NAME') && i > 0) { put('edat', i, i + 2, [[same(i), t(i + 2)]], `“${base(i)}” kelimesinden sonra “to” gelmez.`); continue; }
    if (base(i) === 'say' && ['me', 'him', 'us', 'them'].includes(nx)) { const f = w === 'said' ? 'told' : w === 'says' ? 'tells' : 'tell'; put('kelime', i, i + 1, [[f, nx], [w, 'to', nx]], 'Birine söylemek için “tell” kullanılır: tell me.'); continue; }
    if (w === 'married' && nx === 'with' && is(i + 2, 'O', 'NAME')) { put('edat', i, i + 1, [[same(i), 'to']], '“… ile evli” için “married to” denir.'); continue; }
    if (base(i) === 'depend' && ['of', 'to', 'from'].includes(nx)) { put('edat', i, i + 1, [[same(i), 'on']], '“depend” ile “on” kullanılır.'); continue; }
    if (w === 'afraid' && nx === 'from') { put('edat', i, i + 1, [[w, 'of']], '“korkmak” için “afraid of” denir.'); continue; }
    if (w === 'interested' && ['on', 'with', 'to'].includes(nx) && !is(i + 2, 'V')) { put('edat', i, i + 1, [[w, 'in']], '“ilgilenmek” için “interested in” denir.'); continue; }
    if (['in', 'at', 'on'].includes(w) && ['last', 'next', 'every'].includes(nx) && (TIME_LAST.has(t(i + 2)) || ['day', 'morning', 'evening', 'afternoon'].includes(t(i + 2))) && closes(i + 2)) { put('edat', i, i + 2, [raw(i + 1, i + 2)], `“${nx} ${t(i + 2)}” önüne in / at / on gelmez.`); continue; }
    if (w === 'more' && is(i + 1, 'A') && nx !== 'far' && t(i + 2) === 'from' && isBe(i - 1) && is(i + 3, 'O', 'NAME')) { put('karsilastirma', i, i + 2, [[w, same(i + 1), 'than']], '“-den daha” için “than” kullanılır.'); continue; }
    if (['like', 'love'].includes(base(i)) && verbHere && nx === 'very' && t(i + 2) === 'much' && (is(i + 3, 'U', 'NS', 'NAME', 'O')) && stop(i + 3)) { put('sira', i, i + 3, [[same(i), same(i + 3), 'very', 'much']], '“very much” sevilen şeyden sonra gelir.'); continue; }
    if (i === 0 && !is(1, 'POSS') && isBe(1) && (w === 'weather' || (only(0, 'N', 'V') && !['man', 'mum', 'dad'].includes(w) && !tagsOf(w).has('NAME')))) { put('a-an-eksik', 0, 0, [['the', w], ...(w === 'weather' ? [] : [[vowelSound(w) ? 'an' : 'a', w], ['my', w]])], `Tekil isim tek başına özne olmaz: the ${w}.`); continue; }
    if (PERSON.has(w) && is(i, 'N') && is(i - 1, 'D', 'A') && ['name', 'job', 'house', 'car', 'birthday', 'surname'].includes(nx) && isBe(i + 2)) { put('iyelik', i, i, [[same(i) + "'s"]], '“-in, -nin” anlamı için isme ’s eklenir.'); continue; }
    // zaman edatları
    if (['in', 'at'].includes(w) && is(i + 1, 'DAY') && t(i + 2) !== "'s") { put('edat', i, i + 1, [['on', same(i + 1)]], 'Günlerden önce “on” gelir.'); continue; }
    if (w === 'on' && MONTHS.has(nx) && is(i + 1, 'NAME') && !is(i + 2, 'NUM') && t(i + 2) !== 'the') { put('edat', i, i + 1, [['in', same(i + 1)]], 'Aylardan önce “in” gelir.'); continue; }
    if (w === 'at' && nx === 'the' && ['morning', 'evening', 'afternoon'].includes(t(i + 2)) && !noun(i + 3)) { put('edat', i, i + 2, [['in', 'the', t(i + 2)]], `“${t(i + 2)}” ile “in the” kullanılır.`); continue; }
    if (['in', 'on'].includes(w) && nx === 'night') { put('edat', i, i + 1, [['at', 'night']], '“geceleyin” için “at night” denir.'); continue; }
    if (['in', 'on'].includes(w) && is(i + 1, 'NUM') && t(i + 2) === "o'clock") { put('edat', i, i + 2, [['at', ...raw(i + 1, i + 2)]], 'Saatlerden önce “at” gelir.'); continue; }
    if (w === 'in' && nx === 'home' && closes(i + 1)) { put('edat', i, i + 1, [['at', 'home']], '“evde” için “at home” denir.'); continue; }
    // isim önünde artikel
    if (PLACE_PR.has(w) && only(i + 1, 'N', 'V') && closes(i + 1) && !NO_THE.has(nx) && !['front', 'top', 'side', 'foot', 'page', 'day', 'year', 'week', 'month', 'hour', 'minute', 'fact', 'person', 'card'].includes(nx) && !['by', 'from', 'off'].includes(t(i - 1)) && !is(i + 2, 'NUM') && !(nx === 'table' && w === 'at')) { put('a-an-eksik', i, i + 1, [[w, 'the', same(i + 1)], [w, vowelSound(nx) ? 'an' : 'a', same(i + 1)]], `Tekil sayılabilen isim tek başına kalmaz: ${w} the ${nx}.`); continue; }
    if (['have', 'has', 'had', 'want', 'need', 'buy', 'bought', 'see', 'saw', 'wants', 'needs'].includes(w) && verbHere && only(i + 1, 'N', 'V') && closes(i + 1)) { const art = vowelSound(nx) ? 'an' : 'a'; put('a-an-eksik', i + 1, i + 1, [[art, same(i + 1)], ['the', same(i + 1)]], `Tekil sayılabilen isim tek başına kalmaz: ${art} ${nx}.`); continue; }
    // yaş
    if (['have', 'has'].includes(w) && ['i', 'he', 'she', 'we', 'they', 'you'].includes(t(i - 1)) && is(i + 1, 'NUM')) {
      let j = i + 1; while (is(j + 1, 'NUM')) j++;
      if (['years', 'year'].includes(t(j + 1)) && (t(j + 2) === 'old' || stop(j + 1))) { const b = t(i - 1) === 'i' ? 'am' : ['he', 'she'].includes(t(i - 1)) ? 'is' : 'are'; const e = t(j + 2) === 'old' ? j + 2 : j + 1; put('yas', i - 1, e, [[same(i - 1), b, ...raw(i + 1, j), 'years', 'old'], [same(i - 1), b, ...raw(i + 1, j)]], 'Yaş “have” ile değil am/is/are ile söylenir.'); continue; }
    }
    if (isBe(i) && ['i', 'he', 'she'].includes(t(i - 1)) && is(i + 1, 'NUM')) { let j = i + 1; while (is(j + 1, 'NUM')) j++; if (t(j + 1) === 'years' && stop(j + 1)) { put('yas', j + 1, j + 1, [['years', 'old']], 'Yaş söylerken “years old” denir.'); continue; } }
    // zamirler
    if (OBJECT[w] && w !== 'you' && i > 0 && stop(i) && (is(i - 1, 'PR', 'TO') || (is(i - 1, 'V', 'VZ', 'VD') && !isBe(i - 1) && !is(i - 1, 'X', 'M') && (!noun(i - 1) || is(i - 2, 'S', 'M', 'NOT')))) && !is(i - 1, 'C') && !COMPARATIVES.has(t(i - 2)) && !['than', 'as'].includes(t(i - 1))) { put('zamir', i, i, [[OBJECT[w]]], `Fiilden ve edattan sonra “${w === 'i' ? 'I' : w}” değil “${OBJECT[w]}” gelir.`); continue; }
    if (SUBJECT[w] && (i === 0) && (isBe(1) || is(1, 'VZ', 'M', 'X') || only(1, 'V'))) { put('zamir', 0, 0, [[SUBJECT[w]]], `Özne olarak “${w}” değil “${SUBJECT[w]}” kullanılır.`); continue; }
    if (w === 'their' && isBe(i + 1)) { put('kelime', i, i, [['there']], '“orada / var” anlamı “there” ile yazılır; “their” onların demektir.'); continue; }
    if (w === 'its' && ['a', 'an', 'the', 'my', 'very', 'not'].includes(nx)) { put('kelime', i, i, [["it's"]], '“o …dır” için “it’s” yazılır; “its” onun demektir.'); continue; }
    if (w === 'your' && ['a', 'an', 'the', 'very', 'not', 'welcome'].includes(nx)) { put('kelime', i, i, [["you're"]], '“sen …sin” için “you’re” yazılır; “your” senin demektir.'); continue; }
    if (w === 'form' && isBe(i - 1) && is(i + 1, 'NAME')) { put('yazim', i, i, [['from']], '“-den, -li” anlamındaki kelime “from” diye yazılır.'); continue; }
    // karşılaştırma
    if (w === 'more' && COMPARATIVES.has(nx)) { put('karsilastirma', i, i + 1, [[same(i + 1)]], `“${nx}” zaten “daha …” demektir; “more” gerekmez.`); continue; }
    if (w === 'more' && COMPARE.has(nx) && t(i + 2) === 'than') { put('karsilastirma', i, i + 1, [[COMPARE.get(nx)![0]]], `Kısa sıfatlar -er alır: ${COMPARE.get(nx)![0]}.`); continue; }
    if (w === 'most' && COMPARE.has(nx) && t(i - 1) === 'the') { put('karsilastirma', i, i + 1, [[COMPARE.get(nx)![1]]], `Kısa sıfatlar -est alır: ${COMPARE.get(nx)![1]}.`); continue; }
    if (SUPERLATIVES.has(w) && nx === 'than') { const c = [...COMPARE.values()].find((y) => y[1] === w)!; put('karsilastirma', i, i, [[c[0]]], `“than” ile -er biçimi kullanılır: ${c[0]} than.`); continue; }
    if (is(i, 'A') && nx === 'than' && !COMPARATIVES.has(w) && !['more', 'less', 'other', 'rather', 'better', 'worse', 'different'].includes(w) && !['more', 'less', 'as'].includes(t(i - 1))) { put('karsilastirma', i, i, [COMPARE.has(w) ? [COMPARE.get(w)![0]] : ['more', same(i)]], '“-den daha …” derken sıfat karşılaştırma biçiminde olmalı.'); continue; }
    if (w === 'as' && COMPARATIVES.has(nx) && t(i + 2) === 'as') { const plain = [...COMPARE].find(([, c]) => c[0] === nx)![0]; put('karsilastirma', i + 1, i + 1, [[plain]], `“as … as” arasında sıfat yalın kalır: as ${plain} as.`); continue; }
    if (COMPARATIVES.has(w) && (['from', 'then'].includes(nx) || (nx === 'that' && only(i + 2, 'O'))) && !['better', 'further', 'later'].includes(w) && (isBe(i - 1) || ['much', 'a_lot'].includes(t(i - 1))) && (is(i + 2, 'O', 'NAME', 'D')) && !['the'].includes(t(i + 2))) { put('karsilastirma', i, i + 1, [[same(i), 'than']], '“-den daha” için “than” kullanılır.'); continue; }
  }

  if (is(0, 'X') && is(1, 'S') && is(2, 'M')) put('soru-sirasi', 0, 2, [[t(2), t(1)]], `“${t(2)}” ile soruda do / does gerekmez: ${t(2)} özneden önce gelir.`);
  // ——— soru cümlesinde sıra ———
  if (is(0, 'WH') && s.asks && t(0) !== 'who') {
    const p = ['old', 'much', 'many', 'far', 'long', 'time', 'often'].includes(t(1)) ? 2 : 1;
    const pr = t(p);
    if (['i', 'you', 'he', 'she', 'we', 'they', 'it'].includes(pr)) {
      if (['have', 'has', 'had'].includes(t(p + 1)) && is(MID_ADV.has(t(p + 2)) ? p + 3 : p + 2, 'VN')) put('soru-sirasi', p, p + 1, [[t(p + 1), pr]], `Soruda ${t(p + 1)} özneden önce gelir.`);
      else if (isBe(p + 1)) put('soru-sirasi', p, p + 1, [[t(p + 1), pr]], `Soruda ${t(p + 1)} özneden önce gelir.`);
      else if (is(p + 1, 'M')) put('soru-sirasi', p, p + 1, [[t(p + 1), pr]], `Soruda “${t(p + 1)}” özneden önce gelir.`);
      else if (is(p + 1, 'V') && !is(p + 1, 'VD')) put('soru-sirasi', p, p + 1, [[['he', 'she', 'it'].includes(pr) ? 'does' : 'do', pr, t(p + 1)]], 'Soruda özneden önce do / does gerekir.');
      else if (is(p + 1, 'VZ') && ['he', 'she', 'it'].includes(pr)) put('soru-sirasi', p, p + 1, [['does', pr, base(p + 1)]], 'Soruda özneden önce “does” gelir, fiil yalın kalır.');
      else if (only(p + 1, 'VG', 'U', 'N')) put('soru-sirasi', p, p + 1, [[pr === 'i' ? 'am' : ['he', 'she', 'it'].includes(pr) ? 'is' : 'are', pr, t(p + 1)]], 'Soruda am/is/are eksik ve özneden önce gelir.');
    }
  }
  if (t(0) === 'how' && ['much', 'many'].includes(t(1)) && ['is', 'are'].includes(t(2)) && !(t(1) === 'many' && is(3, 'A', 'ADV', 'VG'))) {
    if (t(1) === 'many') { const c = countOf(3); put('much-many', 0, 2, [['How', 'much', c === 'p' ? 'are' : 'is']], 'Fiyat sorarken “how much” kullanılır.'); }
    else { const c = countOf(3); if (c !== 'x' && (c === 'p') !== (t(2) === 'are')) put('be-uyum', 2, 2, [[c === 'p' ? 'are' : 'is']], c === 'p' ? 'Çoğul isimle “are” kullanılır.' : 'Tekil isimle “is” kullanılır.'); }
  }
  // Is he go? / Are you like …?
  if ((isBe(0) || (is(0, 'WH') && isBe(1))) && (s.asks || is(1, 'S')) && !(is(0, 'WH') && !s.asks)) {
    const b = isBe(0) ? 0 : 1;
    const u = subjAt(b + 1, true);
    if (u && u.sure && u.n !== 'x' && t(b + 1) !== 'there') {
      const past = ['was', 'were'].includes(t(b));
      const want = past ? (u.n === 'p' ? 'were' : 'was') : u.n === 'I' ? 'am' : u.n === 's' ? 'is' : 'are';
      if (t(b) !== want && t(u.e) !== 'and') put('be-uyum', b, b, [[want]], `Bu özneyle “${want}” kullanılır.`);
      else if ((only(u.e, 'V') || (is(u.e, 'V') && !is(u.e, 'A', 'VN') && t(u.e) !== 'like') || (t(u.e) === 'like' && only(u.e + 1, 'U', 'N'))) && ['i', 'you', 'he', 'she', 'we', 'they'].includes(u.pron)) put('be-fiil', b, u.e, [[past ? 'did' : u.n === 's' ? 'does' : 'do', ...raw(u.i, u.e - 1), t(u.e)], ...(t(u.e) === 'like' ? [] : [[t(b), ...raw(u.i, u.e - 1), ing(t(u.e))]])], 'Yalın fiille soru do / does ile kurulur; am/is/are ile fiil -ing alır.');
    }
  }

  // What is you name? → your
  if (isBe(1) && is(0, 'WH') || isBe(0)) {
    const p = isBe(0) ? 1 : 2;
    if (POSSESSIVE[t(p)] && ['name', 'job', 'surname', 'address', 'phone', 'number', 'hobby', 'email', 'age', 'favourite', 'favorite'].includes(t(p + 1))) { hits.length = 0; put('iyelik', p, p, [[POSSESSIVE[t(p)]]], `İsmin önünde “${POSSESSIVE[t(p)]}” kullanılır.`); }
  }

  // ——— şüpheliler: kesin değil, ama "doğru" da denemez ———
  const pastAt = tk.map((_, i) => ['was', 'were', 'did'].includes(t(i)) || (is(i, 'VD') && !is(i, 'V', 'A') && !isBe(i - 1) && !['have', 'has'].includes(t(i - 1))));
  const nowAt = tk.map((_, i) => ['am', 'is', 'are', 'do', 'does'].includes(t(i)) || (is(i - 1, 'S') && !is(i - 2, 'X', 'M') && (is(i, 'V') || is(i, 'VZ')) && !is(i, 'VD')));
  const joint = tk.findIndex((x, i) => ['because', 'so', 'when'].includes(x.t) && i < n - 2 && !is(i + 1, 'A', 'ADV'));
  if (joint >= 0) {
    const comma = joint === 0 ? tk.findIndex((x) => x.stop) + 1 : joint;
    if (comma > 0 && pastAt.some(Boolean) && ((pastAt.slice(0, comma).some(Boolean) && !nowAt.slice(0, comma).some(Boolean) && nowAt.slice(comma).some(Boolean) && !pastAt.slice(comma).some(Boolean)) || (t(joint) === 'when' && nowAt.some(Boolean) && pastAt.some(Boolean)))) doubts.push({ rule: 'zaman', wrong: s.text, right: [], why: 'Cümlenin bir yarısı geçmiş, öbür yarısı geniş zamanda. Aynı olaydan söz ediyorsan ikisi de geçmiş olmalı.' });
  }
  const when = tk.findIndex((x, i) => x.t === 'yesterday' || x.t === 'ago' || (x.t === 'last' && TIME_LAST.has(t(i + 1)) && t(i - 1) !== 'the'));
  if (when > 0 && !hits.length && !pastAt.some(Boolean) && tk.some((x, i) => ['must', 'can', 'will', 'should', 'am', 'is', 'are'].includes(x.t) && is(i, 'M', 'BE')) && !COMPARATIVES.has(t(when - 2)) && !tk.some((x) => ['than', 'have', 'has'].includes(x.t))) doubts.push({ rule: 'zaman', wrong: s.text, right: [], why: 'Geçmişten söz ediyorsun ama fiil geçmiş zamanda görünmüyor.' });
  tk.forEach((x, i) => {
    if (x.t === 'some' && t(i - 2) === 'not' && !s.asks) doubts.push({ rule: 'some-any', wrong: 'some', right: ['any'], why: 'Olumsuz cümlede genellikle “any” kullanılır.' });
    if (x.t === 'any' && !s.asks && !tk.some((y) => ['not', 'never', 'if', 'without', 'hardly'].includes(y.t))) doubts.push({ rule: 'some-any', wrong: 'any', right: ['some'], why: 'Olumlu cümlede genellikle “some” kullanılır.' });
    if (COMPARATIVES.has(x.t) && t(i - 1) === 'the' && is(i + 1, 'N') && ['of', 'in'].includes(t(i + 2))) doubts.push({ rule: 'karsilastirma', wrong: `the ${x.t}`, right: [], why: '“En …” demek istediysen -est ya da “the most” gerekir.' });
    if (SAME_PAST.has(x.t) && is(i, 'V') && i > 0 && is(i - 1, 'N', 'U') && !is(i - 1, 'NS') && tk.some((y, j) => ['today', 'now', 'every', 'always', 'usually'].includes(y.t) && j !== i)) doubts.push({ rule: 's-eki', wrong: `${t(i - 1)} ${x.t}`, right: [`${t(i - 1)} ${third(x.t)}`], why: 'Geniş zamansa fiile -s gelir.' });
    if (x.t === 'in' && is(i + 1, 'NUM') && stop(i + 1) && !/^\d{4}$/.test(t(i + 1))) doubts.push({ rule: 'edat', wrong: `in ${t(i + 1)}`, right: [`at ${t(i + 1)}`], why: 'Saatten söz ediyorsan “at” kullanılır.' });
  });
  if (is(0, 'X') && is(1, 'S') && t(2) === 'be') doubts.push({ rule: 'do-be', wrong: raw(0, 2).join(' '), right: [], why: '“be” ile soru genellikle am/is/are ya da will ile kurulur.' });

  // ——— özne eksik ———
  if (!s.asks && n > 1) {
    const all = (v: string[], forms: string[]) => forms.map((f) => [f, ...v]);
    const because = tk.findIndex((x, i) => x.t === 'because' && (isBe(i + 1) || only(i + 1, 'VZ')));
    const nx = t(1) === 'not' ? 2 : 1;
    const thin = is(nx, 'VG') || is(nx, 'A') && !(noun(nx + 1)) || is(nx, 'VN') || ['very', 'so', 'really'].includes(t(nx)) || (['a', 'an'].includes(t(nx)) && stop(is(nx + 1, 'A') ? nx + 2 : nx + 1)) || (['from', 'in', 'at'].includes(t(nx)));
    if (isBe(0) && thin) put('ozne-eksik', 0, 0, all([t(0)], { am: ['I'], is: ['It', 'He', 'She'], are: ['They', 'We', 'You'], was: ['It', 'I', 'He', 'She'], were: ['They', 'We', 'You'] }[t(0)]!), 'İngilizcede özne söylenmeden cümle kurulmaz; kim ya da ne olduğunu yaz.');
    else if (only(0, 'VZ') && t(0) !== 'does' && !is(1, 'M', 'BE') && !['have', 'had'].includes(t(1))) put('ozne-eksik', 0, 0, all([t(0)], ['He', 'She', 'It']), 'İngilizcede özne söylenmeden cümle kurulmaz: He / She …');
    else if (is(0, 'VD') && !is(0, 'VN', 'V', 'A') && !noun(0) && !isBe(0) && t(0) !== 'did') put('ozne-eksik', 0, 0, all([t(0)], ['I', 'He', 'She', 'We', 'They']), 'İngilizcede özne söylenmeden cümle kurulmaz: I / He / She …');
    else if (because >= 0) put('ozne-eksik', because, because + 1, (/^(ill|sick|tired|hungry|thirsty|late|busy|sad|happy|angry|bored|afraid)$/.test(t(because + 2)) && tk.some((x) => x.t === 'i') ? t(because + 1) === 'was' ? ['I', 'he', 'she', 'it'] : ['he', 'she', 'it'] : ['it', 'he', 'she']).map((f) => [t(because), f, t(because + 1)]), '“because” sonrasında da özne gerekir.');
    else if (is(0, 'V') && !noun(0) && !is(0, 'M', 'BE', 'A') && t(0) !== 'let') doubts.push({ rule: 'emir', wrong: tk[0].raw, right: [`I ${t(0)}`], why: 'Özne yok. Emir ya da rica cümlesiyse doğru; kendinden söz ediyorsan başına “I” yaz.' });
    if (!tk.some((x, i) => finite(i) || is(i, 'V') || x.t === "'s") && !/!$/.test(s.text) && n > 2 && !hits.length) doubts.push({ rule: 'fiil-yok', wrong: s.text, right: [], why: 'Bu cümlede fiil bulamadım. Her İngilizce cümlede bir fiil (is, are, have, go …) olur.' });
  }
  return { hits, doubts };
}

/** Büyük harf, nokta ve kesme işareti uyarıları. Bunlar yanlış sayılmaz. */
export function findNotes(s: Sent): { rule: string; wrong: string; right: string; why: string; at: number }[] {
  const out: ReturnType<typeof findNotes> = [];
  const first = s.chunks.find((c) => c.core);
  if (first && /^\p{Ll}/u.test(first.core) && !/^[iı]('|’|$)/.test(first.core)) out.push({ rule: 'buyuk-harf', wrong: first.core, right: first.core[0].toLocaleUpperCase('en') + first.core.slice(1), why: 'Cümle büyük harfle başlar.', at: s.chunks.indexOf(first) });
  s.chunks.forEach((c, i) => {
    const w = lower(c.core).replace(/ı/g, 'i');
    if (/^[iı](['’].*)?$/.test(c.core)) out.push({ rule: 'buyuk-harf', wrong: c.core, right: 'I' + c.core.slice(1), why: '“I” (ben) her zaman büyük yazılır.', at: i });
    else if (NO_APOS[w]) out.push({ rule: 'kesme', wrong: c.core, right: i === 0 ? NO_APOS[w][0].toUpperCase() + NO_APOS[w].slice(1) : NO_APOS[w], why: 'Kısaltmada kesme işareti (’) gerekir.', at: i });
    else if (c.core && i > 0 && /^\p{Ll}/u.test(c.core)) {
      const b = lower(c.core).replace(/['’]s$/, '');
      const clash = known(b) && !DAYS.has(b) && !NATIONS.has(b) && [...tagsOf(b)].some((g) => !['NAME', 'DAY'].includes(g));
      if (!clash && (DAYS.has(b) || DAYS.has(b.replace(/s$/, '')) || MONTHS.has(b) || PLACES.has(b) || NAMES.has(b)) || (NATIONS.has(b) && b !== 'polish')) out.push({ rule: 'buyuk-harf', wrong: c.core, right: c.core[0].toLocaleUpperCase(/^i/.test(c.core) ? 'en' : 'tr') + c.core.slice(1), why: 'Kişi, yer, gün, ay ve dil adları büyük harfle yazılır.', at: i });
    }
  });
  const end = s.text.trim().replace(/["”)]+$/, '');
  const tk = s.toks;
  const ask = tk.length > 1 && ((tk[0].tags.has('WH') && (tk[1].tags.has('BE') || tk[1].tags.has('X') || tk[1].tags.has('M'))) || ((tk[0].tags.has('BE') || tk[0].tags.has('X') || tk[0].tags.has('M')) && tk[1].tags.has('S')));
  if (!/[.!?…]$/.test(end) || (ask && /[^.]\.$/.test(end))) {
    out.push({ rule: 'nokta', wrong: s.bare.at(-1) || s.text, right: (s.bare.at(-1) || s.text) + (ask ? '?' : '.'), why: ask ? 'Soru cümlesinin sonuna soru işareti konur.' : 'Cümlenin sonuna nokta konur.', at: -1 });
  }
  return out;
}
