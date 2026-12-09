import { esc } from '../util.js';

export async function render(el, _route, { t }) {
  const items = [['practical', 'ℹ️', 'section.practical', 'section.practical.desc'], ['phrases', '💬', 'section.phrases', 'section.phrases.desc'], ['food', '🍽️', 'section.food', 'section.food.desc'],
    ['season', '🌤️', 'section.season', 'section.season.desc'], ['culture', '🤝', 'section.culture', 'section.culture.desc'], ['safety', '🛟', 'section.safety', 'section.safety.desc']];
  el.innerHTML = `
    <h1>${esc(t('more.title'))}</h1>
    ${items.map(([h, ico, a, b]) => `<a class="card tile" href="#/${h}"><span class="ico" aria-hidden="true">${ico}</span><span><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></span></a>`).join('')}
    <h2>${esc(t('more.about'))}</h2>
    <p>${esc(t('more.about.body'))}</p>
    <p class="foot">${esc(t('more.maps'))}</p>`;
}
