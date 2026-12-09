// "My hotel": saved on this device; for signed-in members also in their profile (profiller.otel). Never sent anywhere else.
import { rest, isSignedIn, userId } from './supa.js';
import { haversineKm } from './geo.js';

const KEY = 'hotel.v1';

export function getHotel(store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store.getItem(KEY));
    return v && Number.isFinite(v.lat) && Number.isFinite(v.lng) ? v : null;
  } catch { return null; }
}
export const hotelPos = () => { const h = getHotel(); return h ? [h.lat, h.lng] : null; };

const clean = (h) => ({ name: String(h.name || '').trim().slice(0, 120), addr: String(h.addr || '').trim().slice(0, 200), lat: Math.round(h.lat * 1e5) / 1e5, lng: Math.round(h.lng * 1e5) / 1e5 });

export async function setHotel(h, store = globalThis.localStorage) {
  const v = clean(h);
  try { store.setItem(KEY, JSON.stringify(v)); } catch { /* storage may be blocked */ }
  window.dispatchEvent?.(new Event('hotelchange'));
  if (isSignedIn()) await rest(`profiller?id=eq.${userId()}`, { method: 'PATCH', body: { otel: v }, prefer: 'return=minimal' });
  return v;
}
export async function clearHotel(store = globalThis.localStorage) {
  try { store.removeItem(KEY); } catch { /* ignore */ }
  window.dispatchEvent?.(new Event('hotelchange'));
  if (isSignedIn()) await rest(`profiller?id=eq.${userId()}`, { method: 'PATCH', body: { otel: null }, prefer: 'return=minimal' });
}
/** After sign-in: take the member's saved hotel when this device has none. */
export async function pullHotel() {
  if (!isSignedIn()) return;
  const rows = await rest(`profiller?select=otel&id=eq.${userId()}`);
  const o = rows && rows[0] && rows[0].otel;
  if (o && !getHotel() && Number.isFinite(o.lat) && Number.isFinite(o.lng)) {
    try { localStorage.setItem(KEY, JSON.stringify(clean(o))); window.dispatchEvent(new Event('hotelchange')); } catch { /* ignore */ }
  }
}
export const kmToHotel = (coords) => { const h = hotelPos(); return h && Array.isArray(coords) ? haversineKm(h, coords) : null; };
