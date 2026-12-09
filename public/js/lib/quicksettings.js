// Text size and dark mode controls shown directly on the "More" screen.
import { esc } from '../util.js';
import { icon } from './icons.js';
import * as prefs from './prefs.js';

export function mount(el, t) {
  const draw = () => {
    const p = prefs.load();
    const dark = p.theme === 'dark' || (p.theme === 'auto' && document.documentElement.dataset.themeResolved === 'dark');
    el.innerHTML = `<div class="qs-row">
      <button type="button" class="btn secondary" id="qs-theme" aria-pressed="${dark}">${icon(dark ? 'moon' : 'sun')}${esc(t('qs.dark'))}</button>
      <div class="sizes" role="group" aria-label="${esc(t('settings.size'))}">${prefs.SIZES.map((s, i) => `<button type="button" class="btn secondary sz" data-s="${s}" aria-pressed="${p.size === s}" aria-label="${esc(t('settings.size.' + s))}"><span style="font-size:${0.9 + i * 0.2}rem">A</span></button>`).join('')}</div>
    </div>`;
    el.querySelector('#qs-theme').addEventListener('click', () => { prefs.set({ theme: dark ? 'light' : 'dark' }); draw(); });
    el.querySelectorAll('.sz').forEach((b) => b.addEventListener('click', () => { prefs.set({ size: b.dataset.s }); draw(); }));
  };
  draw();
}
