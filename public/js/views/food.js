import { photo, foodThumb } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

const ALLERGEN_KEYS = { sesame: { en: 'sesame', de: 'Sesam', ru: 'кунжут', tr: 'susam', pl: 'sezam', uk: 'кунжут', ar: 'السمسم', nl: 'sesam' }, nuts: { en: 'nuts', de: 'Nüsse', ru: 'орехи', tr: 'kuruyemiş', pl: 'orzechy', uk: 'горіхи', ar: 'المكسرات', nl: 'noten' },
  gluten: { en: 'gluten', de: 'Gluten', ru: 'глютен', tr: 'gluten', pl: 'gluten', uk: 'глютен', ar: 'الغلوتين', nl: 'gluten' }, dairy: { en: 'dairy', de: 'Milchprodukte', ru: 'молочные продукты', tr: 'süt ürünleri', pl: 'nabiał', uk: 'молочні продукти', ar: 'منتجات الألبان', nl: 'zuivel' },
  egg: { en: 'egg', de: 'Ei', ru: 'яйцо', tr: 'yumurta', pl: 'jajko', uk: 'яйце', ar: 'البيض', nl: 'ei' }, fish: { en: 'fish', de: 'Fisch', ru: 'рыба', tr: 'balık', pl: 'ryby', uk: 'риба', ar: 'السمك', nl: 'vis' } };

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
