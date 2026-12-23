import type { Picture, ProgramDay } from './types.ts';
import { buildContent } from './build.ts';
import program from '../../content/program.json';
import program1 from '../../content/eski/program-1.json';
import drill from '../../content/drill.json';
import pictures from '../../content/pictures.json';
import parts from '../../content/ielts/parts.json';
import writing from '../../content/ielts/writing.json';
import speaking from '../../content/ielts/speaking.json';
import placement from '../../content/placement.json';

const units = Object.values(import.meta.glob('../../content/lessons/*.json', { eager: true, import: 'default' }));
const roles = Object.values(import.meta.glob('../../content/roles/*.json', { eager: true, import: 'default' })).flat();
export const content = buildContent({ program: program as ProgramDay[], old: [program1 as ProgramDay[]], drill, units, roles, pictures: pictures as unknown as Picture[], placement, ielts: { parts, writing, speaking } });
