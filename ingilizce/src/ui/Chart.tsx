/** Writing Task 1 görselleri: çizgi, sütun, tablo ve süreç. Sayılar ayrıca tablo olarak da açılır. */
import { useState } from 'react';
import type { IeltsChart } from '../lib/types.ts';

const nice = (m: number) => [10, 20, 40, 60, 80, 100, 200].find((x) => x >= m) ?? Math.ceil(m / 100) * 100;

function Table({ c }: { c: IeltsChart }) {
  return <div className="scroll"><table lang="en"><thead><tr><th />{c.series!.map(([n]) => <th key={n} scope="col">{n}</th>)}</tr></thead>
    <tbody>{c.x!.map((x, i) => <tr key={x}><th scope="row">{x}</th>{c.series!.map(([n, v]) => <td key={n}>{v[i]}</td>)}</tr>)}</tbody></table></div>;
}

export function Task1Chart({ c }: { c: IeltsChart }) {
  const [on, setOn] = useState<number>();
  if (c.type === 'process') return <ol className="process" lang="en">{c.steps!.map((s) => <li key={s}>{s}</li>)}</ol>;
  if (c.type === 'table') return <figure className="card"><figcaption lang="en">{c.unit}</figcaption><Table c={c} /></figure>;
  const W = 290, H = 220, L = 30, B = 186, T = 16, R = c.type === 'line' ? 12 + 7.5 * Math.max(...c.series!.map((s) => s[0].length)) : 4;
  const max = nice(Math.max(...c.series!.flatMap((s) => s[1])));
  const y = (v: number) => B - ((B - T) * v) / max;
  const n = c.x!.length, step = (W - L - R) / (c.type === 'line' ? n - 1 : n);
  const x = (i: number) => (c.type === 'line' ? L + 4 + step * i * ((W - L - R - 4) / (W - L - R)) : L + step * i + step / 2);
  const k = c.series!.length, bw = Math.min(24, (step - 10) / k);
  return (
    <figure className="card">
      <figcaption lang="en">{c.unit}</figcaption>
      <p className="legend" lang="en">{c.series!.map(([s], i) => <span key={s}><i className={`s${i + 1}`} />{s}</span>)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Grafik: ${c.series!.map((s) => s[0]).join(', ')}. Sayılar aşağıdaki tabloda.`} onMouseLeave={() => setOn(undefined)}>
        {[0, max / 2, max].map((v) => <g key={v}><path d={`M${L} ${y(v)}H${W - R}`} className="grid" /><text x={L - 5} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {c.type === 'line' ? c.series!.map(([s, v], i) => <g key={s} className={`s${i + 1}`}>
          <polyline points={v.map((p, j) => `${x(j)},${y(p)}`).join(' ')} className="ln" />
          {v.map((p, j) => <circle key={j} cx={x(j)} cy={y(p)} r="4" />)}
          <text x={W - R + 8} y={y(v[n - 1]) + 4} className="val">{s}</text></g>)
          : c.series!.map(([s, v], i) => <g key={s} className={`s${i + 1}`}>{v.map((p, j) => { const h = B - y(p), r = Math.min(4, h), x0 = x(j) - (k * bw) / 2 + i * bw + 1, w = bw - 2; return <g key={j}><path className="bx" d={`M${x0} ${B}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} /><text x={x0 + w / 2} y={y(p) - 4} textAnchor="middle" className="val">{p}</text></g>; })}</g>)}
        {c.x!.map((t, i) => <g key={t}>
          <text x={x(i)} y={B + 18} textAnchor="middle">{t}</text>
          {on === i && <path d={`M${x(i)} ${T}V${B}`} className="cross" />}
          <rect x={x(i) - step / 2} y={T} width={step} height={H - T} fill="transparent" onMouseEnter={() => setOn(i)} onClick={() => setOn(i)} /></g>)}
      </svg>
      <p className="sub" lang="en" role="status">{on === undefined ? '' : `${c.x![on]}: ${c.series!.map(([s, v]) => `${s} ${v[on]}`).join(', ')}`}</p>
      <details><summary>Sayıları tablo olarak göster</summary><Table c={c} /></details>
    </figure>
  );
}
