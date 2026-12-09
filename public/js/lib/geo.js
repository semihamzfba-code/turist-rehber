export function haversineKm([lat1, lon1], [lat2, lon2]) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Places that have coordinates, sorted by straight-line distance from `origin`. */
export function byDistance(places, origin) {
  return places.filter((p) => Array.isArray(p.coords)).map((p) => ({ place: p, km: haversineKm(origin, p.coords) })).sort((a, b) => a.km - b.km);
}

export function formatKm(km, lang) {
  const n = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return `${lang === 'en' ? n : n.replace('.', ',')} km`;
}
