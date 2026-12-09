// Sponsored places ("one_cikan"): shown first and always labelled "Sponsored" until the end date has passed.
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function isSponsored(place, today = new Date()) {
  if (place.one_cikan !== true) return false;
  const end = place.one_cikan_bitis;
  if (!end) return true; // no end date: open-ended (validation requires one, so this is only a safe fallback)
  return DATE.test(end) && end >= iso(today);
}

/** Sponsored places first; otherwise the original order is kept (stable). */
export function sortSponsored(places, today = new Date()) {
  const flag = places.map((p) => isSponsored(p, today));
  return places.map((p, i) => [p, flag[i], i]).sort((a, b) => (b[1] - a[1]) || (a[2] - b[2])).map((x) => x[0]);
}

/** Partner (affiliate) link, only if it is a well-formed https URL. */
export function partnerUrl(place) {
  const u = place.ortaklik_linki;
  if (typeof u !== 'string' || !u.trim()) return null;
  try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; }
}
