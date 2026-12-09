// "What should I do right now?" – simple, transparent rules (no AI service). Pure functions, unit-tested.
// The id sets below are general planning hints (shade/water, sunset spots, tour-group places), not facts about opening hours.
import { haversineKm } from './geo.js';

const set = (s) => new Set(s.split(/\s+/).filter(Boolean));
export const INDOOR = set('antalya-museum basilica-cistern grand-bazaar kemeralti hagia-sophia blue-mosque suleymaniye-mosque derinkuyu bodrum-castle topkapi-palace dolmabahce-palace');
export const COOL = set('manavgat-waterfall koprulu-canyon upper-duden lower-duden kursunlu saklikent-gorge butterfly-valley ihlara-valley cleopatra-pool karahayit');
export const SUNSET = set('hidirlik-tower konyaalti lara kaputas lower-duden kaleici kas tunektepe izmir-kordon galata-tower bosphorus-cruise oludeniz-beach uchisar-castle rose-valley gumusluk yalikavak cesme');
export const EARLY = set('aspendos perge side manavgat-waterfall hagia-sophia topkapi-palace blue-mosque ephesus goreme-open-air-museum travertines hierapolis');
export const HOT_TEMP = 32;

const isIndoor = (p) => INDOOR.has(p.id) || p.category === 'museum';
const isEveningType = (p) => p.category === 'neighborhood' || p.category === 'town' || SUNSET.has(p.id);

/** Score one place for the situation; returns { score, why } where `why` is a key of now.why.* */
export function scorePlace(p, { hour, temp = null, rain = false, month = 6, rating = null }) {
  let score = 0; let why = 'general';
  const set = (s, w) => { if (s > score || why === 'general') { score += s; why = w; } else score += s; };
  const evening = hour >= 20 || hour < 5;
  if (rain) {
    if (isIndoor(p)) set(6, 'rain_indoor'); else score -= 5;
  } else if (temp !== null && temp >= HOT_TEMP) {
    if (isIndoor(p)) set(4, 'hot_indoor');
    else if (COOL.has(p.id)) set(4, 'hot_cool');
    else if (p.category === 'beach') set(3, 'hot_swim');
    else if (hour >= 10 && hour < 17) score -= 3;
  } else if (hour >= 8 && hour < 17) {
    if (p.category === 'history' || p.category === 'nature' || p.category === 'activity') set(2, 'mild_outdoor');
    if (p.category === 'beach') { if ((temp ?? 24) >= 22 && month >= 5 && month <= 10) set(2, 'mild_beach'); else score -= 2; }
  }
  if (hour >= 17 && hour <= 20 && SUNSET.has(p.id)) set(5, 'sunset');
  if (hour < 10 && hour >= 5 && EARLY.has(p.id)) set(4, 'early');
  if (evening) { if (isEveningType(p)) set(3, 'evening'); else score -= 3; }
  if (hour >= 18 && isIndoor(p) && !rain) score -= 4;
  if (rating && rating.genel != null) score += 1.5 + (rating.genel - 3) * 0.7;
  return { score, why };
}

/** Best `n` suggestions. ctx: { hour, month, temp, rain, origin:[lat,lng]|null, ratings:{id:{genel}} } */
export function suggest(places, ctx, n = 3) {
  const rows = places.map((p) => {
    const r = scorePlace(p, { ...ctx, rating: ctx.ratings?.[p.id] });
    const km = ctx.origin && p.coords ? haversineKm(ctx.origin, p.coords) : null;
    let score = r.score;
    if (km !== null) score -= Math.min(km, 60) * 0.06 + (km > 80 ? 2 : 0);
    return { place: p, why: r.why, km, score };
  }).sort((a, b) => b.score - a.score);
  const out = []; const seen = {};
  const pool = [...rows];
  while (out.length < n && pool.length) {
    pool.forEach((r) => { r.adj = r.score - (seen[r.why] || 0) * 2.5; });
    pool.sort((a, b) => b.adj - a.adj);
    const r = pool.shift();
    seen[r.why] = (seen[r.why] || 0) + 1;
    out.push(r);
  }
  return out;
}
