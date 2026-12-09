// Self-hosted Antalya region map (PMTiles vector tiles, OpenStreetMap data via Protomaps).
// Online: tiles are read with HTTP range requests from our own site. Offline: the whole file can be saved
// to the browser's Cache Storage and is then read from memory. No third-party tile servers are involved.
export const MAP_URL = new URL('../../data/map/antalya.pmtiles', import.meta.url).href;
export const CACHE_NAME = 'offline-map-v1';

const hasCaches = () => typeof caches !== 'undefined';

/** True inside the Capacitor (Android/iOS) shell, where the map file is bundled with the app. */
export const isNative = () => typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();

export async function isDownloaded() {
  if (!hasCaches()) return false;
  try { return !!(await (await caches.open(CACHE_NAME)).match(MAP_URL)); } catch { return false; }
}

export async function remove() {
  if (hasCaches()) await caches.delete(CACHE_NAME);
}

/** Download the map file into Cache Storage. onProgress(receivedBytes, totalBytes|0). */
export async function download(onProgress = () => {}) {
  if (!hasCaches()) throw new Error('Cache Storage is not available');
  const res = await fetch(MAP_URL, { cache: 'no-store' });
  if (!res.ok || !res.body) throw new Error(`map download failed: ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress(got, total);
  }
  const blob = new Blob(chunks, { type: 'application/octet-stream' });
  const cache = await caches.open(CACHE_NAME);
  await cache.put(MAP_URL, new Response(blob, { headers: { 'content-length': String(got), 'content-type': 'application/octet-stream' } }));
  return got;
}

export async function savedSize() {
  if (!hasCaches()) return 0;
  const hit = await (await caches.open(CACHE_NAME)).match(MAP_URL);
  return hit ? Number(hit.headers.get('content-length')) || (await hit.clone().blob()).size : 0;
}

/** A pmtiles `Source` backed by a fully loaded ArrayBuffer. */
export class BufferSource {
  constructor(buffer, key = 'offline-map') { this.buffer = buffer; this.key = key; }
  getKey() { return this.key; }
  async getBytes(offset, length) { return { data: this.buffer.slice(offset, offset + length) }; }
}

/** Returns a PMTiles object if the offline copy exists, otherwise null. */
export async function offlineArchive(PMTiles) {
  if (isNative()) {
    // The app package already contains the map; read it fully once (no HTTP range support is assumed in the app shell).
    const res = await fetch(MAP_URL);
    if (!res.ok) throw new Error(`bundled map: ${res.status}`);
    return new PMTiles(new BufferSource(await res.arrayBuffer()));
  }
  if (!(await isDownloaded())) return null;
  const hit = await (await caches.open(CACHE_NAME)).match(MAP_URL);
  return new PMTiles(new BufferSource(await hit.arrayBuffer()));
}

export function formatMB(bytes, lang) {
  const n = (bytes / 1024 / 1024).toFixed(bytes > 20 * 1024 * 1024 ? 0 : 1);
  return `${lang === 'en' ? n : n.replace('.', ',')} MB`;
}
