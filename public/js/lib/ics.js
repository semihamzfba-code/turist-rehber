// Builds an iCalendar (.ics) file for one event. All-day when no time is given. Pure and unit-tested.
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const d8 = (iso) => iso.replace(/-/g, '');
const addDay = (iso) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + 1)); return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`; };
function fold(line) {
  const out = []; let s = line;
  while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); }
  out.push(s); return out.join('\r\n');
}

/** ev: { id, ad, mekan, baslangic:'YYYY-MM-DD', bitis, saat:'HH:MM'|null, lat, lng, resmi_link }; description: plain text. */
export function makeIcs(ev, description = '', now = new Date()) {
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Turkiye Cep Rehberi//Events//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${ev.id}@turist-rehber`, `DTSTAMP:${stamp}`];
  if (ev.saat) {
    const [h, m] = ev.saat.split(':').map(Number);
    lines.push(`DTSTART:${d8(ev.baslangic)}T${pad(h)}${pad(m)}00`);
    // a timed event lasts 2 hours on its first day by default (end time is not stored)
    const end = h + 2;
    lines.push(end < 24 ? `DTEND:${d8(ev.baslangic)}T${pad(end)}${pad(m)}00` : `DTEND:${addDay(ev.baslangic)}T${pad(end - 24)}${pad(m)}00`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${d8(ev.baslangic)}`, `DTEND;VALUE=DATE:${addDay(ev.bitis)}`);
  }
  lines.push(`SUMMARY:${esc(ev.ad)}`);
  if (ev.mekan) lines.push(`LOCATION:${esc(ev.mekan)}`);
  const desc = [description, ev.resmi_link].filter(Boolean).join('\n');
  if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
  if (ev.resmi_link) lines.push(`URL:${ev.resmi_link}`);
  if (Number.isFinite(ev.lat) && Number.isFinite(ev.lng)) lines.push(`GEO:${ev.lat};${ev.lng}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** The day ranges used by the tabs. Dates are local 'YYYY-MM-DD'. */
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function rangeFor(tab, today = new Date()) {
  const start = iso(today);
  if (tab === 'today') return [start, start];
  if (tab === 'week') { const e = new Date(today); e.setDate(e.getDate() + 6); return [start, iso(e)]; }
  const e = new Date(today.getFullYear(), today.getMonth() + 1, 0); return [start, iso(e)];
}
/** An event overlaps the range when it starts before the range ends and ends after it starts; past events never show. */
export const inRange = (ev, [a, b], today = iso(new Date())) => ev.bitis >= today && ev.baslangic <= b && ev.bitis >= a;
