/** B1–B2 yapılarındaki kesin hatalar: present perfect, for / since, koşul cümleleri, wish, dolaylı anlatım,
    ilgi cümleleri, edilgen, though/despite. İlke aynıdır: şüphede kural susar. */
import { ing, PART, PAST, PERSON, SING, third, type Tag } from './lexicon.ts';
import type { Tok } from './tokens.ts';

export interface Ctx {
  tk: Tok[]; t: (i: number) => string; is: (i: number, ...g: Tag[]) => boolean; only: (i: number, g: Tag, ...allow: Tag[]) => boolean;
  base: (i: number) => string; same: (i: number) => string; asks: boolean;
  put: (rule: string, a: number, b: number, forms: string[][], why: string) => void;
}
const set = (s: string) => new Set(s.split(' '));
const PRON = set('i you he she it we they');
const SPAN = set('year years month months week weeks day days hour hours minute minutes century centuries');
const POINT = set('monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december yesterday');
const LAST = set('week month year night summer winter spring autumn weekend monday tuesday wednesday thursday friday saturday sunday');
const MID = set('already just never ever always also really only often recently still');
const THINGS = set('book film movie car house flat phone table chair bag soup cake dish shirt dress coat letter email computer bus train plane ticket key bottle cup bridge road street shop song photo picture knife spoon fork bowl recipe project report');
const PEOPLE_PL = set('people men women children');
const is_ = (w: string) => PERSON.has(w) || PERSON.has(SING.get(w) ?? '') || PEOPLE_PL.has(w);

