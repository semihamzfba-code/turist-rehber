import { readFileSync, readdirSync } from 'node:fs';
import { buildContent } from '../src/lib/build.ts';
const root = new URL('../content/', import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const dir = (d) => readdirSync(new URL(d + '/', root)).sort().map((f) => json(`${d}/${f}`));
export const loadContent = () => buildContent({ program: json('program.json'), old: [json('eski/program-1.json')], drill: json('drill.json'), units: dir('lessons'), roles: dir('roles').flat(), pictures: json('pictures.json'), placement: json('placement.json'), ielts: { parts: json('ielts/parts.json'), writing: json('ielts/writing.json'), speaking: json('ielts/speaking.json') } });
