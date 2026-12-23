/** Küçük dil bilgisi: basit İngilizce cümlelerin yapısını tanır.
    Tanıyamadığı cümle yanlış demek değildir; o cümle için "emin değilim" denir. */
import { BASE as bases, COMPARATIVES, DAYS, MID_ADV, MONTHS, PERSON, SING, SUPERLATIVES, type Tag } from './lexicon.ts';
import type { Tok } from './tokens.ts';

export type Num = 'I' | 's' | 'p' | 'x';
interface Np { e: number; n: Num }
const set = (s: string) => new Set(s.split(' '));
const TIME = set('day week month year night morning evening afternoon weekend summer winter spring autumn time minute hour days weeks months years hours minutes times noon midnight');
const COPULA = set('be look feel get become taste smell sound turn stay keep seem go');
const NO_OBJ = set('go come arrive sleep live listen wait look talk smile laugh happen fall work sit stand belong depend agree apologise cry swim rain snow travel faint recover');
const TWO = set('give send tell show buy bring teach ask lend call make cook write read pay sell offer pass cost get find name wish keep paint leave offer promise lend refuse deny win');
const ING = set('like love enjoy hate start finish stop go begin keep mind prefer practise practice miss suggest dislike continue remember avoid spend see hear watch regret deny admit recommend imagine');
const SAY = set('think know say hope believe promise tell feel understand remember forget guess hear mean see suppose worry show explain ask decide learn find wish claim admit deny announce mention warn remind assume realise realize notice discover regret suggest confirm inform imagine predict wonder');
const DOER = set('help let make see hear watch');
const DEG = set('very so too really quite pretty much a_lot more most less least always just only still not already even almost enough completely extremely');
/** Tek başına, fiilden ya da sıfattan sonra gelmeyen zarflar ("good very", "busy always") */
const NOT_LAST = set('very quite so most least always never also even just almost certainly hardly');
/** Başka bir ismin önünde sıfat gibi kullanılabilen isimler ("bus stop", "chocolate cake") */
const MOD = set(`bus train taxi car bike school office hospital hotel kitchen bedroom bathroom garden summer winter spring autumn chocolate tomato chicken fish orange apple lemon football tennis basketball computer phone tv music birthday bank cash coffee tea police street
city town family water wine beer vegetable fruit science history english math maths bed table desk window door wall plastic paper gold silver glass wool cotton leather stone baby toy traffic road mountain sea beach river lake village farm shop shopping swimming cooking living sleeping
credit ticket plane flight airport passport job work weekend monday friday saturday sunday morning evening night day world email pocket hand head tooth sun weather news language uniform onion potato rice milk ice cheese ham egg dog cat horse customer safety power sales project department ear nut house owner blood travel insurance customer lift report washing alarm dentist family side toilet business company phone exam test video film cinema theatre art
credit identity id sore cash card fire tram metro ferry boat camp picnic mobile front back side sports battery`);
const FRONT = set('yes no hello hi okay ok well please sorry thanks then and but so also first now oh hey however therefore moreover furthermore otherwise nevertheless unfortunately luckily actually');
const COLLECTIVE = set('family team police class staff group fish sheep species');
const ORDINAL = set('first second third last other same');
const WHICH: Record<string, Tag[]> = { this: ['N', 'U'], that: ['N', 'U'], these: ['NS'], those: ['NS'], every: ['N'], each: ['N'], another: ['N'], a: ['N'], an: ['N'], many: ['NS'], few: ['NS'], several: ['NS'], both: ['NS'], much: ['U'], little: ['U'], neither: ['N'], either: ['N'], some: ['NS', 'U'], any: ['NS', 'U', 'N'], enough: ['NS', 'U'], more: ['NS', 'U'], most: ['NS', 'U'], all: ['NS', 'U'] };

