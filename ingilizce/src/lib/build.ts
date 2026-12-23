/** Ham JSON'u uygulamanın kullandığı biçime çevirir (kimlik ve konu ekler). Tarayıcı ve testler ortak kullanır. */
import type { Content, ProgramDay, Question, Role, Unit, Picture } from './types.ts';

type Raw = any;
export function buildContent(raw: { program: ProgramDay[]; units: Raw[]; roles: Raw[]; pictures: Picture[]; placement: Raw[]; ielts: { parts: Raw[]; writing: Raw[]; speaking: Raw[] } }): Content {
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
  return { ielts: { ...raw.ielts, parts } as Content['ielts'], program: raw.program, units, roles, pictures: raw.pictures, placement: raw.placement.map((q, i) => ({ ...q, id: `yer:${i}` })) };
}
