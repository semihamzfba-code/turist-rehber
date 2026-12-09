import { esc } from '../util.js';
import * as prefs from '../lib/prefs.js';

function group(name, legend, values, current, t) {
  return `<fieldset class="card choice"><legend>${esc(legend)}</legend>
    ${values.map((v) => `<label class="opt"><input type="radio" name="${name}" value="${v}"${v === current ? ' checked' : ''}><span>${esc(t(`settings.${name}.${v}`))}</span></label>`).join('')}
  </fieldset>`;
}

export async function render(el, _route, { t }) {
  const p = prefs.load();
  el.innerHTML = `
    <h1>${esc(t('settings.title'))}</h1>
    <p class="lead">${esc(t('settings.lead'))}</p>
    ${group('theme', t('settings.theme'), prefs.THEMES, p.theme, t)}
    ${group('size', t('settings.size'), prefs.SIZES, p.size, t)}
    <p class="card" id="settings-sample"><strong>${esc(t('settings.sample.title'))}</strong><br>${esc(t('settings.sample.body'))}</p>
    <h2>${esc(t('settings.a11y.title'))}</h2>
    <p>${esc(t('settings.a11y.body'))}</p>`;
  el.addEventListener('change', (e) => {
    const i = e.target;
    if (i.name === 'theme') prefs.set({ theme: i.value });
    if (i.name === 'size') prefs.set({ size: i.value });
    document.getElementById('announcer').textContent = t('settings.saved');
  });
}
