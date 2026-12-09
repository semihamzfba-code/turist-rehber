// Minimal Supabase client (REST + Auth + Storage over fetch). No secret keys: only the public publishable key.
// Every call fails soft: when Supabase is unreachable or the tables do not exist yet, callers get null/[] and the app keeps working.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../config.js';

const SESSION_KEY = 'sb.session.v1';
const listeners = new Set();
let session = load();

function load() {
  try { const s = JSON.parse(localStorage.getItem(SESSION_KEY)); return s?.access_token ? s : null; } catch { return null; }
}
function store(s) {
  session = s;
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(session));
}
export const onAuth = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const getSession = () => session;
export const isSignedIn = () => !!session;
export const userEmail = () => session?.user?.email || '';
export const userId = () => session?.user?.id || '';

const headers = (extra = {}) => ({ apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${session?.access_token || SUPABASE_PUBLISHABLE_KEY}`, ...extra });

async function refresh() {
  if (!session?.refresh_token) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (!r.ok) { if (r.status === 400 || r.status === 401) store(null); return false; }
    const j = await r.json();
    store({ ...j, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600) });
    return true;
  } catch { return false; }
}

async function ensureFresh() {
  if (session && session.expires_at && session.expires_at - 60 < Date.now() / 1000) await refresh();
}

/** Reads a magic-link / OAuth return (#access_token=...) and signs in. Returns true if a session was created. */
export function consumeAuthHash() {
  const h = location.hash;
  if (!/^#(access_token|error)=/.test(h) && !/^#.*[?&]?access_token=/.test(h)) return false;
  const q = new URLSearchParams(h.replace(/^#\/?/, ''));
  const at = q.get('access_token');
  if (!at) { history.replaceState(null, '', location.pathname + '#/account'); return false; }
  let user = null;
  try { user = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { /* ignore */ }
  store({ access_token: at, refresh_token: q.get('refresh_token'), expires_at: Number(q.get('expires_at')) || Math.floor(Date.now() / 1000) + Number(q.get('expires_in') || 3600), user: user ? { id: user.sub, email: user.email } : null });
  history.replaceState(null, '', location.pathname + '#/account');
  return true;
}

/** Sends a magic link to the e-mail address. Resolves {ok} or {ok:false, error}. */
export async function sendMagicLink(email) {
  try {
    const redirect = encodeURIComponent(location.origin + location.pathname);
    const r = await fetch(`${SUPABASE_URL}/auth/v1/otp?redirect_to=${redirect}`, { method: 'POST', headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, create_user: true }) });
    return r.ok ? { ok: true } : { ok: false, error: (await r.json().catch(() => ({}))).msg || String(r.status) };
  } catch { return { ok: false, error: 'network' }; }
}

export function googleLoginUrl() {
  return `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
}

export async function signOut() {
  try { if (session) await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: headers() }); } catch { /* ignore */ }
  store(null);
}

export let lastStatus = 0; // HTTP status of the last rest() call (0 = network error)

/** PostgREST call. Returns parsed JSON, or null on any failure (offline, missing table, no permission). */
export async function rest(path, { method = 'GET', body, prefer, signal } = {}) {
  try {
    await ensureFresh();
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { method, signal, headers: headers({ 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }), body: body === undefined ? undefined : JSON.stringify(body), keepalive: method === 'POST' && JSON.stringify(body || '').length < 60000 });
    lastStatus = r.status;
    if (!r.ok) return null;
    const txt = await r.text();
    return txt ? JSON.parse(txt) : [];
  } catch { lastStatus = 0; return null; }
}

export async function rpc(name, args = {}) {
  return rest(`rpc/${name}`, { method: 'POST', body: args });
}

/** Uploads a Blob to the photo bucket (admin only, enforced by the database). Returns the public URL or null. */
export async function uploadPhoto(blob, name) {
  try {
    await ensureFresh();
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/isletme-fotograflari/${name}`, { method: 'POST', headers: { ...headers({ 'Content-Type': blob.type || 'image/webp' }), 'x-upsert': 'true' }, body: blob });
    return r.ok ? `${SUPABASE_URL}/storage/v1/object/public/isletme-fotograflari/${name}` : null;
  } catch { return null; }
}
export async function deletePhoto(url) {
  const name = String(url).split('/isletme-fotograflari/')[1];
  if (!name) return false;
  try { await ensureFresh(); const r = await fetch(`${SUPABASE_URL}/storage/v1/object/isletme-fotograflari/${name}`, { method: 'DELETE', headers: headers() }); return r.ok; } catch { return false; }
}
