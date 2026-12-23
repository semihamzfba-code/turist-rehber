/** Ham JSON'u uygulamanın kullandığı biçime çevirir (kimlik ve konu ekler). Tarayıcı ve testler ortak kullanır. */
import type { Content, ProgramDay, Question, Role, Unit, Picture } from './types.ts';

type Raw = any;
export function buildContent(raw: { program: ProgramDay[]; old: ProgramDay[][]; drill: Raw[][]; units: Raw[]; roles: Raw[]; pictures: Picture[]; placement: Raw[]; ielts: { parts: Raw[]; writing: Raw[]; speaking: Raw[] } }): Content {
  const units: Record<string, Unit> = {};
  for (const u of raw.units) {
    const tag = (qs: Raw[], g: string): Question[] => qs.map((q, i) => ({ ...q, ...(typeof q.text === 'string' && q.text[0] === '@' ? { text: u.texts?.[q.text.slice(1)] ?? '' } : {}), id: `${u.id}:${g}:${i}`, unit: u.id }));
    units[u.id] = {
      ...u, gram: tag(u.gram, 'gram'), skill: tag(u.skill, 'skill'), mini: tag(u.mini, 'mini'),
      exam: Object.fromEntries(Object.entries(u.exam).map(([s, qs]) => [s, tag(qs as Raw[], `x-${s}`)])) as Unit['exam'],
    };
  }
  const roles: Role[] = raw.roles.map((r) => ({
    ...r,
    nodes: Object.fromEntries(Object.entries(r.nodes as Raw).map(([k, n]: [string, Raw]) => [k, { n: n.n, tr: n.tr, o: n.o.map(([t, tr, next]: string[]) => ({ t, tr, next })) }])),
  }));
  // Soru kimliği: bölüm + bölüm içindeki sıra (cevaplar bu kimlikle saklanır).
  const parts = raw.ielts.parts.map((p) => { let n = 0; return { ...p, groups: p.groups.map((g: Raw) => ({ ...g, qs: g.qs.map((q: Raw) => ({ ...q, id: `${p.id}:${++n}` })) })) }; });
  return { ielts: { ...raw.ielts, parts } as Content['ielts'], program: raw.program, programs: [...raw.old, raw.program], drill: buildDrill(raw.drill), units, roles, pictures: raw.pictures, placement: raw.placement.map((q, i) => ({ ...q, id: `yer:${i}` })) };
}

export const DRILL_UNIT = 'a2-ayrim-1';
const FORM: Record<string, string> = { d: "didn't", s: "wasn't", r: "weren't" };
/** didn't / wasn't / weren't: her satırdan dört soru üretir. Satır: [tür, boşluklu cümle, zaman, olumlu cümle, Türkçesi, fiil ya da durum].
    Her üçüncü satır yalnızca denemelere ayrılır. */
function buildDrill(rows: string[][]): Content['drill'] {
  const out: Content['drill'] = { practice: [], exam: [] };
  rows.forEach(([k, s, time, pos, tr, key], i) => {
    const form = FORM[k], end = time ? ` ${time}.` : '.', all = ['d', 's', 'r'];
    const who = s.split(' ___')[0];
    const w = k === 'd' ? `Asıl fiil var: ${key}. Fiil varsa didn't + yalın fiil.` : `Asıl fiil yok; “${key}” durum ya da yer anlatır. “${who}” ile ${form}.`;
    const full = s.replace('___', form) + end;
    const lower = /^(I|Ali|Ayşe|Tom|Emma)(?= )/.test(full) ? full : full[0].toLowerCase() + full.slice(1);
    const front = time ? [`${time[0].toUpperCase()}${time.slice(1)} ${lower.slice(0, -end.length)}.`] : [];
    const wrong = FORM[all.filter((x) => x !== k)[k === 'd' ? (/^(You|We|They|The \w+s|My (parents|friends|children))\b/.test(who) ? 1 : 0) : i % 2]];
    const base = { unit: DRILL_UNIT, w, tr }, id = (kind: string) => `ayrim:${k}:${i}:${kind}`;
    const qs: Question[] = [
      { ...base, id: id('sec'), t: 'choose', q: s + end, o: all.map((x) => FORM[x]), a: all.indexOf(k) },
      { ...base, id: id('hata'), t: 'error', q: s.replace('___', wrong) + end, wrong, fix: [form] },
      { ...base, id: id('cevir'), t: 'neg', q: pos + end, a: [full, ...front] },
      { ...base, id: id('dinle'), t: 'dict', a: [full] },
    ];
    out[i % 3 === 2 ? 'exam' : 'practice'].push(...qs);
  });
  return out;
}
