// Loads the vendored Leaflet on demand (used by the admin location picker and the hotel picker).
let leaflet = null;
export function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  leaflet ||= new Promise((ok, no) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../vendor/leaflet/leaflet.css', import.meta.url).href; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = new URL('../../vendor/leaflet/leaflet.js', import.meta.url).href; s.onload = () => ok(window.L); s.onerror = no; document.head.appendChild(s);
  });
  return leaflet;
}
