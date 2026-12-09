// Privacy policy and terms of use, rendered from data/legal.json (4 languages).
import { esc, loc } from '../util.js';
import { CONFIG, isSet } from '../config.js';

export function fill(text, t) {
  const miss = t('legal.unset');
  return text.replace(/\{controller\}/g, isSet(CONFIG.controller) ? CONFIG.controller : miss).replace(/\{email\}/g, isSet(CONFIG.email) ? CONFIG.email : miss);
}

export async function render(el, route, { lang, t, stale }) {
  const res = await fetch(new URL('../../data/legal.json', import.meta.url));
  if (!res.ok) throw new Error('legal.json');
  const all = await res.json();
  if (stale()) return;
  const doc = all[route.name];
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('section.' + route.name))}</h1>
    <p class="foot">${esc(t('legal.updated', { date: all.updated }))}</p>
    ${isSet(CONFIG.controller) && isSet(CONFIG.email) ? '' : `<p class="note">${esc(t('legal.draft'))}</p>`}
    ${doc.sections.map((s) => `<section><h2>${esc(loc(s.title, lang))}</h2><p class="multi">${esc(fill(loc(s.body, lang), t))}</p></section>`).join('')}
    <p><a href="#/${route.name === 'privacy' ? 'terms' : 'privacy'}">${esc(t('section.' + (route.name === 'privacy' ? 'terms' : 'privacy')))}</a> · <a href="#/contact">${esc(t('section.contact'))}</a></p>`;
}
