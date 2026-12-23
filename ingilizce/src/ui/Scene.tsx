import type { ReactNode } from 'react';
import type { Picture } from '../lib/types.ts';

const S = { stroke: '#22333b', strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
function person(hair: string, top: string, skirt: boolean): ReactNode {
  return <g {...S}>
    <path d={skirt ? 'M12 74l-3 34M28 74l3 34' : 'M15 72v36M25 72v36'} strokeWidth="5" />
    <path d={skirt ? 'M10 36h20l8 42H2z' : 'M8 36h24v38H8z'} fill={top} />
    <path d="M8 40L1 62M32 40l7 22" strokeWidth="4" />
    <circle cx="20" cy="20" r="13" fill="#f2c9a1" />
    <path d={skirt ? 'M6 34C2 2 38 2 34 34c-3-6-2-14-5-18-6 3-12 3-18 0-3 4-2 12-5 18z' : 'M7 18C7 0 33 0 33 18c-8-5-18-5-26 0z'} fill={hair} />
    <path d="M15 25q5 4 10 0" fill="none" /><path d="M15 19v1M25 19v1" strokeWidth="3" />
  </g>;
}
const DRAW: Record<string, ReactNode> = {
  man: person('#4a3428', '#2f7f86', false),
  woman: person('#7a3e2b', '#d9694a', true),
  child: <g transform="scale(.66)">{person('#2b2b2b', '#f2b134', false)}</g>,
  window: <g {...S}><rect width="60" height="56" fill="#bfe3ef" /><path d="M30 0v56M0 28h60" /></g>,
  bed: <g {...S}><path d="M2 0v60M112 28v32" strokeWidth="5" /><rect x="2" y="28" width="110" height="20" fill="#7fb7be" /><rect x="8" y="16" width="30" height="13" rx="5" fill="#fff" /></g>,
  table: <g {...S}><rect width="100" height="9" fill="#c08a53" /><path d="M9 9v58M91 9v58" strokeWidth="5" /></g>,
  chair: <g {...S}><path d="M3 0v70M31 38v32" strokeWidth="5" /><rect x="2" y="32" width="31" height="7" fill="#c08a53" /></g>,
  lamp: <g {...S}><path d="M6 0h16l7 22H-1z" fill="#ffd166" /><path d="M14 22v30M5 54h18" strokeWidth="3" /></g>,
  book: <g {...S}><rect width="30" height="7" fill="#d9694a" /><rect x="3" y="7" width="27" height="7" fill="#2f7f86" /></g>,
  dog: <g {...S}><path d="M10 22v18M38 22v18" strokeWidth="5" /><rect x="5" y="10" width="38" height="17" rx="8" fill="#b98352" /><circle cx="46" cy="9" r="9" fill="#b98352" /><path d="M41 1l-3 11M5 14L-3 4" strokeWidth="4" /><path d="M48 8v1" strokeWidth="3" /></g>,
  cat: <g {...S}><path d="M8 18v13M27 18v13" strokeWidth="4" /><rect x="4" y="10" width="28" height="13" rx="6" fill="#8f9aa3" /><path d="M27 1l3 5h6l3-5v13H27z" fill="#8f9aa3" /><path d="M4 14Q-7 10-3-2" fill="none" strokeWidth="3" /></g>,
  fridge: <g {...S}><rect width="58" height="128" rx="5" fill="#eef3f4" /><path d="M0 44h58M48 16v16M48 56v26" /></g>,
  bread: <g {...S}><path d="M0 19V9Q0 0 10 0h16q10 0 10 9v10z" fill="#d9a35f" /><path d="M11 5v6M18 5v6M25 5v6" /></g>,
  apple: <g {...S}><circle cx="9" cy="11" r="8" fill="#cf3f36" /><path d="M9 3q1-5 5-5" fill="none" /></g>,
  cup: <g {...S}><path d="M0 4h17v16H3z" fill="#fff" /><path d="M17 7q8 0 6 5t-7 4" fill="none" /></g>,
  bag: <g {...S}><path d="M8 12q0-12 9-12t9 12" fill="none" /><path d="M0 12h34l-3 28H3z" fill="#7a5ba6" /></g>,
  house: <g {...S}><rect x="8" y="42" width="80" height="60" fill="#f6e3b8" /><path d="M0 44L48 4l48 40z" fill="#c4523a" /><rect x="40" y="68" width="18" height="34" fill="#7a5436" /><rect x="16" y="56" width="16" height="16" fill="#bfe3ef" /><rect x="66" y="56" width="16" height="16" fill="#bfe3ef" /></g>,
  shop: <g {...S}><rect x="2" y="24" width="92" height="73" fill="#fff" /><path d="M-2 26h100l-6-20H4z" fill="#2f7f86" /><text x="48" y="22" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" stroke="none">SHOP</text><rect x="10" y="40" width="44" height="34" fill="#bfe3ef" /><rect x="64" y="46" width="20" height="51" fill="#7a5436" /></g>,
  tree: <g {...S}><path d="M25 60v38" strokeWidth="8" /><circle cx="25" cy="36" r="29" fill="#5d9c59" /></g>,
  car: <g {...S}><path d="M0 22h12L26 4h34l14 18h18v18H0z" fill="#cf3f36" /><path d="M30 9h12v12H21zM46 9h11l9 12H46z" fill="#bfe3ef" /><circle cx="20" cy="41" r="8" fill="#333" /><circle cx="72" cy="41" r="8" fill="#333" /></g>,
  ball: <g {...S}><circle cx="10" cy="10" r="10" fill="#f2b134" /><path d="M0 10h20M10 0v20" /></g>,
  doctor: person('#3a3a3a', '#fff', false),
  sick: <g {...S}><path d="M2 0v60M112 28v32" strokeWidth="5" /><rect x="6" y="14" width="34" height="15" rx="5" fill="#fff" /><circle cx="24" cy="10" r="10" fill="#f2c9a1" /><path d="M14 8Q16-3 26-1q9 1 9 9-10-4-21 0z" fill="#2b2b2b" /><path d="M20 11v.1M28 11v.1" strokeWidth="3" /><path d="M20 17q4-3 8 0" fill="none" /><path d="M2 28q14-10 34-8 40 0 76 8v20H2z" fill="#7fb7be" /></g>,
  computer: <g {...S}><rect width="46" height="32" rx="3" fill="#22333b" /><rect x="4" y="4" width="38" height="24" fill="#bfe3ef" /><path d="M23 32v8M12 41h22" strokeWidth="4" /></g>,
  clock: <g {...S}><circle cx="19" cy="19" r="18" fill="#fff" /><path d="M19 8v11l8 5" fill="none" strokeWidth="3" /></g>,
  medicine: <g {...S}><rect x="2" y="7" width="18" height="24" rx="3" fill="#d9694a" /><rect x="4" width="14" height="7" fill="#fff" /><rect x="2" y="14" width="18" height="9" fill="#fff" /></g>,
  parasol: <g {...S}><path d="M46 8v104" strokeWidth="4" /><path d="M0 40Q46-28 92 40z" fill="#d9694a" /><path d="M30 40Q34 10 46 6q12 4 16 34z" fill="#fff" /></g>,
  boat: <g {...S}><path d="M0 44h84l-14 20H14z" fill="#c4523a" /><path d="M42 0v44" strokeWidth="4" /><path d="M46 4l28 34H46z" fill="#fff" /></g>,
  plane: <g {...S}><path d="M4 22q0-10 14-10h82q18 0 24 12-4 10-20 10H20Q4 34 4 22z" fill="#fff" /><path d="M58 26L34 52h16l34-26zM12 14L2 0h12l14 13z" fill="#2f7f86" /><path d="M44 20h.1M58 20h.1M72 20h.1M86 20h.1" strokeWidth="5" /></g>,
  suitcase: <g {...S}><path d="M12 10V0h14v10" fill="none" /><rect y="10" width="38" height="42" rx="4" fill="#7a5ba6" /><path d="M10 10v42M28 10v42M8 55h.1M30 55h.1" strokeWidth="3" /></g>,
  gate: <g {...S}><rect width="74" height="28" rx="4" fill="#f2b134" /><text x="37" y="19" textAnchor="middle" fontSize="14" fontWeight="700" fill="#22333b" stroke="none">GATE 4</text></g>,
  plate: <g {...S}><ellipse cx="22" cy="12" rx="22" ry="7" fill="#fff" /><path d="M10 10Q20-4 34 9z" fill="#e0a458" /></g>,
  bank: <g {...S}><rect x="2" y="34" width="116" height="80" fill="#eef3f4" /><path d="M-3 34L60 2l63 32z" fill="#8f9aa3" /><text x="60" y="29" textAnchor="middle" fontSize="13" fontWeight="700" fill="#22333b" stroke="none">BANK</text><path d="M16 38v74M104 38v74" stroke="#8f9aa3" strokeWidth="8" /><rect x="46" y="62" width="28" height="52" fill="#7a5436" /></g>,
  cashmachine: <g {...S}><rect width="42" height="84" rx="4" fill="#2f7f86" /><rect x="7" y="9" width="28" height="20" fill="#bfe3ef" /><path d="M11 40h20M11 48h20M9 62h24" strokeWidth="3" stroke="#fff" /></g>,
  bike: <g {...S}><circle cx="14" cy="34" r="13" fill="none" /><circle cx="62" cy="34" r="13" fill="none" /><path d="M14 34l14-22h22l12 22M28 12l12 22H14M40 34L50 12l-3-8h9M23 8h10" fill="none" strokeWidth="3" /></g>,
  tent: <g {...S}><path d="M0 62L48 0l48 62z" fill="#f2b134" /><path d="M48 0L34 62h28z" fill="#7a5436" /></g>,
  mountain: <g {...S}><path d="M0 100L70 0l70 100z" fill="#8f9aa3" /><path d="M70 0L49 30l12-4 9 10 9-10 12 4z" fill="#fff" /></g>,
  backpack: <g {...S}><path d="M8 8Q16-6 24 8" fill="none" /><rect y="6" width="32" height="38" rx="9" fill="#2f7f86" /><rect x="6" y="24" width="20" height="13" rx="3" fill="#7fb7be" /></g>,
  cloud: <g {...S}><path d="M22 44a17 17 0 0 1 3-33 25 25 0 0 1 46 3 15 15 0 0 1 9 30z" fill="#8f9aa3" /><path d="M26 54l-6 16M44 54l-6 16M62 54l-6 16M80 54l-6 16" stroke="#3f7fa6" strokeWidth="3" /></g>,
  umbrella: <g {...S}><path d="M44 4v96q0 9-8 7" fill="none" strokeWidth="3" /><path d="M4 38Q8 4 44 4t40 34q-10-8-20 0-10-8-20 0-10-8-20 0-10-8-20 0z" fill="#cf3f36" /></g>,
  phone: <g {...S}><rect width="13" height="24" rx="3" fill="#22333b" /><rect x="3" y="4" width="7" height="14" fill="#bfe3ef" /></g>,
  flowers: <g {...S}><path d="M8 20h18l-3 19H11z" fill="#7fb7be" /><path d="M17 20V6M14 20L7 8M20 20l7-12" /><circle cx="17" cy="4" r="5" fill="#cf3f36" /><circle cx="6" cy="7" r="5" fill="#f2b134" /><circle cx="28" cy="7" r="5" fill="#d9694a" /></g>,
  chef: <g>{person('#4a3428', '#fff', false)}<path d="M8 12h24V2q6-3 3-8-4-6-10-3-5-6-10 0-7-2-9 4-1 5 2 7z" fill="#fff" {...S} /></g>,
  waiter: person('#2b2b2b', '#22333b', false),
  pot: <g {...S}><path d="M4 10h36v25H4z" fill="#8f9aa3" /><path d="M0 16h4M40 16h5M2 10h40M22 10V5" strokeWidth="4" /><path d="M14 0q4-5 0-10M28 0q4-5 0-10" fill="none" /></g>,
  bowl: <g {...S}><path d="M0 0h32q-2 15-16 15T0 0z" fill="#d9694a" /></g>,
  board: <g {...S}><rect width="160" height="66" rx="5" fill="#22333b" /><text x="80" y="25" textAnchor="middle" fontSize="13" fill="#fff" stroke="none">BERLIN 09:15</text><text x="80" y="50" textAnchor="middle" fontSize="17" fontWeight="700" fill="#ff9d8a" stroke="none">CANCELLED</text></g>,
  ladder: <g {...S}><path d="M22 0L0 140M44 0l22 140M20 20h27M16 45h35M12 70h43M8 95h51M4 120h59" fill="none" stroke="#c08a53" strokeWidth="5" /></g>,
  fallen: <g transform="translate(0 38) rotate(-90)">{person('#4a3428', '#2f7f86', false)}</g>,
  wetsign: <g {...S}><path d="M18 0L0 52h36z" fill="#f2b134" /><path d="M18 17v16M18 41v.1" strokeWidth="4" /></g>,
  papers: <g {...S}><path d="M0 8L4 0h22l-3 8z" fill="#fff" /></g>,
  cake: <g {...S}><rect y="14" width="48" height="20" rx="4" fill="#f6e3b8" /><path d="M0 20q6 8 12 0t12 0 12 0 12 0v-4H0z" fill="#d9694a" /><path d="M14 14V4M24 14V4M34 14V4" strokeWidth="3" /></g>,
  cow: <g {...S}><path d="M12 28v20M22 28v20M42 28v20M52 28v20" strokeWidth="5" /><rect x="6" y="8" width="52" height="25" rx="9" fill="#fff" /><path d="M16 9h12q2 12-6 12t-6-12zM38 33q0-12 8-12t8 9z" fill="#22333b" /><rect x="54" y="2" width="18" height="20" rx="7" fill="#fff" /><path d="M56 3l-4-5M70 3l4-5M59 9h.1M67 9h.1M60 17h6" /></g>,
  sun: <g><circle cx="14" cy="14" r="14" fill="#f2b134" /></g>,
};
export const DRAWABLE = Object.keys(DRAW);

export function Scene({ p }: { p: Picture }) {
  return (
    <svg className="scene" viewBox="0 0 340 255" role="img" aria-label={p.title}>
      {p.bg === 'room'
        ? <><rect width="340" height="255" fill="#fbf1dd" /><rect y="196" width="340" height="59" fill="#dcbf94" /></>
        : p.bg === 'lake' ? <><rect width="340" height="255" fill="#d5edf5" /><rect y="140" width="340" height="40" fill="#5fb0c9" /><rect y="172" width="340" height="83" fill="#a9cf9a" /></>
        : p.bg === 'beach' ? <><rect width="340" height="255" fill="#d5edf5" /><rect y="110" width="340" height="70" fill="#5fb0c9" /><rect y="172" width="340" height="83" fill="#f0d9a4" /></>
        : <><rect width="340" height="255" fill="#d5edf5" /><rect y="180" width="340" height="75" fill="#a9cf9a" />{p.road && <rect y="205" width="340" height="50" fill="#b9bfc2" />}</>}
      {p.items.map(([k, x, y], i) => <g key={i} transform={`translate(${x} ${y})`}>{DRAW[k]}</g>)}
    </svg>
  );
}
