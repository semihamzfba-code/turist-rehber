import { gallery } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

const ALLERGEN_KEYS = { sesame: { en: 'sesame', de: 'Sesam', ru: 'кунжут', tr: 'susam', pl: 'sezam', uk: 'кунжут', ar: 'السمسم', nl: 'sesam' }, nuts: { en: 'nuts', de: 'Nüsse', ru: 'орехи', tr: 'kuruyemiş', pl: 'orzechy', uk: 'горіхи', ar: 'المكسرات', nl: 'noten' },
  gluten: { en: 'gluten', de: 'Gluten', ru: 'глютен', tr: 'gluten', pl: 'gluten', uk: 'глютен', ar: 'الغلوتين', nl: 'gluten' }, dairy: { en: 'dairy', de: 'Milchprodukte', ru: 'молочные продукты', tr: 'süt ürünleri', pl: 'nabiał', uk: 'молочні продукти', ar: 'منتجات الألبان', nl: 'zuivel' },
  peanuts: { en: 'peanuts', de: 'Erdnüsse', ru: 'арахис', tr: 'yer fıstığı', pl: 'orzeszki ziemne', uk: 'арахіс', ar: 'الفول السوداني', nl: 'pinda\'s' }, molluscs: { en: 'molluscs (e.g. octopus)', de: 'Weichtiere (z. B. Oktopus)', ru: 'моллюски (например, осьминог)', tr: 'yumuşakçalar (örn. ahtapot)', pl: 'mięczaki (np. ośmiornica)', uk: 'молюски (наприклад, восьминіг)', ar: 'الرخويات (مثل الأخطبوط)', nl: 'weekdieren (bijv. octopus)' },
  egg: { en: 'egg', de: 'Ei', ru: 'яйцо', tr: 'yumurta', pl: 'jajko', uk: 'яйце', ar: 'البيض', nl: 'ei' }, fish: { en: 'fish', de: 'Fisch', ru: 'рыба', tr: 'balık', pl: 'ryby', uk: 'риба', ar: 'السمك', nl: 'vis' } };

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const food = await loadCityFile(city, 'food');
  if (stale()) return;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('food.title'))}</h1>
    <p class="note">${esc(t('food.intro'))}</p>
    ${food.map((f) => foodCardHtml(f, lang, t)).join('')}`;
}

const TAGS = ['halal', 'spicy', 'glutenfree'];
export const ALLERGENS = Object.keys(ALLERGEN_KEYS);

/** One food/drink card. Also used by the admin preview, so it must not depend on the page. */
export function foodCardHtml(f, lang, t) {
  const price = f.price?.amount ? `<p class="foot">${esc(t('food.price', { amount: f.price.amount, cur: f.price.currency || '₺', date: f.price.date || '' }))}</p>` : '';
  const allergens = (f.allergens || []).filter((a) => ALLERGEN_KEYS[a]);
  return `<article class="card fcard">
      <div class="gallery fgal">${gallery('yemek', f.id, { alt: loc(f.name, lang), cat: 'food', cls: 'fph', thumb: true })}</div>
      ${f.local ? `<span class="badge local">${esc(t('food.local'))}</span>` : ''}
      ${f.vegetarian ? `<span class="badge">${esc(t('food.vegetarian'))}</span>` : ''}
      ${TAGS.filter((x) => (f.tags || []).includes(x)).map((x) => `<span class="badge">${esc(t('food.' + x))}</span>`).join('')}
      ${f.category ? `<span class="badge cat">${esc(t('food.cat.' + f.category))}</span>` : ''}
      <h2 class="ct">${esc(loc(f.name, lang))}</h2>
      ${f.ozet && loc(f.ozet, lang) ? `<p><strong>${esc(loc(f.ozet, lang))}</strong></p>` : ''}
      <p>${esc(loc(f.description, lang))}</p>
      ${allergens.length ? `<p><strong>${esc(t('food.allergens'))}:</strong> ${esc(allergens.map((a) => loc(ALLERGEN_KEYS[a], lang)).join(', '))}</p>` : ''}
      ${price}
    </article>`;
}
