// Favourites and "my route" across devices for signed-in members. Local storage stays the source while offline.
import { rest, isSignedIn, userId } from './supa.js';
import { favourites, myRoute } from './store.js';

const merge = (a, b) => [...new Set([...a, ...b])];

export async function push() {
  if (!isSignedIn()) return false;
  const r = await rest('favoriler?on_conflict=user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { user_id: userId(), yerler: favourites(), rota: myRoute(), updated_at: new Date().toISOString() } });
  return r !== null;
}

/** Merge what the server has with this device, save both ways. Returns true on success. */
export async function pull() {
  if (!isSignedIn()) return false;
  const rows = await rest(`favoriler?select=yerler,rota&user_id=eq.${userId()}`);
  if (rows === null) return false;
  const remote = rows[0] || { yerler: [], rota: [] };
  const fav = merge(remote.yerler || [], favourites());
  const rt = merge(remote.rota || [], myRoute());
  try { localStorage.setItem('favs.v1', JSON.stringify(fav)); localStorage.setItem('myroute.v1', JSON.stringify(rt)); } catch { /* ignore */ }
  import('./hotel.js').then((m) => m.pullHotel()).catch(() => {});
  return push();
}
