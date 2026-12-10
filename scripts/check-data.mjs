// Validates city data files: required fields, complete EN/DE/RU/TR text, valid references.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const LANGS = ['en', 'de', 'ru', 'tr'];
const NEW_LANGS = ['pl', 'uk', 'ar', 'nl']; // optional in long city content (falls back to English); required for phrases and food
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATEGORIES = ['history', 'nature', 'beach', 'museum', 'neighborhood', 'town', 'activity'];
const FEES = ['free', 'paid', 'varies'];
const ROUTE_KINDS = ['walk', 'ancient', 'itinerary', 'family', 'budget', 'nature'];
const FOOD_CATS = ['soup', 'main', 'meze', 'dessert', 'drink', 'breakfast', 'street', 'fruit', 'other'];
const PHRASE_GROUPS = ['basics', 'food', 'getting_around', 'emergency'];
const ALLERGENS = ['sesame', 'nuts', 'peanuts', 'gluten', 'dairy', 'egg', 'fish', 'molluscs'];

export function checkData(dataDir = path.join(root, 'public/data')) {
  const errors = [];
  const err = (m) => errors.push(m);
  const read = (rel) => JSON.parse(readFileSync(path.join(dataDir, rel), 'utf8'));

  const loc = (where, obj, langs = LANGS) => {
    if (!obj || typeof obj !== 'object') return err(`${where}: missing localized text`);
    for (const l of langs) if (typeof obj[l] !== 'string' || !obj[l].trim()) err(`${where}: missing "${l}" text`);
    for (const k of Object.keys(obj)) if (!langs.includes(k) && !NEW_LANGS.includes(k)) err(`${where}: unexpected language "${k}"`);
  };
  const unique = (where, ids) => {
    const seen = new Set();
    for (const id of ids) { if (seen.has(id)) err(`${where}: duplicate id "${id}"`); seen.add(id); }
  };

  const cities = read('cities.json');
  if (!cities.cities.some((c) => c.id === cities.default)) err('cities.json: default city not in list');
  unique('cities.json', cities.cities.map((c) => c.id));

  if (existsSync(path.join(dataDir, 'legal.json'))) {
    const legal = read('legal.json');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(legal.updated || '')) err('legal.json: updated must be YYYY-MM-DD');
    for (const doc of ['privacy', 'terms']) {
      const secs = legal[doc]?.sections;
      if (!Array.isArray(secs) || !secs.length) { err(`legal.json: ${doc} needs sections`); continue; }
      unique(`legal/${doc}`, secs.map((x) => x.id));
      for (const sec of secs) {
        loc(`legal/${doc}/${sec.id}.title`, sec.title); loc(`legal/${doc}/${sec.id}.body`, sec.body);
        for (const l of LANGS) for (const m of (sec.body?.[l] || '').matchAll(/\{(\w+)\}/g)) if (!['controller', 'email'].includes(m[1])) err(`legal/${doc}/${sec.id}: unknown placeholder {${m[1]}} in ${l}`);
      }
    }
  } else err('legal.json: missing');

  for (const city of cities.cities) {
    const dir = city.id;
    loc(`${dir}: city name`, city.name);
    loc(`${dir}: city intro`, city.intro);
    const [[s, w], [n, e]] = city.bounds;
    const FILES = ['places', 'routes', 'food', 'phrases', 'practical', 'season', 'culture', 'safety', 'tipping', 'fairprice', 'emergency', 'transport', ...(city.health ? ['health'] : [])];
    for (const [f, from] of Object.entries(city.shared || {})) {
      if (!FILES.includes(f)) err(`${dir}: shared file "${f}" is not a known data file`);
      if (f === 'places' || f === 'routes') err(`${dir}: "${f}" cannot be shared (it is city specific)`);
      if (from === dir || !cities.cities.some((c) => c.id === from)) err(`${dir}: shared.${f} must name another existing city`);
    }
    const file = (f) => `${city.shared?.[f] || dir}/${f}.json`;
    for (const f of FILES) {
      if (!existsSync(path.join(dataDir, file(f)))) err(`${file(f)} missing`);
    }
    if (typeof city.pmtiles === 'string' && !existsSync(path.join(dataDir, city.pmtiles))) err(`${dir}: pmtiles file ${city.pmtiles} missing`);
    if (typeof city.zoom !== 'number') err(`${dir}: zoom must be a number`);
    if (!Array.isArray(city.center) || city.center.length !== 2 || city.center[0] < s || city.center[0] > n || city.center[1] < w || city.center[1] > e) err(`${dir}: center must lie inside bounds`);
    if (errors.length) continue;

    const places = read(file('places'));
    unique(`${dir}/places`, places.map((p) => p.id));
    for (const p of places) {
      const w0 = `${dir}/places/${p.id}`;
      if (!/^[a-z0-9-]+$/.test(p.id)) err(`${w0}: id must be kebab-case`);
      if (!CATEGORIES.includes(p.category)) err(`${w0}: bad category "${p.category}"`);
      if (p.coords !== null) {
        if (!Array.isArray(p.coords) || p.coords.length !== 2 || p.coords.some((n0) => typeof n0 !== 'number')) err(`${w0}: coords must be [lat,lng] or null (unknown)`);
        else if (p.coords[0] < s || p.coords[0] > n || p.coords[1] < w || p.coords[1] > e) err(`${w0}: coords outside city bounds`);
      }
      if (typeof p.one_cikan !== 'boolean') err(`${w0}: one_cikan must be boolean (false when not sponsored)`);
      else if (p.one_cikan && !/^\d{4}-\d{2}-\d{2}$/.test(p.one_cikan_bitis || '')) err(`${w0}: sponsored place needs one_cikan_bitis (YYYY-MM-DD)`);
      else if (!p.one_cikan && p.one_cikan_bitis !== null) err(`${w0}: one_cikan_bitis must be null when not sponsored`);
      if (typeof p.ortaklik_linki !== 'string' || (p.ortaklik_linki && !/^https:\/\//.test(p.ortaklik_linki))) err(`${w0}: ortaklik_linki must be "" or an https URL`);
      if (typeof p.coords_approx !== 'boolean') err(`${w0}: coords_approx must be boolean`);
      if (!Array.isArray(p.duration) || p.duration.length !== 2 || p.duration[0] > p.duration[1] || p.duration[0] <= 0) err(`${w0}: duration must be [minHours,maxHours]`);
      for (const f of ['name', 'summary', 'ozet', 'best_time', 'getting_there', 'accessibility']) loc(`${w0}.${f}`, p[f]);
      if ('tips' in p) loc(`${w0}.tips`, p.tips);
      if ('sections' in p) {
        if (!Array.isArray(p.sections) || !p.sections.length) err(`${w0}: sections must be a non-empty list`);
        for (const [i, sec] of (p.sections || []).entries()) { loc(`${w0}.sections[${i}].title`, sec.title); loc(`${w0}.sections[${i}].body`, sec.body); }
      }
      for (const l of LANGS) if ((p.ozet?.[l] || '').length > 110) err(`${w0}.ozet.${l}: longer than 110 characters`);
      if (!p.entry || !FEES.includes(p.entry.fee)) err(`${w0}: entry.fee must be one of ${FEES}`);
      else {
        loc(`${w0}.entry.note`, p.entry.note);
        if (typeof p.entry.verified !== 'boolean') err(`${w0}: entry.verified must be boolean`);
        if (!/^\d{4}-\d{2}$/.test(p.entry.written || '')) err(`${w0}: entry.written must be YYYY-MM (when the note was written)`);
        if (p.entry.verified && !/^\d{4}-\d{2}-\d{2}$/.test(p.entry.verified_on || '')) err(`${w0}: verified entry needs verified_on (YYYY-MM-DD)`);
        if ('price_try' in p.entry && p.entry.verified !== true) err(`${w0}: price_try may only be set when verified`);
      }
    }
    const placeIds = new Set(places.map((p) => p.id));

    const routes = read(file('routes'));
    unique(`${dir}/routes`, routes.map((r) => r.id));
    for (const r of routes) {
      const w0 = `${dir}/routes/${r.id}`;
      if (!ROUTE_KINDS.includes(r.kind)) err(`${w0}: bad kind`);
      for (const f of ['title', 'summary', 'duration_label', 'tips']) loc(`${w0}.${f}`, r[f]);
      if (!Array.isArray(r.stops) || !r.stops.length) err(`${w0}: needs stops`);
      for (const [i, st] of (r.stops || []).entries()) {
        if (!placeIds.has(st.place)) err(`${w0}: stop ${i + 1} references unknown place "${st.place}"`);
        loc(`${w0}.stops[${i}].note`, st.note);
        if ('day' in st && !(Number.isInteger(st.day) && st.day >= 1)) err(`${w0}: stop ${i + 1} has invalid day`);
        if (i > 0 && (st.day ?? 1) < (r.stops[i - 1].day ?? 1)) err(`${w0}: stop ${i + 1} day goes backwards`);
      }
    }

    // A food entry {"ref": "<id>"} reuses a record of another city (one record, photos shared), e.g. Alanya's Antalya specialities.
    const foodRaw = read(file('food'));
    const food = foodRaw.map((f) => {
      if (!('ref' in f)) return f;
      const hit = cities.cities.filter((c) => c.id !== dir && existsSync(path.join(dataDir, c.id, 'food.json'))).flatMap((c) => read(`${c.id}/food.json`)).find((x) => x.id === f.ref);
      if (!hit) { err(`${dir}/food: ref "${f.ref}" not found in another city`); return { id: f.ref, __skip: true }; }
      return { ...hit, __ref: true };
    });
    unique(`${dir}/food`, food.map((f) => f.id));
    for (const f of food) {
      if (f.__skip || f.__ref) continue;
      const w0 = `${dir}/food/${f.id}`;
      const fl = [...LANGS, ...NEW_LANGS];
      loc(`${w0}.name`, f.name, fl); loc(`${w0}.description`, f.description, fl); loc(`${w0}.ozet`, f.ozet, fl);
      if (!f.id.startsWith(`${dir}-`)) err(`${w0}: food id must start with "${dir}-"`);
      for (const l of fl) {
        if ((f.ozet?.[l] || '').length > 110) err(`${w0}.ozet.${l}: longer than 110 characters`);
        const n = (f.description?.[l] || '').split(/(?<=[.!?。؟])\s+/).filter(Boolean).length;
        if (n < 2 || n > 5) err(`${w0}.description.${l}: needs 2-4 sentences (has ${n})`);
      }
      for (const tg of f.tags || []) if (!['halal', 'spicy', 'glutenfree'].includes(tg)) err(`${w0}: unknown tag "${tg}"`);
      if (f.price) err(`${w0}: no prices on foods`);
      if (typeof f.vegetarian !== 'boolean' || typeof f.local !== 'boolean') err(`${w0}: vegetarian/local must be boolean`);
      if (!FOOD_CATS.includes(f.category)) err(`${w0}: category must be one of ${FOOD_CATS.join(', ')}`);
      for (const a of f.allergens || []) if (!ALLERGENS.includes(a)) err(`${w0}: unknown allergen "${a}"`);
    }

    const phrases = read(file('phrases'));
    unique(`${dir}/phrases`, phrases.map((p) => p.id));
    for (const p of phrases) {
      const w0 = `${dir}/phrases/${p.id}`;
      if (!PHRASE_GROUPS.includes(p.group)) err(`${w0}: bad group`);
      if (!p.tr || !p.tr.trim()) err(`${w0}: missing Turkish phrase`);
      loc(`${w0}.pron`, p.pron, ['en', 'de', 'ru', 'pl', 'uk', 'ar', 'nl']);
      loc(`${w0}.meaning`, p.meaning, ['en', 'de', 'ru', ...NEW_LANGS]);
    }

    for (const n of ['culture', 'safety', 'tipping', 'fairprice', 'emergency', 'transport']) checkCards(dir, n, file(n), read, loc, unique, err);

    const season = read(file('season'));
    loc(`${dir}/season.disclaimer`, season.disclaimer);
    for (const [id, p] of Object.entries(season.profiles)) for (const f of ['title', 'expect', 'wear']) loc(`${dir}/season/${id}.${f}`, p[f]);
    if (season.months.length !== 12) err(`${dir}/season: needs 12 months`);
    for (const m of season.months) {
      const w0 = `${dir}/season/month ${m.month}`;
      if (!season.profiles[m.profile]) err(`${w0}: unknown profile "${m.profile}"`);
      if (!['low', 'medium', 'high'].includes(m.crowds)) err(`${w0}: bad crowds`);
      if (!Array.isArray(m.day_c) || m.day_c.length !== 2 || m.day_c[0] > m.day_c[1]) err(`${w0}: bad day_c`);
      if (m.sea_c !== null && (!Array.isArray(m.sea_c) || m.sea_c.length !== 2 || m.sea_c[0] > m.sea_c[1])) err(`${w0}: sea_c must be [min,max] or null (no sea)`);
    }
    if (new Set(season.months.map((m) => m.month)).size !== 12) err(`${dir}/season: months must be 1..12 once each`);

    if (city.health) checkCards(dir, 'health', file('health'), read, loc, unique, err);
    if (city.nearby && !cities.cities.some((c) => c.id === city.nearby)) err(`${dir}: nearby city "${city.nearby}" not in cities.json`);

    const practical = read(file('practical'));
    unique(`${dir}/practical`, practical.map((c) => c.id));
    for (const c of practical) {
      loc(`${dir}/practical/${c.id}.title`, c.title); loc(`${dir}/practical/${c.id}.body`, c.body);
      if (typeof c.verify !== 'boolean') err(`${dir}/practical/${c.id}: verify must be boolean`);
    }
  }
  const allIds = cities.cities.flatMap((c) => (existsSync(path.join(dataDir, c.id, 'places.json')) ? read(`${c.id}/places.json`).map((p) => p.id) : []));
  unique('all cities: place ids', allIds);
  return errors;
}

function checkCards(dir, name, rel, read, loc, unique, err) {
  const cards = read(rel);
  unique(`${dir}/${name}`, cards.map((c) => c.id));
  for (const c of cards) {
    loc(`${dir}/${name}/${c.id}.title`, c.title); loc(`${dir}/${name}/${c.id}.body`, c.body);
    if (!c.icon) err(`${dir}/${name}/${c.id}: missing icon`);
    if ('verify' in c && typeof c.verify !== 'boolean') err(`${dir}/${name}/${c.id}: verify must be boolean`);
    for (const l of c.links || []) {
      loc(`${dir}/${name}/${c.id}.link`, l.label);
      if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(l.url || '')) err(`${dir}/${name}/${c.id}: link must be an https URL`);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkData();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('data OK');
}
