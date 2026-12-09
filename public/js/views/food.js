import { photo, foodThumb } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

const ALLERGEN_KEYS = { sesame: { en: 'sesame', de: 'Sesam', ru: 'кунжут', tr: 'susam' }, nuts: { en: 'nuts', de: 'Nüsse', ru: 'орехи', tr: 'kuruyemiş' },
  gluten: { en: 'gluten', de: 'Gluten', ru: 'глютен', tr: 'gluten' }, dairy: { en: 'dairy', de: 'Milchprodukte', ru: 'молочные продукты', tr: 'süt ürünleri' },
  egg: { en: 'egg', de: 'Ei', ru: 'яйцо', tr: 'yumurta' }, fish: { en: 'fish', de: 'Fisch', ru: 'рыба', tr: 'balık' } };

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const food = await loadCityFile(city, 'food');
  if (stale()) return;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('food.title'))}</h1>
    <p class="note">${esc(t('food.intro'))}</p>
    ${food.map((f) => `<article class="card fcard">
      ${photo(foodThumb(f.id), '', 'food', 'fph')}
      ${f.local ? `<span class="badge local">${esc(t('food.local'))}</span>` : ''}
      ${f.vegetarian ? `<span class="badge">${esc(t('food.vegetarian'))}</span>` : ''}
      <h2 class="ct">${esc(loc(f.name, lang))}</h2>
      <p>${esc(loc(f.description, lang))}</p>
      ${f.allergens.length ? `<p><strong>${esc(t('food.allergens'))}:</strong> ${esc(f.allergens.map((a) => loc(ALLERGEN_KEYS[a], lang)).join(', '))}</p>` : ''}
    </article>`).join('')}`;
}
