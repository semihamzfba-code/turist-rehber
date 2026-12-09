// Today's weather from Open-Meteo (free, no key). Returns the last saved result when offline; null if there is none.
const KEY = 'weather.v1';

export function codeGroup(c) {
  if (c === 0) return 0;
  if (c <= 3) return 1;
  if (c === 45 || c === 48) return 2;
  if (c >= 51 && c <= 57) return 3;
  if ((c >= 61 && c <= 67)) return 4;
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 5;
  if (c >= 80 && c <= 82) return 6;
  if (c >= 95) return 7;
  return 1;
}

export async function getWeather(city, [lat, lon], { fetchFn = globalThis.fetch, store = globalThis.localStorage, now = Date.now() } = {}) {
  let saved = null;
  try { saved = JSON.parse(store.getItem(KEY)); } catch { /* ignore */ }
  const mine = saved && saved.city === city ? saved : null;
  if (mine && now - mine.at < 30 * 60 * 1000) return { ...mine, fresh: true };
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto&forecast_days=1`;
    const r = await fetchFn(u);
    if (!r.ok) throw new Error('weather ' + r.status);
    const j = await r.json();
    const out = { city, at: now, temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, wind: Math.round(j.current.wind_speed_10m),
      max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), uv: Math.round(j.daily.uv_index_max[0]), sea: null };
    try {
      const m = await fetchFn(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=sea_surface_temperature&timezone=auto`);
      if (m.ok) { const s = (await m.json()).current?.sea_surface_temperature; if (Number.isFinite(s)) out.sea = Math.round(s); }
    } catch { /* sea temperature is optional */ }
    try { store.setItem(KEY, JSON.stringify(out)); } catch { /* ignore */ }
    return { ...out, fresh: true };
  } catch {
    return mine ? { ...mine, fresh: false } : null;
  }
}