export function laterRules({ tk, t, is, only, base, same, asks, put }: Ctx): void {
  const n = tk.length;
  const isVerb = (i: number) => is(i, 'V') && !is(i, 'N', 'NS', 'U', 'A', 'PR', 'ADV');
  const skip = (i: number) => { let k = i; while (MID.has(t(k)) || t(k) === 'not') k++; return k; };
  /** i'deki basit özne (zamir ya da belirleyici + isim, kişi adı) nerede bitiyor? */
  const subj = (i: number): { e: number; s: boolean } | undefined => {
    if (PRON.has(t(i))) return { e: i + 1, s: ['he', 'she', 'it'].includes(t(i)) };
    if (is(i, 'NAME') && !is(i + 1, 'NAME', 'POSS', 'C')) return { e: i + 1, s: true };
    if (is(i, 'D') && !is(i, 'WH')) { let k = i + 1; if (is(k, 'A') && !is(k, 'N')) k++; if (is(k, 'N', 'NS', 'U') && !is(k + 1, 'N', 'NS', 'POSS', 'PR', 'C')) return { e: k + 1, s: !is(k, 'NS') }; }
    return undefined;
  };
  /** Kesin geçmiş zaman sözü: "since last year" ve "for … ago" gibi kullanımlar sayılmaz. */
  const past = tk.findIndex((x, i) => (x.t === 'yesterday' || x.t === 'ago' || (x.t === 'in' && /^(19|20)\d\d$/.test(t(i + 1))) || (x.t === 'last' && LAST.has(t(i + 1)) && t(i - 1) !== 'the')) && !['since', 'until', 'before', 'from'].includes(t(i - 1)) && !tk.slice(0, i).some((y) => y.t === 'since'));
  const conj = tk.some((x, i) => i > 0 && x.tags.has('C') && !['than', 'ago', 'since'].includes(x.t));
  const would = (i: number) => ['would', 'could', 'might'].includes(t(i));

  for (let i = 0; i < n; i++) {
    const w = t(i);
    // have went / has eat → 3. hâl; "I have seen him yesterday"
    if (['have', 'has', 'had'].includes(w) && !['to', 'not'].includes(t(i - 1)) || (w === 'have' && t(i - 1) === 'not' && !['do', 'does', 'did'].includes(t(i - 2)))) {
      const q = PRON.has(t(i + 1)) && (i === 0 || is(i - 1, 'WH')) ? i + 2 : i + 1, k = skip(q);
      if (is(k, 'VD') && !is(k, 'VN', 'N', 'A', 'V') && PART.has(base(k)) && t(k) !== 'did') { const been = base(k) === 'go' && t(k + 1) === 'to'; put('ucuncu-hal', k, k, been ? [['been'], ['gone']] : [[PART.get(base(k))!]], been ? 'have / has sonrasında 3. hâl gelir: been (gidip döndü) ya da gone (hâlâ orada).' : `have / has / had sonrasında fiilin 3. hâli gelir: ${PART.get(base(k))}.`); continue; }
      if (t(k) === 'be' && q === i + 1) { put('ucuncu-hal', k, k, [['been']], 'have / has / had sonrasında “been” gelir.'); continue; }
      if (t(k) === 'did' && k > i) { put('ucuncu-hal', k, k, [['done']], 'have / has / had sonrasında fiilin 3. hâli gelir: done.'); continue; }
      if ((k > q || (q === i + 1 && is(k + 1, 'D', 'O') && PRON.has(t(i - 1)))) && isVerb(k) && !is(k, 'VN') && PART.has(t(k)) || (q === i + 2 && t(k) !== 'have' && isVerb(k) && !is(k, 'VN') && PART.has(t(k)))) { put('ucuncu-hal', k, k, [[PART.get(t(k))!]], `have / has / had sonrasında fiilin 3. hâli gelir: ${PART.get(t(k))}.`); continue; }
      if (past >= 0 && !conj && !asks && w !== 'had' && q === i + 1 && k === i + 1 && PRON.has(t(i - 1)) && is(k, 'VN') && t(k) !== 'got') {
        const v = base(k), be = t(k) === 'been';
        const form = be ? (t(k + 1) === 'to' ? 'went' : ['i', 'he', 'she', 'it'].includes(t(i - 1)) ? 'was' : 'were') : PAST.get(v);
        if (form) { put('gecmis', i, k, [[form]], `Ne zaman olduğu belli (“${['last', 'in'].includes(t(past)) ? `${t(past)} ${t(past + 1)}` : t(past)}”); bu yüzden have / has değil, geçmiş zaman kullanılır: ${form}.`); i = k; continue; }
      }
    }
    // Did you have finished …?
    if (w === 'did' && i === 0 && PRON.has(t(1)) && t(2) === 'have' && is(3, 'VN') && !is(3, 'N', 'NS', 'U', 'A', 'V')) { put('soru-sirasi', 0, 3, [[['he', 'she', 'it'].includes(t(1)) ? 'has' : 'have', t(1), t(3)], ['did', t(1), base(3)]], 'have + 3. hâl ile soruda did kullanılmaz; have başa gelir.'); i = 3; continue; }
    // We know each other for ten years
    if (['know', 'knows'].includes(w) && PRON.has(t(i - 1)) && !asks && tk.some((x, k) => k > i && x.t === 'for' && is(k + 1, 'NUM') && SPAN.has(t(k + 2)))) { put('since', i, i, [[w === 'knows' ? 'has' : 'have', 'known']], 'Geçmişten bugüne süren durumlar have / has + 3. hâl ile anlatılır.'); continue; }
    // What will you do if you won …?
    if (w === 'will' && !['ask', 'tell', 'know', 'see', 'check', 'find', 'wonder', 'explain'].some((v) => tk.some((x) => x.t === v))) {
      const f = tk.findIndex((x, k) => k > i && x.t === 'if'), u = f > 0 ? subj(f + 1) : undefined;
      if (u && is(u.e, 'VD') && !is(u.e, 'V') && !is(u.e + 1, 'VN')) { put('kosul', i, i, [['would']], 'if parçası geçmiş biçimdeyse (hayal) sonuçta “would” kullanılır.'); continue; }
    }
    // give up to smoke
    if (w === 'up' && base(i - 1) === 'give' && t(i + 1) === 'to' && is(i + 2, 'V')) { put('ing', i + 1, i + 2, [[ing(t(i + 2))]], '“give up” sonrasında fiil -ing alır.'); i += 2; continue; }
    // would have went
    if (w === 'have' && (is(i - 1, 'M') || (t(i - 1) === 'not' && is(i - 2, 'M'))) && (isVerb(skip(i + 1)) || (is(skip(i + 1), 'V') && is(skip(i + 1) + 1, 'O'))) && !is(skip(i + 1), 'VN') && t(i + 1) !== 'to') { const k = skip(i + 1); if (PART.has(t(k))) { put('ucuncu-hal', k, k, [[PART.get(t(k))!]], `would / should / must have sonrasında 3. hâl gelir: ${PART.get(t(k))}.`); continue; } }
    // since ten years / for 2015
    if (w === 'since' && is(i + 1, 'NUM') && SPAN.has(t(i + 2)) && t(i + 3) !== 'ago') { put('for-since', i, i, [['for']], `Süre söylerken “for” kullanılır: for ${same(i + 1)} ${same(i + 2)}. “since” başlangıç noktası ister.`); continue; }
    if (w === 'for' && (/^(19|20)\d\d$/.test(t(i + 1)) || POINT.has(t(i + 1))) && tk.slice(0, i).some((_, k) => ['have', 'has'].includes(t(k)) && is(skip(k + 1), 'VN')) && (i + 2 >= n)) { put('for-since', i, i, [['since']], 'Başlangıç noktası söylerken “since” kullanılır.'); continue; }
    // I live here since 2010 / I am working here for ten years
    if (PRON.has(w) && !asks && (i === 0 || tk[i - 1].stop)) {
      const k = i + 1, s3 = ['he', 'she', 'it'].includes(w), have = s3 ? 'has' : 'have';
      const at = tk.findIndex((x, j) => j > k && x.t === 'since' && (/^(19|20)\d\d$/.test(t(j + 1)) || POINT.has(t(j + 1)) || (t(j + 1) === 'last' && LAST.has(t(j + 2)))));
      if (at > 0 && !conj) {
        if (is(k, 'V', 'VZ') && !is(k, 'M', 'X') && ['live', 'work', 'know', 'study', 'teach', 'be', 'play', 'learn'].includes(base(k))) { put('since', k, k, [[have, PART.get(base(k))!], ...(base(k) === 'know' ? [] : [[have, 'been', ing(base(k))]])], `“since” ile geçmişten bugüne süren işler ${have} + 3. hâl ile anlatılır.`); continue; }
        if (['am', 'is', 'are'].includes(t(k))) { put('since', k, k, [[have, 'been']], `“since” ile geçmişten bugüne süren durumlar ${have} been ile anlatılır.`); continue; }
      }
    }
    // If I will go … / When I will arrive …
    if (['if', 'when', 'unless'].includes(w) && i === 0 && !asks) {
      const u = subj(1);
      if (u && t(u.e) === 'will') { const k = t(u.e + 1) === 'not' ? u.e + 2 : u.e + 1; const comma = tk.findIndex((x, j) => j >= k && x.stop); if (is(k, 'V') && comma > 0 && comma < n - 1) { put('if-will', u.e, k, [k === u.e + 1 ? [u.s ? (t(k) === 'be' ? 'is' : third(t(k))) : t(k) === 'be' ? (t(1) === 'i' ? 'am' : 'are') : t(k)] : t(k) === 'be' ? [u.s ? 'is' : t(1) === 'i' ? 'am' : 'are', 'not'] : [u.s ? 'does' : 'do', 'not', t(k)]], `“${w}” ile başlayan parçada will kullanılmaz; geniş zaman gelir.`); i = k; continue; } }
      if (w === 'if' && u && t(u.e) === 'would' && is(u.e + 1, 'V') && !['like', 'prefer', 'be'].includes(t(u.e + 1)) && tk.slice(u.e + 1).some((_, j) => would(j + u.e + 1))) {
        const k = u.e + 1;
        if (t(k) === 'have' && is(k + 1, 'VN') && t(k + 1) !== 'had') { put('if-will', u.e, k, [['had']], '“if” parçasında would kullanılmaz: if + had + 3. hâl.'); i = k; continue; }
        if (PAST.has(t(k))) { put('if-will', u.e, k, [[PAST.get(t(k))!]], '“if” parçasında would kullanılmaz: if + geçmiş zaman.'); i = k; continue; }
      }
      // If I have money, I would … / If I had money, I will …
      const main = tk.findIndex((x, j) => j > 1 && x.stop);
      if (w === 'if' && u && main > 0) {
        const m = subj(main + 1);
        if (m && ['would'].includes(t(m.e)) && ['am', 'is', 'are'].includes(t(u.e))) { put('kosul', u.e, u.e, [['were']], '“would” ile hayal anlatılır; if parçasında were kullanılır.'); continue; }
        if (m && t(m.e) === 'would' && t(m.e + 1) !== 'have' && is(u.e, 'V', 'VZ') && !is(u.e, 'VD', 'M', 'X') && PAST.has(base(u.e)) && !['like', 'want'].includes(base(u.e)) && !is(u.e + 1, 'VN')) { put('kosul', u.e, u.e, [[PAST.get(base(u.e))!]], '“would” ile hayal anlatılır; if parçasında fiil geçmiş biçimde olur.'); continue; }
        if (m && t(m.e) === 'will' && t(1) !== 'you' && ['had', 'were', 'won'].includes(t(u.e)) && !is(u.e + 1, 'VN')) { put('kosul', m.e, m.e, [['would']], 'if parçası geçmiş biçimdeyse (hayal) sonuçta “would” kullanılır.'); continue; }
      }
    }
    // I wish I have / can / will
    if (w === 'wish' && PRON.has(t(i + 1)) && t(i + 1) !== 'you') {
      const k = i + 2, f: Record<string, string> = { can: 'could', will: 'would', am: 'were', is: 'were', are: 'were', have: 'had', has: 'had', know: 'knew', knows: 'knew' };
      if (f[t(k)]) { put('wish', k, k, [[f[t(k)]]], `“wish” (keşke) sonrasında fiil bir basamak geçmişe gider: ${f[t(k)]}.`); continue; }
    }
    // said me / told that / told to me
    if (['say', 'says', 'said'].includes(w) && ['me', 'him', 'us', 'them'].includes(t(i + 1))) { put('say-tell', i, i, [[w === 'said' ? 'told' : w === 'says' ? 'tells' : 'tell']], '“say” sonrasında kişi doğrudan gelmez; kişi varsa “tell” kullanılır.'); continue; }
    if (['told', 'tells'].includes(w) && t(i + 1) === 'that' && PRON.has(t(i + 2)) && !isBeWord(t(i - 1))) { put('say-tell', i, i, [[w === 'told' ? 'said' : 'says'], [w, 'me']], '“tell” sonrasında kişi gelmeli (told me that …); kişi yoksa “say” kullanılır.'); continue; }
    if (['tell', 'told', 'tells'].includes(w) && t(i + 1) === 'to' && ['me', 'him', 'us', 'them'].includes(t(i + 2))) { put('say-tell', i, i + 1, [[w]], '“tell” sonrasında “to” kullanılmaz: told me.'); i++; continue; }
    // asked me where do you live
    if (['asked', 'asks', 'ask'].includes(w) && ['me', 'him', 'her', 'us', 'them'].includes(t(i + 1)) && is(i + 2, 'WH') && t(i + 2) !== 'who' && !tk[i + 1].stop && !asks) {
      const k = i + 3;
      if (isBeWord(t(k)) && PRON.has(t(k + 1))) { put('dolayli-soru', k, k + 1, [[t(k + 1), t(k)]], 'Aktarılan soruda düz cümle sırası kullanılır: önce özne, sonra fiil.'); i = k + 1; continue; }
      if (isBeWord(t(k)) && is(k + 1, 'D') && is(k + 2, 'N', 'NS') && k + 3 >= n) { put('dolayli-soru', k, k + 2, [[same(k + 1), same(k + 2), t(k)]], 'Aktarılan soruda düz cümle sırası kullanılır: önce özne, sonra fiil.'); i = k + 2; continue; }
      if (['do', 'does', 'did'].includes(t(k)) && PRON.has(t(k + 1)) && is(k + 2, 'V') && PAST.has(t(k + 2))) { put('dolayli-soru', k, k + 2, [[t(k + 1), PAST.get(t(k + 2))!]], 'Aktarılan soruda do / does / did kalkar ve düz cümle sırası kullanılır.'); i = k + 2; continue; }
    }
    // the man which / the book who
    if (w === 'which' && i > 0 && !tk[i - 1].stop && is_(t(i - 1)) && !['family', 'baby'].includes(t(i - 1)) && is(i + 1, 'VD', 'VZ', 'V', 'BE', 'M', 'X')) { put('who-which', i, i, [['who'], ['that']], 'Kişiler için “who” kullanılır.'); continue; }
    if (w === 'who' && i > 1 && !tk[i - 1].stop && THINGS.has(SING.get(t(i - 1)) ?? t(i - 1)) && is(i - 2, 'D', 'A') && is(i + 1, 'VD', 'VZ', 'BE', 'M', 'X')) { put('who-which', i, i, [['which'], ['that']], 'Eşyalar için “which” ya da “that” kullanılır.'); continue; }
    if (w === 'who' && i > 1 && !tk[i - 1].stop && THINGS.has(t(i - 1)) && is(i - 2, 'D') && ['i', 'we', 'they', 'he', 'she', 'you'].includes(t(i + 1)) && tk.slice(i + 2).filter((x) => x.tags.has('VD') || x.tags.has('BE')).length > 1) { put('who-which', i, i, [['which'], ['that']], 'Eşyalar için “which” ya da “that” kullanılır.'); continue; }
    if (['who', 'which'].includes(w) && i > 0 && ['he', 'she', 'it', 'they'].includes(t(i + 1)) && is(i + 2, 'VZ', 'VD', 'BE') && is_(t(i - 1)) && w === 'who' && !is(i + 3, 'V', 'VZ', 'VD', 'BE') && tk.slice(i + 3).some((_, j) => is(j + i + 3, 'VZ', 'VD', 'BE') && isBeWord(t(j + i + 3)))) { put('who-which', i, i + 1, [[w]], '“who” öznenin yerini tutar; ardından he / she tekrarlanmaz.'); i++; continue; }
    if (w === 'who' && is_(t(i - 1)) && ['he', 'she'].includes(t(i + 1)) && ['live', 'work', 'come', 'go'].includes(base(i + 2)) && is(i + 2, 'VZ', 'VD') && is(i + 3, 'PR')) { put('who-which', i, i + 1, [[w]], '“who” öznenin yerini tutar; ardından he / she tekrarlanmaz.'); i++; continue; }
    // used to worked / didn't used to / I use to live
    if (w === 'used' && t(i + 1) === 'to' && t(i - 1) === 'not' && t(i - 2) === 'did') { put('used-to', i, i, [['use']], '“did” geçmişi zaten gösterir; “use to” yazılır.'); continue; }
    if (w === 'use' && t(i + 1) === 'to' && PRON.has(t(i - 1)) && !['did', 'do', 'does'].includes(t(i - 2)) && (isVerb(i + 2) || t(i + 2) === 'be' || t(i + 2) === 'have')) { put('used-to', i, i, [['used']], '“Eskiden …erdim” demek için “used to” yazılır.'); continue; }
    if (w === 'used' && t(i + 1) === 'to' && !isBeWord(t(i - 1)) && t(i - 1) !== 'get' && is(i + 2, 'VD', 'VZ') && !is(i + 2, 'V', 'N', 'NS', 'A')) { put('used-to', i + 2, i + 2, [[base(i + 2)]], '“used to” sonrasında fiil yalın kalır.'); i += 2; continue; }
    if (w === 'used' && isBeWord(t(i - 1)) && ['i', 'he', 'she', 'we', 'they', 'you'].includes(t(i - 2)) && t(i + 1) === 'to' && isVerb(i + 2)) { put('ing', i + 2, i + 2, [[ing(t(i + 2))]], '“be used to” = alışkın olmak; ardından -ing gelir.'); i += 2; continue; }
    // looking forward to see
    if (w === 'forward' && t(i + 1) === 'to' && ['look', 'looks', 'looking', 'looked'].includes(t(i - 1)) && isVerb(i + 2)) { put('ing', i + 2, i + 2, [[ing(t(i + 2))]], '“look forward to” sonrasında fiil -ing alır.'); i += 2; continue; }
    // despite of / in spite the / although … but
    if (w === 'despite' && t(i + 1) === 'of') { put('ragmen', i, i + 1, [['despite'], ['in', 'spite', 'of']], '“despite” tek başına kullanılır: despite the rain ya da in spite of the rain.'); i++; continue; }
    if (w === 'spite' && t(i - 1) === 'in' && t(i + 1) !== 'of') { put('ragmen', i, i, [['spite', 'of']], '“in spite of” üç kelimedir.'); continue; }
    if (['despite'].includes(w) && PRON.has(t(i + 1)) && is(i + 2, 'BE', 'VD', 'VZ') && (!['it', 'you'].includes(t(i + 1)) || is(i + 3, 'VG', 'A'))) { put('ragmen', i, i, [['although']], 'Ardından özne ve fiil geliyorsa “although” kullanılır.'); continue; }
    if (['although', 'though'].includes(w) && i === 0) { const b = tk.findIndex((x, j) => j > 2 && x.t === 'but' && (tk[j - 1].stop || PRON.has(t(j + 1)))); if (b > 0 && b < n - 1) { put('ragmen', b, b + 1, [[same(b + 1)]], '“although” ile “but” aynı cümlede birlikte kullanılmaz.'); } }
    // was build / were steal
    if (['was', 'were', 'is', 'are', 'been', 'being'].includes(w) && !asks && isVerb(i + 1) && !is(i + 1, 'VN', 'VD') && PART.has(t(i + 1)) && (t(i + 2) === 'by' || (['in', 'on'].includes(t(i + 2)) && /^(19|20)\d\d$/.test(t(i + 3))) || w === 'been')) { put('edilgen', i + 1, i + 1, [[PART.get(t(i + 1))!]], `Edilgen cümlede fiilin 3. hâli gelir: ${PART.get(t(i + 1))}.`); i++; continue; }
    if (['was', 'were', 'is', 'are', 'be', 'been'].includes(w) && is(i + 1, 'VD') && !is(i + 1, 'VN', 'A', 'V', 'N') && PART.has(base(i + 1))) { put('edilgen', i + 1, i + 1, [[PART.get(base(i + 1))!]], `Edilgen cümlede fiilin 3. hâli gelir: ${PART.get(base(i + 1))}.`); i++; continue; }
  }
}
const isBeWord = (w: string) => ['am', 'is', 'are', 'was', 'were', 'be', 'been'].includes(w);
