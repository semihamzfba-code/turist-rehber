import { esc } from '../util.js';

export async function render(el, _route, { t }) {
  const items = [['practical', 'ℹ️', 'section.practical', 'section.practical.desc'], ['phrases', '💬', 'section.phrases', 'section.phrases.desc'], ['food', '🍽️', 'section.food', 'section.food.desc'],
    ['season', '🌤️', 'section.season', 'section.season.desc'], ['culture', '🤝', 'section.culture', 'section.culture.desc'], ['safety', '🛟', 'section.safety', 'section.safety.desc'],
    ['mine', '⭐', 'section.mine', 'section.mine.desc'], ['nearby', '📡', 'section.nearby', 'section.nearby.desc'], ['emergency', '🚨', 'section.emergency', 'section.emergency.desc'], ['transport', '🚌', 'section.transport', 'section.transport.desc'], ['currency', '💱', 'section.currency', 'section.currency.desc'], ['tips', '🧾', 'section.tips', 'section.tips.desc'], ['settings', '🎛️', 'section.settings', 'section.settings.desc'], ['add-business', '🏪', 'section.business', 'section.business.desc'], ['premium', '✨', 'section.premium', 'section.premium.desc'], ['contact', '✉️', 'section.contact', 'section.contact.desc'], ['privacy', '🔒', 'section.privacy', 'section.privacy.desc'], ['terms', '📄', 'section.terms', 'section.terms.desc']];
  el.innerHTML = `
    <h1>${esc(t('more.title'))}</h1>
    ${items.map(([h, ico, a, b]) => `<a class="card tile" href="#/${h}"><span class="ico" aria-hidden="true">${ico}</span><span><h2 class="ct">${esc(t(a))}</h2><p>${esc(t(b))}</p></span></a>`).join('')}
    <h2>${esc(t('more.about'))}</h2>
    <p>${esc(t('more.about.body'))}</p>
    <p class="foot">${esc(t('more.maps'))}</p>`;
}
