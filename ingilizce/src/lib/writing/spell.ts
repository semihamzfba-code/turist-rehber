/** Yazım denetimi: bilinen sık hatalar, büyük kelime listesi ve en yakın temel kelime. */
import { allWords, FALSE_FORMS, known, NAMES, type Tag } from './lexicon.ts';
import { lower, NO_APOS, type Sent } from './tokens.ts';
import type { Doubt, Hit } from './rules.ts';

let words: Set<string> | undefined;
/** 63 bin kelimelik liste ilk kontrolde yüklenir (çevrimdışı önbellekte hazırdır). */
export async function loadWords(): Promise<void> { words ??= (await import('./words.ts')).unpack(); }

const COMMON: Record<string, string> = Object.fromEntries(`becouse because|becuse because|becaus because|beacuse because|beautifull beautiful|beatiful beautiful|beautful beautiful|freind friend|frend friend|firend friend|freinds friends|frends friends|studing studying|writting writing|wich which|whit with|wiht with|tommorow tomorrow|tomorow tomorrow|tommorrow tomorrow|tomorrov tomorrow
restourant restaurant|restorant restaurant|resturant restaurant|restaurent restaurant|colege college|engilish English|englis English|inglish English|ingilish English|wensday Wednesday|wednesday Wednesday|teh the|thier their|recieve receive|goverment government|diffrent different|diferent different|intresting interesting|intersting interesting|favorit favourite|favourit favourite
moter mother|mather mother|mohter mother|fater father|fahter father|brohter brother|broter brother|sisther sister|doughter daughter|dauther daughter|husbend husband|childeren children|chidren children|familly family|famili family|techer teacher|theacher teacher|teachar teacher|studend student|stundent student|docter doctor|doctar doctor|enginer engineer|engeneer engineer
allways always|alway always|somtimes sometimes|sometime's sometimes|usualy usually|realy really|verry very|wery very|vary very|gud good|hapy happy|happpy happy|tierd tired|hungary hungry|thirtsy thirsty|kichen kitchen|kitchin kitchen|bedrom bedroom|badroom bedroom|brekfast breakfast|breakfest breakfast|brakfast breakfast|cofee coffee|coffe coffee|cofe coffee|tee tea|chese cheese|chiken chicken|vegatable vegetable|vegetabel vegetable
howmuch how much|alot a lot|aswell as well|infront in front|noone no one|eachother each other|peopel people|peaple people|poeple people|pepole people|wheather weather|wether weather|holliday holiday|hospitol hospital|hospitel hospital|adress address|telefon telephone|televizyon television|televison television|computor computer|komputer computer|picnik picnic|lisen listen|listin listen|speek speak|drinck drink|swiming swimming|runing running|siting sitting|geting getting|comming coming|makeing making|takeing taking|liveing living|haveing having|goin going
yesturday yesterday|yesterdey yesterday|morninig morning|moning morning|eveningg evening|evning evening|nite night|ligth light|rigth right|nigth night|eigth eight|fourty forty|ninty ninety|twelf twelve|togather together|togeter together|befor before|affter after|untill until|begining beginning|expencive expensive|expansive expensive|cheep cheap|smal small|biger bigger|dirtey dirty|quite quite|tiket ticket|pasport passport|airplain airplane|hous house|gardin garden|windov window|vindow window|tabel table|chiar chair|litle little|littel little|mony money|buyed bought`
  .split(/[|\n]/).map((x) => { const [a, ...b] = x.split(' '); return [a, b.join(' ')]; }).filter(([a, b]) => a !== b));
/** Gerçek kelime oldukları için kendiliğinden düzeltilmeyenler */
for (const w of ['vary', 'hungary', 'tee', 'expansive', 'cheep', 'wether', 'whit', 'wednesday']) delete COMMON[w];

/** Bir harf ekleme, silme, değiştirme ya da yan yana iki harfin yer değiştirmesi */
function oneOff(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

export function spellCheck(s: Sent, extra: ReadonlySet<string>): { hits: Hit[]; doubts: Doubt[] } {
  const hits: Hit[] = [], doubts: Doubt[] = [];
  s.chunks.forEach((c, i) => {
    if (!c.core || /\d/.test(c.core)) return;
    const own = /['’]s?$/.test(c.core) && !/^(it|he|she|that|there|what|where|who|how|let|here)['’]s$/i.test(c.core);
    const w = lower(own ? c.core.replace(/['’]s?$/, '') : c.core);
    const fix = (right: string) => hits.push({ rule: 'yazim', from: i, to: i, right, alts: [], why: `Doğru yazılışı: ${right}.` });
    if (COMMON[w]) { fix(COMMON[w]); return; }
    const plain = w.replace(/ı/g, 'i');
    if (known(w) || known(plain) || extra.has(plain) || NO_APOS[plain] || plain.length < 2 || w.includes("'") || w.includes('.')) return;
    if (w.includes('-') && w.split('-').every((p) => known(p) || words!.has(p))) return;
    const f = FALSE_FORMS.get(plain);
    if (f) { hits.push({ rule: 'yazim', from: i, to: i, right: f[0], alts: [], why: f[1] }); return; }
    if (words!.has(plain)) return;
    const upper = /^\p{Lu}/u.test(c.core);
    if (upper && i > 0 && !/[.!?“"]/.test(s.chunks[i - 1].post)) return; // özel ad
    const near = plain.length >= 4 ? [...new Set([...allWords()].filter((x) => x.length >= 3 && x[0] === plain[0] && !NAMES.has(x) && oneOff(plain, x)))] : [];
    const unsure = () => doubts.push({ rule: 'yazim', wrong: c.core, right: near.slice(0, 3), why: near.length ? 'Bu kelimeyi tanımıyorum. Bunu mu demek istedin?' : 'Bu kelimeyi tanımıyorum. Özel adsa büyük harfle yaz; değilse yazılışına bak.' });
    // Cümle başındaki büyük harfli kelime bir ad olabilir; Türkçe harf varsa kelime Türkçedir.
    if (upper) { if (near.length) unsure(); return; }
    if (near.length === 1 && plain.length >= 5 && !/[çğöşü]/.test(w)) fix(near[0]); else unsure();
  });
  return { hits, doubts };
}
/** Cümle başındaki bilinmeyen kelime özel ad mı? (yazım denetiminde şüphe yoksa) */
export function markNames(s: Sent): void {
  s.toks.forEach((x) => { if (!x.tags.size && /^\p{Lu}/u.test(x.raw) && !words!.has(x.t)) x.tags.add('NAME' as Tag); });
}
