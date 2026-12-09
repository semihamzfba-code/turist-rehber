// "Recommended restaurants" and "Recommended tours" strips on the home screen (hidden when there are none).
import { loadBusinesses } from './biz.js';
import { section } from './ui.js';

export async function fill(box, { city, lang, t, stale }) {
  if (!box) return;
  const [{ list }, { bizCard }] = await Promise.all([loadBusinesses(), import('../views/biz.js')]);
  if (stale()) return;
  const mine = list.filter((b) => b.sehir === city).sort((a, b) => (b.one_cikan - a.one_cikan) || (a.sira - b.sira));
  const part = (tur, title, href) => {
    const l = mine.filter((b) => b.tur === tur).slice(0, 8);
    return l.length ? section(t(title), l.map((b) => bizCard(b, lang, t)).join(''), href, t) : '';
  };
  box.innerHTML = part('restoran', 'home.restaurants', '#/restaurants') + part('tur', 'home.tours', '#/tours');
}