export function grammatical(tk: Tok[], asks: boolean, imperative: boolean): boolean {
  const n = tk.length;
  const is = (i: number, g: Tag) => i >= 0 && i < n && tk[i].tags.has(g);
  const t = (i: number) => (i < n ? tk[i].t : '');
  const memo = new Map<string, unknown>();
  const once = <R,>(key: string, zero: R, f: () => R): R => { if (memo.has(key)) return memo.get(key) as R; memo.set(key, zero); const r = f(); memo.set(key, r); return r; };
  const uniq = (a: number[]) => [...new Set(a)];
  const flat = (a: number[], f: (i: number) => number[]) => uniq(a.flatMap(f));

  /** (sıfat)* isim+ ; `want`: belirleyicinin istediği tür */
  const nominal = (i: number, want: Tag[]): Np[] => {
    const out: Np[] = [];
    const nouns = (j: number) => {
      if (['N', 'U', 'NS'].some((g) => is(j, g as Tag))) {
        for (const g of want) if (is(j, g)) out.push({ e: j + 1, n: COLLECTIVE.has(t(j)) ? 'x' : g === 'NS' ? 'p' : 's' });
        if (!tk[j].stop && (is(j, 'N') || is(j, 'U')) && MOD.has(t(j)) && !(TIME.has(t(j + 1)) && !DAYS.has(t(j)) && !['summer', 'winter', 'spring', 'autumn', 'weekend'].includes(t(j)))) nouns(j + 1);
      }
      if (is(j, 'NAME') && is(j + 1, 'N')) nouns(j + 1);
    };
    const adjs = (j: number, d: number) => {
      nouns(j);
      if (d > 4) return;
      if (DEG.has(t(j)) && is(j + 1, 'A')) adjs(j + 1, d + 1);
      if (is(j, 'A') || (is(j, 'VG') && is(j + 1, 'N')) || (is(j, 'NUM') && t(j + 1) !== 'of')) { adjs(j + 1, d + 1); if (t(j + 1) === 'and' && is(j + 2, 'A')) adjs(j + 2, d + 1); }
      if (want.includes('N') && is(j, 'A') && t(j + 1) === 'one') out.push({ e: j + 2, n: 's' });
      if (is(j, 'A') && t(j + 1) === 'ones') out.push({ e: j + 2, n: 'p' });
    };
    adjs(i, 0);
    return out;
  };
  const core = (i: number, role: 'S' | 'O'): Np[] => once(`c${i}${role}`, [], () => {
    const out: Np[] = [];
    const w = t(i);
    if (is(i, role)) out.push({ e: i + 1, n: w === 'i' ? 'I' : ['he', 'she', 'it', 'her', 'him'].includes(w) ? 's' : 'p' });
    if (is(i, 'O') && role === 'S' && ['mine', 'yours', 'hers', 'ours', 'theirs'].includes(w)) out.push({ e: i + 1, n: 'x' });
    if (['today', 'yesterday', 'tomorrow'].includes(w) && role === 'S') out.push({ e: i + 1, n: 's' });
    if (['the', 'my'].includes(w)) { const sup = SUPERLATIVES.has(t(i + 1)) ? i + 2 : t(i + 1) === 'most' && is(i + 2, 'A') ? i + 3 : ORDINAL.has(t(i + 1)) ? i + 2 : 0; if (sup) out.push({ e: sup, n: 'x' }); }
    if (['gate', 'room', 'number', 'bus', 'flight', 'platform', 'page', 'line'].includes(w) && is(i + 1, 'NUM')) out.push({ e: i + 2, n: 's' });
    if (is(i, 'PRON')) out.push({ e: i + 1, n: ['these', 'those', 'many', 'both', 'ones'].includes(w) ? 'p' : ['some', 'any', 'all', 'half', 'more', 'much', 'enough'].includes(w) ? 'x' : 's' });
    if (is(i, 'NAME')) { let j = i + 1; while (is(j, 'NAME') && !tk[j - 1].stop && !DAYS.has(t(j))) j++; out.push({ e: j, n: 's' }); if (j > i + 1) out.push({ e: i + 1, n: 's' }); }
    if (['so', 'too', 'very'].includes(w) && ['much', 'many', 'little', 'few'].includes(t(i + 1))) out.push(...core(i + 1, role));
    if (is(i, 'D')) {
      const want = WHICH[w] ?? (w === 'what' ? [] : ['N', 'NS', 'U']);
      if (want.length) out.push(...nominal(i + 1, want));
      if ((w === 'a' && t(i + 1) === 'few')) { out.push(...nominal(i + 2, ['NS'])); out.push({ e: i + 2, n: 'p' }); }
      if ((w === 'a' && t(i + 1) === 'little')) out.push(...nominal(i + 2, ['U']));
      if (w === 'a' && t(i + 1) === 'lot') { if (t(i + 2) === 'of') out.push(...core(i + 3, role)); out.push({ e: i + 2, n: 'x' }); }
      if (['all', 'both'].includes(w) && is(i + 1, 'D')) out.push(...nominal(i + 2, ['NS', 'U', 'N']));
      if (['this', 'the', 'my', 'every'].includes(w) && is(i + 1, 'NUM')) out.push(...nominal(i + 2, ['NS']));
    }
    if (is(i, 'NUM')) {
      let j = i; while (is(j, 'NUM')) j++;
      out.push(...nominal(j, t(j - 1) === 'one' && j === i + 1 ? ['N'] : ['NS']), { e: j, n: 'x' });
      if (['1'].includes(w)) out.push(...nominal(j, ['N']));
    }
    if (w === 'one' && t(i + 1) === 'of') out.push(...core(i + 2, role).filter((x) => x.n === 'p').map((x) => ({ e: x.e, n: 's' as Num })));
    if (['some', 'many', 'all', 'most', 'both'].includes(w) && t(i + 1) === 'of') out.push(...core(i + 2, role).map((x) => ({ e: x.e, n: 'p' as Num })));
    if (!is(i, 'D') || ['english'].includes(w)) out.push(...nominal(i, ['NS', 'U']));
    if (is(i, 'VG')) out.push(...verbTail(i).map((e) => ({ e, n: 's' as Num })));
    // Sahiplik: "my brother's car", "Ali's"
    for (const x of [...out]) if (is(x.e, 'POSS')) { out.push(...nominal(x.e + 1, ['N', 'NS', 'U']), ...(x.e + 1 >= n || is(x.e + 1, 'BE') ? [{ e: x.e + 1, n: 'x' as Num }] : [])); for (const y of [...out]) if (y.e > x.e + 1 && is(y.e, 'POSS')) out.push(...nominal(y.e + 1, ['N', 'NS', 'U'])); }
    return out.filter((x) => x.e <= n);
  });
  const np = (i: number, role: 'S' | 'O'): Np[] => once(`n${i}${role}`, [], () => {
    let out = [...core(i, role)];
    // of / with / in … ile genişleme ve "who …"
    for (const x of [...out]) if (!tk[x.e - 1].stop) {
      if (is(x.e, 'PR') || t(x.e) === 'to') out.push(...pp(x.e).map((e) => ({ e, n: x.n })));
      const thing = !is(x.e - 1, 'O') && !is(x.e - 1, 'S') && (is(x.e - 1, 'N') || is(x.e - 1, 'NS') || is(x.e - 1, 'U') || is(x.e - 1, 'PRON') || is(x.e - 1, 'NAME') || SUPERLATIVES.has(t(x.e - 1)));
      if (thing && ['who', 'that', 'which'].includes(t(x.e))) out.push(...vp(x.e + 1, x.n).map((e) => ({ e, n: x.n })));
      if (thing) for (const j of ['who', 'that', 'which'].includes(t(x.e)) ? [x.e + 1] : is(x.e, 'S') || (is(x.e, 'D') && ['my', 'our', 'his', 'her', 'their', 'your'].includes(t(x.e))) ? [x.e] : []) for (const y of core(j, 'S')) out.push(...relative(y.e, y.n).map((e) => ({ e, n: x.n })));
      if (thing && t(x.e) === 'where') for (const y of core(x.e + 1, 'S')) out.push(...vp(y.e, y.n).map((e) => ({ e, n: x.n })));
    }
    for (const x of [...out]) {
      if (['and', 'or'].includes(t(x.e))) out.push(...np(x.e + 1, role).map((y) => ({ e: y.e, n: 'p' as Num })));
      else if (tk[x.e - 1].stop && x.e < n) for (const y of np(x.e, role)) if (y.n === 'p') out.push({ e: y.e, n: 'p' });
    }
    const seen = new Set<string>();
    out = out.filter((x) => { const k = x.e + x.n; return seen.has(k) ? false : (seen.add(k), true); });
    return out;
  });
  const ends = (a: Np[]) => uniq(a.map((x) => x.e));

  const time = (i: number): number[] => {
    const out: number[] = [];
    if (['every', 'last', 'next', 'this', 'that', 'all', 'one', 'each', 'three', 'two', 'twice', 'once', 'many', 'both', 'several'].includes(t(i))) {
      if (TIME.has(t(i + 1)) || is(i + 1, 'DAY')) out.push(i + 2);
      if (t(i) === 'all' && t(i + 1) === 'the' && t(i + 2) === 'time') out.push(i + 3);
      if (t(i) === 'all' && TIME.has(t(i + 1))) out.push(i + 2);
      if (is(i + 1, 'DAY') && TIME.has(t(i + 2))) out.push(i + 3);
    }
    if (is(i, 'DAY') || ['tomorrow', 'yesterday'].includes(t(i))) { out.push(i + 1); if (TIME.has(t(i + 1))) out.push(i + 2); }
    if (is(i, 'NUM') || ['a', 'an'].includes(t(i))) { let j = i + 1; while (is(j, 'NUM') || is(j, 'A') && j === i + 1) j++; if (TIME.has(t(j)) && ['ago', 'later'].includes(t(j + 1))) out.push(j + 2); if (TIME.has(t(j))) out.push(j + 1); if (t(j) === "o'clock") out.push(j + 1); }
    if (['once', 'twice'].includes(t(i)) && ['a', 'every'].includes(t(i + 1)) && TIME.has(t(i + 2))) out.push(i + 3);
    if (t(i) === 'the' && t(i + 1) === 'day') out.push(i + 2);
    return out;
  };
  const clock = (i: number): number[] => {
    const out: number[] = [];
    let j = i;
    if (['a', 'half', 'quarter'].includes(t(j))) { if (t(j) === 'a') j++; j++; if (['past', 'to'].includes(t(j)) && is(j + 1, 'NUM')) out.push(j + 2); return out; }
    while (is(j, 'NUM')) j++;
    if (j === i) return out;
    if (MONTHS.has(t(j))) out.push(j + 1, ...(is(j + 1, 'NUM') ? [j + 2] : []));
    if (['past', 'to'].includes(t(j)) && is(j + 1, 'NUM')) out.push(j + 2);
    out.push(j);
    if (["o'clock", 'a.m', 'p.m', 'am', 'pm'].includes(t(j))) out.push(j + 1);
    return flat(out, (e) => [e, ...(t(e) === 'in' ? pp(e) : [])]);
  };
  const PAIRS = ['next to', 'in front of', 'out of', 'because of', 'far from', 'close to', 'instead of', 'on top of', 'in the middle of', 'at the end of', 'near to', 'up to', 'in spite of', 'according to', 'instead of', 'as well as'];
  const IDIOM = ['on foot', 'on time', 'in front', 'at first', 'at last', 'in time', 'for example', 'for ever', 'at least', 'of course', 'at once', 'on business', 'in general', 'in person', 'at night', 'at noon', 'in bed', 'on holiday', 'at sea', 'by the way', 'in the end', 'by heart', 'on sale', 'next door', 'at all', 'in total', 'in addition', 'as a result', 'on the other hand', 'on the one hand', 'at the moment', 'at first', 'at least', 'in advance', 'in fact', 'at work', 'in case', 'in secret', 'in sales', 'for free', 'by hand', 'in danger', 'in pain'];
  const phrase = (i: number, p: string) => p.split(' ').every((w, k) => t(i + k) === w);
  const pp = (i: number): number[] => once(`p${i}`, [], () => {
    const out: number[] = [];
    for (const p of IDIOM) if (phrase(i, p)) out.push(i + p.split(' ').length);
    for (const p of PAIRS) if (phrase(i, p)) out.push(...ends(np(i + p.split(' ').length, 'O')));
    if ((!is(i, 'PR') && t(i) !== 'to') || t(i) === 'than') return out;
    const j = i + 1;
    out.push(...ends(np(j, 'O')), ...clock(j), ...(['last', 'next', 'every'].includes(t(j)) && !['for', 'since', 'until', 'from', 'before', 'after', 'than'].includes(t(i)) ? [] : time(j)));
    if (t(i) === 'by' && is(j, 'N')) out.push(j + 1);
    if (is(j, 'VG')) out.push(...verbTail(j));
    if (['here', 'there', 'home', 'abroad', 'now', 'upstairs', 'downstairs'].includes(t(j)) && t(i) !== 'to') out.push(j + 1);
    if (is(j, 'PR') && ['from', 'out', 'up', 'down'].includes(t(i))) out.push(...pp(j));
    return uniq(out);
  });
  const ap = (i: number): number[] => once(`a${i}`, [], () => {
    const out: number[] = [];
    let s = [i];
    if (t(i) === 'a' && ['bit', 'little', 'lot'].includes(t(i + 1))) s.push(i + 2);
    for (let j = i; DEG.has(t(j)); j++) s.push(j + 1);
    s = uniq(s);
    for (const j of s) {
      if (!is(j, 'A') || ['more', 'most', 'last', 'next', 'first'].includes(t(j)) && !is(j + 1, 'A') && j === i && !DEG.has(t(j))) continue;
      if (['more', 'most'].includes(t(j)) || (['last', 'next', 'first'].includes(t(j)) && TIME.has(t(j + 1)))) continue;
      const e = t(j + 1) === 'enough' ? [j + 1, j + 2] : [j + 1];
      const cmp = COMPARATIVES.has(t(j)) || t(j - 1) === 'more' || t(j - 1) === 'less';
      out.push(...e);
      if (cmp && t(j + 1) === 'than') out.push(...ends(np(j + 2, 'O')), ...ends(np(j + 2, 'S')), ...flat(ends(np(j + 2, 'S')), (x) => (is(x, 'BE') || is(x, 'X') || is(x, 'M') ? [x + 1] : [])), ...pp(j + 2));
    }
    if (t(i) === 'as' && is(i + 1, 'A') && t(i + 2) === 'as') out.push(...ends(np(i + 3, 'O')), ...ends(np(i + 3, 'S')));
    if (is(i, 'NUM')) { let j = i; while (is(j, 'NUM')) j++; if (['years', 'year', 'months', 'metres', 'meters'].includes(t(j)) && ['old', 'tall', 'long', 'high'].includes(t(j + 1))) out.push(j + 2); }
    for (const e of [...out]) if (['and', 'but', 'or'].includes(t(e)) || (e > i && tk[e - 1].stop)) out.push(...ap(['and', 'but', 'or'].includes(t(e)) ? e + 1 : e));
    return uniq(out);
  });
  const mids = (i: number) => { const o = [i]; while (MID_ADV.has(t(o.at(-1)!)) || t(o.at(-1)!) === 'both' || t(o.at(-1)!) === 'all') o.push(o.at(-1)! + 1); return o; };
  const notMids = (i: number) => mids(t(i) === 'not' ? i + 1 : i);

  /** Fiilden sonra gelebilen parçalar */
  const tail = (verb: string, i: number, flags: { be?: boolean; gap?: boolean } = {}): number[] => once(`t${verb}${i}${flags.be ? 'b' : ''}${flags.gap ? 'g' : ''}`, [], () => {
    const seen = new Set<string>(), seen2 = new Set<string>(); const out: number[] = [];
    const max = NO_OBJ.has(verb) ? 0 : TWO.has(verb) ? 2 : 1;
    const human = (a: number, b: number) => { for (let k = a; k < b; k++) if (is(k, 'O') || is(k, 'NAME') || PERSON.has(t(k)) || PERSON.has(SING.get(t(k)) ?? '')) return true; return false; };
    const particle = (j: number) => { for (let k = i; k < j; k++) if (!['up', 'off', 'on', 'back', 'out', 'down', 'away', 'over', 'not', 'really', 'only', 'also', 'still', 'just', 'always', 'usually', 'often', 'never', 'sometimes', 'now'].includes(t(k))) return false; return true; };
    const walk = (j: number, nps: number, main: boolean, from = i) => {
      const k = `${j},${nps},${main}`; if (seen.has(k)) return; seen.add(k);
      if (!flags.be || main || flags.gap) out.push(j);
      if (j >= n) return;
      const cut = j > i && tk[j - 1].stop;
      if ((nps < max && (nps === 0 || seen2.has(`${from}-${j}`))) || (flags.be && !main)) if (nps === 0 ? particle(j) || (flags.be && !main) : human(from, j) || ['make', 'paint', 'name', 'call', 'cost'].includes(verb)) for (const e of ends(np(j, 'O'))) { seen2.add(`${j}-${e}`); walk(e, nps + 1, true, j); }
      if (cut && ['please', 'too', 'then', 'now', 'today', 'thanks'].includes(t(j))) { walk(j + 1, nps, main); return; }
      if (cut && is(j, 'NAME') && j + 1 === n) { out.push(n); return; }
      if (nps && cut) return;
      for (const e of pp(j)) walk(e, nps, true);
      for (const e of time(j)) walk(e, nps, main);
      if (is(j, 'ADV') && !NOT_LAST.has(t(j)) && !(tk[j].tags.has('C') && !['then', 'so'].includes(t(j)))) walk(j + 1, nps, main || ['here', 'there', 'home', 'out', 'away', 'back', 'upstairs', 'downstairs', 'abroad', 'online', 'over', 'on', 'off', 'up', 'inside', 'outside', 'together'].includes(t(j)));
      if (DEG.has(t(j)) && is(j + 1, 'ADV')) walk(j + 2, nps, main);
      if (phrase(j, 'a lot') || phrase(j, 'a bit') || phrase(j, 'a little')) walk(j + 2, nps, main);
      if (t(j) === 'as' && is(j + 1, 'ADV') && t(j + 2) === 'as') for (const e of ends(np(j + 3, 'O'))) walk(e, nps, main);
      if (is(j, 'ADV') && COMPARATIVES.has(t(j)) && t(j + 1) === 'than') for (const e of ends(np(j + 2, 'O'))) walk(e, nps, main);
      if (t(j) === 'to' || (t(j) === 'not' && t(j + 1) === 'to')) for (const e of vbase(j + (t(j) === 'not' ? 2 : 1))) walk(e, nps, true);
      if ((ING.has(verb) || (flags.be && !main)) && is(j, 'VG')) for (const e of verbTail(j)) walk(e, nps, true);
      if (((COPULA.has(verb) && nps === 0) || (['make', 'keep', 'find', 'leave', 'paint'].includes(verb) && nps === 1)) && !(flags.be && main)) for (const e of ap(j)) walk(e, nps, true);
      if (flags.be && !main && is(j, 'VN')) for (const e of tail('go', j + 1)) walk(e, nps, true);
      if (flags.be && !main && clock(j).length) for (const e of clock(j)) walk(e, nps, true);
      if (DOER.has(verb) && nps === 1) for (const e of vbase(j)) walk(e, 2, true);
      // "have the house painted"
      if (['have', 'get', 'want', 'need'].includes(verb) && nps === 1 && is(j, 'VN')) for (const e of tail('go', j + 1)) walk(e, 2, true);
      if (SAY.has(verb)) {
        for (const e of clause(t(j) === 'that' ? j + 1 : j)) walk(e, 9, true);
        if (is(j, 'WH') || t(j) === 'if' || t(j) === 'whether') { for (const e of clause(j + 1)) walk(e, 9, true); if (t(j + 1) === 'to') for (const e of vbase(j + 2)) walk(e, 9, true); if (['who', 'what'].includes(t(j))) for (const e of vp(j + 1, 's')) walk(e, 9, true); }
      }
      if (flags.gap && is(j, 'PR')) walk(j + 1, nps, true);
    };
    walk(i, 0, false);
    return uniq(out);
  });
  const joined = (e: number[], again: (i: number) => number[]) => uniq([...e, ...flat(e, (x) => (['and', 'or', 'but'].includes(t(x)) ? flat(mids(t(x + 1) === 'then' ? x + 2 : x + 1), again) : x > 0 && x < n && tk[x - 1].stop ? again(x) : []))]);
  const verbTail = (i: number): number[] => once(`g${i}`, [], () => (is(i, 'VG') ? joined(tail(baseOf(i), i + 1, { be: t(i) === 'being' }), verbTail) : []));
  const vbase = (i: number): number[] => once(`v${i}`, [], () => {
    const m = mids(i);
    return joined(flat(m, (j) => (t(j) === 'be' ? tail('be', j + 1, { be: true }) : is(j, 'V') ? uniq([...tail(t(j), j + 1), ...(t(j) === 'have' ? flat(notMids(j + 1), (k) => (is(k, 'VN') ? [...tail(baseOf(k), k + 1), ...(t(k) === 'been' ? tail('be', k + 1, { be: true }) : [])] : [])) : [])]) : [])), vbase);
  });
  const baseOf = (i: number) => bases.get(t(i)) ?? t(i);
  const beOk = (w: string, u: Num) => (u === 'I' ? w === 'am' || w === 'was' : u === 's' ? w === 'is' || w === 'was' : u === 'p' ? w === 'are' || w === 'were' : w !== 'am');
  const vp = (i: number, u: Num): number[] => once(`f${i}${u}`, [], () => {
    const out: number[] = [];
    // "She's got / She's finished": is değil has
    if (t(i) === 'is' && i < n && tk[i].short && u === 's' && is(i + 1, 'VN')) out.push(...tail(t(i + 1) === 'got' ? 'have' : baseOf(i + 1), i + 2));
    for (const j of mids(i)) {
      if (is(j, 'BE') && t(j) !== "'s" && beOk(t(j), u)) out.push(...flat(notMids(j + 1), (k) => tail('be', k, { be: true })));
      if (is(j, 'X') && t(j + 1) === 'not' && (t(j) === 'did' || u === 'x' || (t(j) === 'does') === (u === 's'))) out.push(...vbase(j + 2));
      if (is(j, 'M')) out.push(...flat(notMids(j + 1), vbase));
      const fin = is(j, 'VD') || (is(j, 'V') && t(j) !== 'be' && u !== 's') || (is(j, 'VZ') && (u === 's' || u === 'x')) || (t(j) === 'do' && u !== 's') || (t(j) === 'does' && (u === 's' || u === 'x')) || t(j) === 'did';
      if (fin) {
        out.push(...tail(baseOf(j), j + 1));
        if (['have', 'has', 'had'].includes(t(j))) for (const k of notMids(j + 1)) if (is(k, 'VN')) out.push(...tail(t(k) === 'been' ? 'be' : baseOf(k), k + 1, { be: t(k) === 'been' }), ...tail(t(k) === 'got' ? 'have' : baseOf(k), k + 1));
      }
    }
    return joined(uniq(out), (x) => vp(x, u));
  });
  /** Nesnesi öne alınmış ilgi cümlesi: "the soup (that) I ordered" */
  const relative = (i: number, u: Num): number[] => once(`r${i}${u}`, [], () => vp(i, u).flatMap((e) => (is(e, 'PR') ? [e, e + 1] : [e])));
  const intro = (i: number): number[] => {
    const seen = new Set([i]); const q = [i];
    while (q.length) { const j = q.pop()!; if (j - i > 14) continue; const next = [...pp(j), ...time(j), ...((is(j, 'ADV') && !NOT_LAST.has(t(j)) && !['there', 'here', 'home', 'well', 'much', 'more'].includes(t(j))) || FRONT.has(t(j)) ? [j + 1] : []), ...(phrase(j, 'thank you') ? [j + 2] : [])]; for (const e of next) if (!seen.has(e) && e < n) { seen.add(e); q.push(e); } }
    return [...seen];
  };
  const single = (i: number): number[] => once(`s${i}`, [], () => {
    const out: number[] = [];
    for (const j of [...intro(i), ...(i === 0 && FRONT.has(t(0)) && is(1, 'NAME') ? intro(2) : [])]) {
      for (const x of np(j, 'S')) out.push(...vp(x.e, x.n));
      if (t(j) === 'there' && ['used', 'has', 'have', 'had'].includes(t(j + 1))) { const h = t(j + 1) === 'used' ? (t(j + 2) === 'to' && t(j + 3) === 'be' ? j + 4 : 0) : (() => { const k = notMids(j + 2).at(-1)!; return t(k) === 'been' ? k + 1 : 0; })(); if (h) for (const x of np(h, 'O')) out.push(...tail('go', x.e)); }
      if (t(j) === 'there') for (const b of [j + 1, ...(is(j + 1, 'M') ? [j + 2 + +(t(j + 2) === 'not')] : [])]) if (is(b, 'BE') || t(b) === 'be') {
        const s = t(b + 1) === 'not' ? b + 2 : b + 1;
        for (const x of np(s, 'O')) if (t(b) === 'be' || x.n === 'x' || t(b) === (x.n === 'p' ? 'are' : 'is') || t(b) === (x.n === 'p' ? 'were' : 'was') || ['a', 'an'].includes(t(s)) && ['is', 'was'].includes(t(b))) out.push(...tail('go', x.e), ...(is(x.e, 'VG') ? verbTail(x.e) : []));
      }
      if (t(j) === 'here' && is(j + 1, 'BE')) out.push(...ends(np(j + 2, 'S')));
      if (imperative) out.push(...vbase(j), ...(t(j) === 'do' && t(j + 1) === 'not' ? vbase(j + 2) : []), ...(t(j) === 'let' && t(j + 1) === 'us' ? vbase(j + 2) : []));
    }
    return uniq(out);
  });
  const SUB = set('because when if while although though before after until since as so unless whereas');
  const clause = (i: number): number[] => once(`l${i}`, [], () => {
    let out = [...single(i)];
    if (SUB.has(t(i))) out.push(...flat(single(i + 1), (e) => [...single(e), ...(asks ? question(e) : []), ...(!asks && is(e, 'V') ? vbase(e) : [])]));
    if (SUB.has(t(i)) && t(i) === 'if') out.push(...flat(flat(single(i + 1), (e) => (t(e) === 'or' || t(e) === 'and' ? single(e + 1) : [])), (e) => single(e)));
    for (let r = 0; r < 4; r++) {
      const more = flat(out, (e) => (['and', 'but', 'or', 'so', 'because', 'when', 'if', 'while', 'although', 'before', 'after', 'until', 'since', 'then', 'where', 'than', 'unless', 'whereas', 'though'].includes(t(e)) ? single(e + 1) : []));
      // "I'm sorry, she isn't here."
      more.push(...flat(out, (e) => (e < n && tk[e - 1].stop && ['sorry', 'afraid', 'you', 'please', 'home', 'careful'].includes(t(e - 1)) ? single(e) : [])));
      const all = uniq([...out, ...more]); if (all.length === out.length) break; out = all;
    }
    return out;
  });
  const question = (i: number): number[] => {
    const starts: { j: number; gap: boolean }[] = intro(i).map((j) => ({ j, gap: false }));
    for (const { j } of [...starts]) if (is(j, 'WH')) {
      const g = [j + 1];
      if (['what', 'which', 'whose'].includes(t(j))) for (const x of nominal(j + 1, ['N', 'NS', 'U'])) g.push(x.e);
      if (t(j) === 'how') { for (const x of nominal(j + 2, ['NS', 'U'])) if (['much', 'many'].includes(t(j + 1))) g.push(x.e); if (is(j + 1, 'A') || is(j + 1, 'ADV')) g.push(j + 2); }
      if (t(j) === 'what' && t(j + 1) === 'time') g.push(j + 2);
      g.forEach((x) => starts.push({ j: x, gap: true }));
      if (['who', 'what', 'which', 'how'].includes(t(j))) for (const x of g) if (vp(x, 's').includes(n) || (x > j + 1 && vp(x, 'p').includes(n))) return [n];
      if (['what', 'how'].includes(t(j)) && t(j + 1) === 'about') return ends(np(j + 2, 'O')).concat(verbTail(j + 2));
    }
    const out: number[] = [];
    for (const { j, gap } of starts) {
      const neg = t(j + 1) === 'not' ? j + 2 : j + 1;
      for (const x of np(neg, 'S')) {
        if (is(j, 'BE') && beOk(t(j), x.n)) out.push(...flat(notMids(x.e), (k) => tail('be', k, { be: true, gap })));
        if (is(j, 'X') && (t(j) === 'did' || x.n === 'x' || (t(j) === 'does') === (x.n === 's'))) out.push(...flat(notMids(x.e), (k) => (gap ? flat(vbase(k), (e) => [e, ...(is(e, 'PR') ? [e + 1] : [])]) : vbase(k))));
        if (is(j, 'M')) out.push(...flat(notMids(x.e), vbase));
        if (['have', 'has', 'had'].includes(t(j)) && (t(j) === 'had' || x.n === 'x' || (t(j) === 'has') === (x.n === 's'))) for (const k of notMids(x.e)) if (is(k, 'VN')) out.push(...tail(t(k) === 'been' ? 'go' : baseOf(k), k + 1, { gap }), ...(t(k) === 'been' ? tail('be', k + 1, { be: true, gap }) : []));
      }
      if (is(j, 'BE') && t(neg) === 'there') out.push(...flat(ends(np(neg + 1, 'O')), (e) => tail('go', e)), ...(gap ? tail('go', neg + 1) : []));
      if (is(j, 'BE') && gap && np(neg, 'S').length) out.push(...ends(np(neg, 'S').filter((x) => beOk(t(j), x.n))));
    }
    return flat(out, (e) => [e, ...(['and', 'but', 'or', 'because', 'when', 'if', 'so'].includes(t(e)) ? [...single(e + 1), ...(e + 1 < n && ['and', 'but', 'or'].includes(t(e)) ? question(e + 1) : [])] : [])]);
  };
  if (!n) return false;
  // "Yes, I do." / "No, it isn't." kısa cevapları
  for (const i of intro(0)) for (const x of core(i, 'S')) {
    const v = x.e, end = t(v + 1) === 'not' ? v + 2 : v + 1;
    if (end === n && x.n !== undefined && ((is(v, 'BE') && beOk(t(v), x.n)) || is(v, 'M') || t(v) === 'did' || (t(v) === 'does') === (x.n === 's') && is(v, 'X'))) return true;
  }
  if (FRONT.has(t(0)) && t(1) === 'there' && is(2, 'BE') && (n === 3 || (n === 4 && t(3) === 'not'))) return true;
  if (n <= 5 && intro(0).some((i) => i > 0 && i === n - 1 && is(i, 'NAME'))) return true;
  if (phrase(0, 'nice to meet you') || (t(0) === 'good' && TIME.has(t(1)) && n <= 3)) return true;
  if (t(0) === 'excuse' && t(1) === 'me' && n > 2) return grammatical(tk.slice(2), asks, imperative);
  // Soru işareti yoksa soru sırası yalnızca açıkça soruysa kabul edilir ("are two rooms." değil).
  if (clause(0).includes(n) || ((asks || is(0, 'WH') || is(0, 'X') || is(0, 'M') || is(1, 'S')) && question(0).includes(n))) return true;
  if (tk[n - 1].t === 'please' && !asks && ends(np(0, 'O')).includes(n - 1)) return true;
  // "Yes." / "Thank you." gibi tek parça sözler
  return asks ? false : tk.every((x) => FRONT.has(x.t) || x.t === 'thank' || x.t === 'you' || x.t === 'very' || x.t === 'much') && n <= 4;
}
