/** "Kendini kontrol et" maddelerini uygulamanın kendisinin işaretlemesini sağlayan kısa kural dili.
    re:<düzenli ifade>  kısaltmaları açılmış, küçük harfli metinde aranır
    items:N  resimdeki en az N farklı şey   sentences:N  en az N cümle   person  bir kişi   adj  sıfat
    past:N  geçmiş zaman fiili olan en az N cümle   irregular  düzensiz geçmiş fiil   caps  her cümle büyük harfle
    subject  her cümlede özne ve fiil   Birden fazla koşul " & " ile bağlanır. */
import { normalize } from '../check.ts';
import { BASE, PERSON, SING, tagsOf, type Tag } from './lexicon.ts';
import { parseSent } from './tokens.ts';
import type { AutoCheck, SentenceReport, WritingTask } from './types.ts';

const ALIAS: Record<string, string[]> = {
  man: ['family', 'parents', 'father', 'dad', 'boy', 'waiter', 'doctor', 'driver', 'friend', 'he', 'men', 'policeman', 'customer', 'husband', 'patient', 'person', 'tourist', 'passenger'], woman: ['family', 'parents', 'mother', 'mum', 'girl', 'she', 'women', 'nurse', 'doctor', 'friend', 'customer', 'wife', 'lady', 'person', 'tourist', 'passenger'],
  child: ['family', 'boy', 'girl', 'son', 'daughter', 'kid', 'children', 'baby'], sick: ['ill', 'boy', 'child', 'patient', 'son'], cashmachine: ['machine', 'atm'], plate: ['dish', 'food'], parasol: ['umbrella'], bike: ['bicycle'], cup: ['coffee', 'tea', 'glass'], doctor: ['doctor'], medicine: ['pill', 'pills'], suitcase: ['bag', 'luggage'], plane: ['airplane', 'aeroplane'],
};
/** Resimde olmayınca "göremedim" denebilecek somut şeyler */
const THINGS = new Set('window dog cat bed table lamp book fridge bread apple cup chair house shop tree car bag ball sun clock computer medicine boat parasol umbrella bike bicycle plane suitcase plate bus train horse bird cow lion elephant television tv phone flower guitar piano pizza cake egg'.split(' '));

const forms = (text: string) => normalize(text).split(' ').flatMap((w) => [w, SING.get(w) ?? w]);

export function pictureWords(task: WritingTask, text: string): { used: string[]; unused: string[]; notSeen: string[] } {
  const have = new Set(forms(text));
  const items = [...new Set(task.picture!.items)];
  const hit = (it: string) => have.has(it) || (ALIAS[it] ?? []).some((a) => have.has(a));
  const label = (it: string) => (it === 'cashmachine' ? 'cash machine' : it === 'sick' ? 'ill boy' : it);
  const all = new Set([...items, ...items.flatMap((x) => ALIAS[x] ?? []), ...task.picture!.help.flatMap(forms), ...task.samples.flatMap(forms)]);
  return { used: items.filter(hit).map(label), unused: items.filter((x) => !hit(x)).map(label), notSeen: [...THINGS].filter((x) => have.has(x) && !all.has(x)) };
}

export function runCheck(c: AutoCheck, task: WritingTask, reports: SentenceReport[]): boolean {
  const lines = reports.map((r) => r.text);
  const text = lines.map(normalize).join(' . ');
  const toks = lines.map((l) => parseSent(l).toks);
  const past = toks.map((k) => k.some((x) => ['was', 'were', 'did'].includes(x.t) || (x.tags.has('VD') && !x.tags.has('V'))));
  return c.test.split(' & ').every((test) => {
    const [k, v] = [test.split(':')[0], test.slice(test.indexOf(':') + 1)];
    switch (k) {
      case 're': return new RegExp(v, 'i').test(text);
      case 'items': return !!task.picture && pictureWords(task, text).used.length >= +v;
      case 'sentences': return new Set(lines.map(normalize)).size >= +v;
      case 'person': return toks.flat().some((x) => PERSON.has(x.t) || PERSON.has(SING.get(x.t) ?? '') || ['he', 'she', 'they', 'people', 'person', 'we'].includes(x.t) || (x.tags.has('NAME') && x.raw !== 'Can'));
      case 'adj': return toks.some((k2) => k2.some((x) => x.tags.has('A') && ![...tagsOf(x.t)].some((g) => ['ADV', 'NS', 'V'].includes(g))));
      case 'past': return past.filter(Boolean).length >= +v;
      case 'irregular': return toks.flat().some((x) => x.tags.has('VD') && !x.tags.has('V') && !/ed$/.test(x.t) && BASE.has(x.t) && !['was', 'were'].includes(x.t));
      case 'caps': return lines.length > 0 && lines.every((l) => /^[^\p{L}]*[\p{Lu}\d]/u.test(l));
      case 'subject': return reports.length > 0 && reports.every((r, i) => toks[i].some((x) => ['BE', 'M', 'X', 'V', 'VZ', 'VD'].some((g) => x.tags.has(g as Tag))) && !r.issues.some((i) => ['ozne-eksik', 'emir', 'fiil-yok'].includes(i.rule)));
      default: throw new Error('Bilinmeyen kontrol: ' + test);
    }
  });
}
