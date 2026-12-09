// The user's position, only when location permission was already granted (never prompts by itself).
import { haversineKm, formatKm } from './geo.js';
import { hotelPos } from './hotel.js';

let pos = null;
let pending = null;

export function userPos() {
  if (pos) return Promise.resolve(pos);
  if (pending) return pending;
  pending = (async () => {
    try {
      if (!navigator.geolocation || !navigator.permissions) return null;
      const st = await navigator.permissions.query({ name: 'geolocation' });
      if (st.state !== 'granted') return null;
      return await new Promise((ok) => navigator.geolocation.getCurrentPosition(
        (r) => { pos = [r.coords.latitude, r.coords.longitude]; ok(pos); }, () => ok(null), { maximumAge: 600000, timeout: 5000 }));
    } catch { return null; }
  })().finally(() => { pending = null; });
  return pending;
}

/** Fills every `[data-km]` element inside `root` (value "lat,lng") with the distance, when the position is known. */
export async function fillDistances(root, lang, t) {
  fillHotelDistances(root, lang, t);
  const els = [...root.querySelectorAll('[data-km]')];
  if (!els.length) return;
  const here = await userPos();
  if (!here) return;
  for (const e of els) {
    const [la, lo] = e.dataset.km.split(',').map(Number);
    e.textContent = t('common.km_away', { km: formatKm(haversineKm(here, [la, lo]), lang) });
    e.hidden = false;
  }
}

/** Fills every `[data-hkm]` element with the straight-line distance from the saved hotel, if one is saved. */
export function fillHotelDistances(root, lang, t) {
  const h = hotelPos();
  if (!h) return;
  for (const e of root.querySelectorAll('[data-hkm]')) {
    const [la, lo] = e.dataset.hkm.split(',').map(Number);
    e.textContent = t('hotel.km_from', { km: formatKm(haversineKm(h, [la, lo]), lang) });
    e.hidden = false;
  }
}
