// Accent/case-insensitive search over places, food and phrases (all four languages are searchable).
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ß/g, 'ss').replace(/ё/g, 'е')
    .toLowerCase();
}

const LANGS = ['en', 'de', 'ru', 'tr', 'pl', 'uk', 'ar', 'nl'];
const allLangs = (obj) => LANGS.map((l) => obj?.[l] ?? '').join(' ');

export function buildIndex({ places = [], food = [], phrases = [] }, lang) {
  const items = [];
  for (const p of places) {
    items.push({ type: 'place', id: p.id, title: p.name[lang] ?? p.name.en, titleKey: normalize(allLangs(p.name)), text: normalize(p.summary[lang] ?? p.summary.en), href: `#/place/${p.id}`, cat: p.category });
  }
  for (const f of food) {
    items.push({ type: 'food', id: f.id, title: f.name[lang] ?? f.name.en, titleKey: normalize(allLangs(f.name)), text: normalize(f.description[lang] ?? f.description.en), href: '#/food' });
  }
  for (const p of phrases) {
    items.push({ type: 'phrase', id: p.id, title: p.tr, titleKey: normalize(`${p.tr} ${allLangs(p.meaning)}`), text: '', sub: lang === 'tr' ? `${p.meaning.en} · ${p.meaning.de} · ${p.meaning.ru}` : (p.meaning[lang] ?? p.meaning.en), href: '#/phrases' });
  }
  return items;
}

export function search(index, query, limit = 40) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const out = [];
  for (const it of index) {
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      if (it.titleKey.startsWith(t) || it.titleKey.includes(` ${t}`)) score += 3;
      else if (it.titleKey.includes(t)) score += 2;
      else if (it.text.includes(t)) score += 1;
      else { ok = false; break; }
    }
    if (ok) out.push({ it, score });
  }
  out.sort((a, b) => b.score - a.score || a.it.title.localeCompare(b.it.title));
  return out.slice(0, limit).map((x) => x.it);
}
