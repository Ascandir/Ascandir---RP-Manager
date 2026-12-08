#!/usr/bin/env node
/* Erzeugt die gezeichneten Schulkarten der Zaubererwelt (SVG) aus den Raumdaten in src/worlds/wizarding.js.
   Aufruf:  node tools/schoolmaps.js   →  src/worlds/wizarding/maps/<schule>_<deck>.svg
   Koordinaten im SVG = Rasterfelder des Housing-Decks, damit Karte und anklickbare Räume genau übereinanderliegen.
   Alles eigene Zeichnungen (Formen, Muster, Symbole) – keine fremden Grafiken. */
'use strict';
const fs = require('fs'), path = require('path');
global.window = global;
require('../src/worlds/wizarding.js');
const PLANS = global.window.IAM_WORLDS.wizarding._plans;
const OUT = path.join(__dirname, '..', 'src', 'worlds', 'wizarding', 'maps');

// ------------------------------------------------------------------ Hilfen
const f2 = v => Math.round(v * 100) / 100;
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296); }
const attrs = o => Object.entries(o).filter(([, v]) => v != null && v !== false).map(([k, v]) => `${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${typeof v === 'number' ? f2(v) : v}"`).join(' ');
const el = (tag, o, inner) => inner == null ? `<${tag} ${attrs(o)}/>` : `<${tag} ${attrs(o)}>${inner}</${tag}>`;
const rect = (x, y, w, h, o) => el('rect', Object.assign({ x, y, width: w, height: h }, o));
const circ = (cx, cy, r, o) => el('circle', Object.assign({ cx, cy, r }, o));
const ell = (cx, cy, rx, ry, o) => el('ellipse', Object.assign({ cx, cy, rx, ry }, o));
const line = (x1, y1, x2, y2, o) => el('line', Object.assign({ x1, y1, x2, y2 }, o));
const poly = (pts, o) => el('polygon', Object.assign({ points: pts.map(p => f2(p[0]) + ',' + f2(p[1])).join(' ') }, o));
const pline = (pts, o) => el('polyline', Object.assign({ points: pts.map(p => f2(p[0]) + ',' + f2(p[1])).join(' '), fill: 'none' }, o));
const pathEl = (d, o) => el('path', Object.assign({ d }, o));
const g = (inner, o) => el('g', o || {}, inner);
function bbox(rects) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, w, h] of rects) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
const big = rects => rects.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0];
// glatte, unregelmäßige Form (See, Wald, Insel) innerhalb eines Rechtecks
function blob(x, y, w, h, seed, rough = 0.12, n = 26) {
  const r = rng(seed), cx = x + w / 2, cy = y + h / 2, pts = [];
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const k = 1 - rough + rough * (0.5 * Math.sin(a * 2 + ph[0]) + 0.3 * Math.sin(a * 3 + ph[1]) + 0.2 * Math.sin(a * 5 + ph[2]) + 0.6 * (r() - 0.5));
    pts.push([cx + Math.cos(a) * w / 2 * Math.min(1, k), cy + Math.sin(a) * h / 2 * Math.min(1, k)]);
  }
  return smooth(pts, true);
}
function smooth(pts, closed) { // Catmull-Rom → Bézier
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f2(pts[0][0])},${f2(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += ` C${f2(p1[0] + (p2[0] - p0[0]) / 6)},${f2(p1[1] + (p2[1] - p0[1]) / 6)} ${f2(p2[0] - (p3[0] - p1[0]) / 6)},${f2(p2[1] - (p3[1] - p1[1]) / 6)} ${f2(p2[0])},${f2(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
// Außenkanten der Rasterfelder eines Raums, zu Linien zusammengefasst
function cellsOf(rects) { const s = new Set(); for (const [x, y, w, h] of rects) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) s.add(i + ',' + j); return s; }
function wallsOf(rects) {
  const c = cellsOf(rects), has = (i, j) => c.has(i + ',' + j), H = [], V = [];
  for (const k of c) { const [i, j] = k.split(',').map(Number);
    if (!has(i, j - 1)) H.push([j, i]); if (!has(i, j + 1)) H.push([j + 1, i]);
    if (!has(i - 1, j)) V.push([i, j]); if (!has(i + 1, j)) V.push([i + 1, j]); }
  const merge = (arr, horiz) => { const by = new Map(); for (const [a, b] of arr) { if (!by.has(a)) by.set(a, []); by.get(a).push(b); } const out = [];
    for (const [a, list] of by) { list.sort((p, q) => p - q); let s = list[0], e = s + 1; for (let k = 1; k <= list.length; k++) { if (list[k] === e) { e++; continue; } out.push(horiz ? [s, a, e, a] : [a, s, a, e]); s = list[k]; e = s + 1; } }
    return out; };
  return merge(H, true).concat(merge(V, false));
}
const rectsPath = rects => rects.map(([x, y, w, h]) => `M${x},${y}h${w}v${h}h${-w}Z`).join('');
// Türen: gemeinsame Kanten zweier Räume (≥ 2 Felder) bekommen eine Tür in der Mitte
function sharedEdges(a, b) {
  const ca = cellsOf(a.rects), cb = cellsOf(b.rects), out = [];
  for (const k of ca) { const [i, j] = k.split(',').map(Number);
    if (cb.has(i + 1 + ',' + j)) out.push({ v: true, x: i + 1, y: j }); if (cb.has(i + ',' + (j + 1))) out.push({ v: false, x: i, y: j + 1 }); }
  return out;
}

// ------------------------------------------------------------------ Muster & Filter
const DEFS = `
<filter id="shadow" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="0.18" dy="0.28" stdDeviation="0.28" flood-color="#000" flood-opacity="0.55"/></filter>
<filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.1" dy="0.15" stdDeviation="0.15" flood-color="#000" flood-opacity="0.45"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.35"/></filter>
<filter id="blur1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.6"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<pattern id="flag" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#8f877b"/><path d="M0,0H2M0,1H2M1,0V1M0,1V2M2,1V2" stroke="#6b6358" stroke-width="0.07"/><rect x="0.1" y="0.1" width="0.8" height="0.8" fill="#998f82" opacity="0.5"/><rect x="1.15" y="1.1" width="0.7" height="0.8" fill="#83796d" opacity="0.5"/></pattern>
<pattern id="flagDark" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#5f5a55"/><path d="M0,0H2M0,1H2M1,0V1M0,1V2M2,1V2" stroke="#45403b" stroke-width="0.08"/><rect x="1.1" y="0.1" width="0.8" height="0.8" fill="#6a645e" opacity="0.6"/></pattern>
<pattern id="flagGreen" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#3f5a4c"/><path d="M0,0H2M0,1H2M1,0V1M0,1V2M2,1V2" stroke="#2c4136" stroke-width="0.08"/></pattern>
<pattern id="wood" width="4" height="0.5" patternUnits="userSpaceOnUse"><rect width="4" height="0.5" fill="#8a5e3b"/><path d="M0,0.5H4M2.6,0V0.5" stroke="#5f3e25" stroke-width="0.05"/><rect y="0.05" width="4" height="0.12" fill="#9a6c46" opacity="0.6"/></pattern>
<pattern id="woodLight" width="4" height="0.5" patternUnits="userSpaceOnUse"><rect width="4" height="0.5" fill="#b48a5c"/><path d="M0,0.5H4M1.3,0V0.5" stroke="#8a643f" stroke-width="0.05"/></pattern>
<pattern id="tiles" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#d9d3c4"/><rect width="0.5" height="0.5" fill="#bfb6a3"/><rect x="0.5" y="0.5" width="0.5" height="0.5" fill="#bfb6a3"/></pattern>
<pattern id="tilesBlue" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#c8d6dc"/><rect width="0.5" height="0.5" fill="#a9bec8"/><rect x="0.5" y="0.5" width="0.5" height="0.5" fill="#a9bec8"/></pattern>
<pattern id="marble" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#d8d2c8"/><path d="M0,0L3,3M3,0L0,3" stroke="#c4bcb0" stroke-width="0.06"/><rect x="1.2" y="1.2" width="0.6" height="0.6" fill="#7d6a52" transform="rotate(45 1.5 1.5)"/></pattern>
<pattern id="carpetRed" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#7a1f26"/><circle cx="0.5" cy="0.5" r="0.12" fill="#c9973b" opacity="0.7"/></pattern>
<pattern id="carpetBlue" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#22385f"/><circle cx="0.5" cy="0.5" r="0.1" fill="#b08d57" opacity="0.7"/></pattern>
<pattern id="carpetYellow" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#a07a25"/><circle cx="0.5" cy="0.5" r="0.12" fill="#3a2a12" opacity="0.4"/></pattern>
<pattern id="carpetGreen" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#1d4a35"/><path d="M0,0.5H1M0.5,0V1" stroke="#a8b4ad" stroke-width="0.04" opacity="0.5"/></pattern>
<pattern id="carpetPurple" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#4a2a5a"/><circle cx="0.5" cy="0.5" r="0.1" fill="#d3b36a" opacity="0.6"/></pattern>
<pattern id="gravel" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#cbbd9a"/><circle cx="0.2" cy="0.3" r="0.06" fill="#a89a77"/><circle cx="0.7" cy="0.8" r="0.05" fill="#a89a77"/><circle cx="0.75" cy="0.25" r="0.04" fill="#e0d4b4"/></pattern>
<pattern id="cobble" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#6e6a66"/><circle cx="0.27" cy="0.27" r="0.22" fill="#86817b"/><circle cx="0.75" cy="0.3" r="0.2" fill="#7c7771"/><circle cx="0.3" cy="0.77" r="0.2" fill="#7f7a74"/><circle cx="0.77" cy="0.77" r="0.21" fill="#8a857e"/></pattern>
<pattern id="snowP" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#e8eef2"/><circle cx="0.4" cy="0.6" r="0.05" fill="#cfd9e0"/><circle cx="1.5" cy="1.4" r="0.06" fill="#d6e0e6"/></pattern>
<pattern id="goldStone" width="2" height="1" patternUnits="userSpaceOnUse"><rect width="2" height="1" fill="#c9a24a"/><path d="M0,0H2M0,1H2M1,0V0.5M0,0.5H2M0.5,0.5V1M1.5,0.5V1" stroke="#9b7a2f" stroke-width="0.06"/></pattern>
<pattern id="jadeP" width="1.5" height="1.5" patternUnits="userSpaceOnUse"><rect width="1.5" height="1.5" fill="#5fa37f"/><path d="M0,0.75H1.5M0.75,0V1.5" stroke="#3f7d5d" stroke-width="0.05"/><circle cx="0.75" cy="0.75" r="0.18" fill="#8fd1aa" opacity="0.5"/></pattern>
<pattern id="rockP" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#7d6a55"/><path d="M0,1.2L1,1L1.8,1.6L3,1.3M1,0V1M1.8,1.6L2,3" stroke="#5d4d3d" stroke-width="0.07" fill="none"/></pattern>
<pattern id="hatchDark" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="0.6" height="0.6" fill="#2a2630"/><line x1="0" y1="0" x2="0" y2="0.6" stroke="#38333f" stroke-width="0.18"/></pattern>
<radialGradient id="vign" cx="50%" cy="50%" r="70%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.55"/></radialGradient>
<radialGradient id="waterG" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#1f4a6e"/><stop offset="70%" stop-color="#2e6286"/><stop offset="100%" stop-color="#4f86a3"/></radialGradient>
<radialGradient id="waterCold" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#22394d"/><stop offset="80%" stop-color="#3b5d74"/><stop offset="100%" stop-color="#6f93a6"/></radialGradient>
<radialGradient id="roofCone" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#6c7a96"/><stop offset="100%" stop-color="#27304a"/></radialGradient>
<radialGradient id="lampLight" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffd27a" stop-opacity="0.55"/><stop offset="100%" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
<radialGradient id="crater" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#2a1d18"/><stop offset="60%" stop-color="#4b3a30"/><stop offset="100%" stop-color="#6e5a4a"/></radialGradient>
<linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c4d73"/><stop offset="1" stop-color="#143957"/></linearGradient>
`;

// ------------------------------------------------------------------ Hintergründe
function background(kind, W, H, seed) {
  const r = rng(seed); let s = '';
  const noise = (fill, filter = 'mottle') => rect(0, 0, W, H, { fill, filter: `url(#${filter})` });
  const scatter = (n, fn) => { let o = ''; for (let i = 0; i < n; i++) o += fn(r() * W, r() * H, r()); return o; };
  switch (kind) {
    case 'grass': case 'garden':
      s += rect(0, 0, W, H, { fill: kind === 'garden' ? '#6f8f4e' : '#5d7d43' }) + noise('#2f4a22') + noise('#a8c47a', 'grain');
      s += scatter(Math.round(W * H / 6), (x, y, k) => circ(x, y, 0.08 + k * 0.1, { fill: k > 0.5 ? '#7ea35a' : '#4b6b35', opacity: 0.6 }));
      break;
    case 'rock': s += rect(0, 0, W, H, { fill: '#26211f' }) + noise('#0f0c0b') + rect(0, 0, W, H, { fill: 'url(#rockP)', opacity: 0.25 }); break;
    case 'rockWarm': s += rect(0, 0, W, H, { fill: '#7a5a3c' }) + noise('#3d2a1a') + rect(0, 0, W, H, { fill: 'url(#rockP)', opacity: 0.35 }); break;
    case 'night':
      s += rect(0, 0, W, H, { fill: '#121a33' }) + noise('#060912');
      s += scatter(Math.round(W * H / 5), (x, y, k) => circ(x, y, 0.03 + k * 0.06, { fill: '#fff', opacity: 0.25 + k * 0.6 }));
      break;
    case 'snow': s += rect(0, 0, W, H, { fill: 'url(#snowP)' }) + noise('#8fa5b8'); break;
    case 'mountain':
      s += rect(0, 0, W, H, { fill: '#5d6b55' }) + noise('#2c3528');
      s += scatter(Math.round(W * H / 14), (x, y, k) => poly([[x, y - 0.5 - k], [x + 0.7 + k * 0.6, y + 0.5], [x - 0.7 - k * 0.6, y + 0.5]], { fill: '#6f7a68', opacity: 0.55 }));
      break;
    case 'jungleFloor': s += rect(0, 0, W, H, { fill: '#3e5a2c' }) + noise('#1c2c12') + noise('#9bbf5c', 'grain'); break;
    case 'sea':
      s += rect(0, 0, W, H, { fill: 'url(#seaG)' }) + noise('#0b2236');
      s += scatter(Math.round(W * H / 10), (x, y) => pathEl(`M${f2(x)},${f2(y)} q0.4,-0.25 0.8,0 q0.4,0.25 0.8,0`, { stroke: '#7fb3d4', strokeWidth: 0.07, fill: 'none', opacity: 0.5 }));
      break;
    default: // void: dunkler Stein (ungenutzter Bereich)
      s += rect(0, 0, W, H, { fill: '#1b1820' }) + rect(0, 0, W, H, { fill: 'url(#hatchDark)', opacity: 0.55 }) + noise('#000');
  }
  return s;
}

// ------------------------------------------------------------------ Bausteine für Räume
function walls(rects, o = {}) {
  const ws = wallsOf(rects), w = o.w || 0.42;
  const d = ws.map(([x1, y1, x2, y2]) => `M${x1},${y1}L${x2},${y2}`).join('');
  return pathEl(d, { stroke: o.dark || '#241e1a', strokeWidth: w, strokeLinecap: 'square', fill: 'none' }) +
    pathEl(d, { stroke: o.light || '#7b6d5d', strokeWidth: w * 0.3, strokeLinecap: 'square', fill: 'none', opacity: 0.8 });
}
const floor = (rects, fill, extra) => pathEl(rectsPath(rects), Object.assign({ fill }, extra || {}));
const torch = (x, y) => circ(x, y, 0.9, { fill: 'url(#lampLight)' }) + circ(x, y, 0.12, { fill: '#ffcf66' });
function table(x, y, w, h, o = {}) { return rect(x, y, w, h, { fill: o.fill || '#5a3a22', stroke: '#2e1d10', strokeWidth: 0.06, rx: 0.08, filter: 'url(#softShadow)' }); }
function bench(x, y, w, h) { return rect(x, y, w, h, { fill: '#6b4a2e', stroke: '#2e1d10', strokeWidth: 0.04 }); }
function chair(x, y, col = '#6b4a2e') { return rect(x - 0.22, y - 0.22, 0.44, 0.44, { fill: col, stroke: '#2e1d10', strokeWidth: 0.04, rx: 0.06 }); }
function armchair(x, y, col, rot = 0) { return g(rect(-0.4, -0.4, 0.8, 0.8, { fill: col, stroke: '#1d1209', strokeWidth: 0.05, rx: 0.18 }) + rect(-0.4, -0.4, 0.8, 0.22, { fill: '#000', opacity: 0.25, rx: 0.1 }), { transform: `translate(${f2(x)} ${f2(y)}) rotate(${rot})`, filter: 'url(#softShadow)' }); }
function bed(x, y, col = '#b93a3a', vert = true) { const w = vert ? 0.9 : 1.8, h = vert ? 1.8 : 0.9; return rect(x, y, w, h, { fill: '#4a3020', rx: 0.08 }) + rect(x + 0.08, y + 0.08, w - 0.16, h - 0.16, { fill: col, rx: 0.06 }) + rect(vert ? x + 0.12 : x + 0.12, vert ? y + 0.12 : y + 0.12, vert ? w - 0.24 : 0.4, vert ? 0.4 : h - 0.24, { fill: '#efe6d2', rx: 0.08 }); }
function shelf(x, y, w, h) {
  const r = rng(x * 7 + y), vert = h > w; let s = rect(x, y, w, h, { fill: '#4a2e18', filter: 'url(#softShadow)' });
  const n = Math.floor((vert ? h : w) / 0.22); const cols = ['#8b2f2f', '#2f5b8b', '#3f7a3f', '#8b6f2f', '#5a3a6b', '#a0522d'];
  for (let i = 0; i < n; i++) { const c = cols[Math.floor(r() * cols.length)]; s += vert ? rect(x + 0.05, y + 0.05 + i * 0.22, w - 0.1, 0.16, { fill: c }) : rect(x + 0.05 + i * 0.22, y + 0.05, 0.16, h - 0.1, { fill: c }); }
  return s;
}
function fireplace(x, y, dir = 'n') { // dir: Wand, an der der Kamin steht
  const w = 2, h = 0.7, t = { n: '', s: `rotate(180 ${x} ${y})`, w: `rotate(-90 ${x} ${y})`, e: `rotate(90 ${x} ${y})` }[dir];
  return g(circ(x, y + 1, 2.2, { fill: 'url(#lampLight)' }) + rect(x - w / 2, y - h / 2, w, h, { fill: '#4a4440', stroke: '#1d1a17', strokeWidth: 0.06 }) + rect(x - 0.6, y - 0.1, 1.2, 0.45, { fill: '#1d1410' }) + ell(x, y + 0.18, 0.45, 0.16, { fill: '#ff8a2a' }) + ell(x, y + 0.15, 0.25, 0.09, { fill: '#ffd66a' }), { transform: t });
}
function rug(x, y, w, h, pat) { return rect(x, y, w, h, { fill: `url(#${pat})`, stroke: '#c9a24a', strokeWidth: 0.08, rx: 0.15, opacity: 0.95 }); }
function plant(x, y, k = 1) { return circ(x, y, 0.38 * k, { fill: '#3f7a34', filter: 'url(#softShadow)' }) + circ(x - 0.1 * k, y - 0.1 * k, 0.2 * k, { fill: '#5fa04a' }); }
function cauldron(x, y) { return circ(x, y, 0.36, { fill: '#1c1c1c', stroke: '#555', strokeWidth: 0.06, filter: 'url(#softShadow)' }) + circ(x, y, 0.24, { fill: '#5ac46a', opacity: 0.85 }) + circ(x - 0.06, y - 0.06, 0.07, { fill: '#c8ffc8', opacity: 0.8 }); }
function tree(x, y, rad, col, r) { const c2 = col[1] || col[0]; return circ(x + 0.15, y + 0.2, rad, { fill: '#000', opacity: 0.3 }) + circ(x, y, rad, { fill: col[0] }) + circ(x - rad * 0.25, y - rad * 0.25, rad * 0.6, { fill: c2, opacity: 0.8 }) + (r && r() > 0.7 ? circ(x + rad * 0.3, y - rad * 0.1, rad * 0.25, { fill: '#000', opacity: 0.12 }) : ''); }
function conifer(x, y, rad, snow) { let s = circ(x + 0.12, y + 0.15, rad, { fill: '#000', opacity: 0.3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s += poly([[x, y], [x + Math.cos(a) * rad, y + Math.sin(a) * rad], [x + Math.cos(a + 0.6) * rad * 0.7, y + Math.sin(a + 0.6) * rad * 0.7]], { fill: i % 2 ? '#1f4a33' : '#2a5c40' }); } return s + circ(x, y, rad * 0.25, { fill: snow ? '#e8eef2' : '#3a6b4c' }); }
function stairs(x, y, w, h, dir) { // dir: Richtung „hinauf“
  let s = rect(x, y, w, h, { fill: '#7d766c' }); const vert = dir === 'n' || dir === 's', n = Math.floor((vert ? h : w) / 0.35);
  for (let i = 0; i <= n; i++) { const t = i / n, sh = 0.25 + 0.5 * (dir === 'n' || dir === 'w' ? 1 - t : t); s += vert ? line(x, y + t * h, x + w, y + t * h, { stroke: '#3c3731', strokeWidth: 0.07, opacity: sh }) : line(x + t * w, y, x + t * w, y + h, { stroke: '#3c3731', strokeWidth: 0.07, opacity: sh }); }
  const cx = x + w / 2, cy = y + h / 2, a = { n: 0, e: 90, s: 180, w: 270 }[dir];
  return s + g(poly([[0, -0.6], [0.45, 0], [0.15, 0], [0.15, 0.6], [-0.15, 0.6], [-0.15, 0], [-0.45, 0]], { fill: '#f3d27a', opacity: 0.85 }), { transform: `translate(${f2(cx)} ${f2(cy)}) rotate(${a})` });
}
function roundRoom(b, floorFill, inner, o = {}) {
  const r = Math.min(b.w, b.h) / 2 - 0.3, cx = b.cx, cy = b.cy;
  let s = circ(cx + 0.2, cy + 0.3, r + 0.35, { fill: '#000', opacity: 0.45, filter: 'url(#blur1)' });
  s += circ(cx, cy, r, { fill: floorFill });
  s += inner(cx, cy, r);
  s += circ(cx, cy, r, { fill: 'none', stroke: '#241e1a', strokeWidth: 0.55 }) + circ(cx, cy, r, { fill: 'none', stroke: o.rim || '#8a7a66', strokeWidth: 0.16 });
  // Fenster
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; s += line(cx + Math.cos(a) * (r - 0.2), cy + Math.sin(a) * (r - 0.2), cx + Math.cos(a) * (r + 0.25), cy + Math.sin(a) * (r + 0.25), { stroke: '#9fd0ff', strokeWidth: 0.22, opacity: 0.7 }); }
  return s;
}
function spiral(cx, cy, r) { let s = circ(cx, cy, r, { fill: '#6d665d', stroke: '#2b2622', strokeWidth: 0.06 }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s += line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, { stroke: '#2b2622', strokeWidth: 0.05 }); } return s + circ(cx, cy, r * 0.2, { fill: '#3a3530' }); }
function fountain(cx, cy, r) { return circ(cx, cy, r, { fill: '#b9b2a6', stroke: '#5a554d', strokeWidth: 0.1, filter: 'url(#softShadow)' }) + circ(cx, cy, r * 0.8, { fill: '#4f86a3' }) + circ(cx, cy, r * 0.25, { fill: '#cfc8bb' }) + circ(cx, cy, r * 0.5, { fill: 'none', stroke: '#bfe3f5', strokeWidth: 0.06, opacity: 0.7 }); }
function hedgeRect(x, y, w, h) { return rect(x, y, w, h, { fill: '#2f5a2a', rx: 0.3, filter: 'url(#softShadow)' }) + rect(x + 0.15, y + 0.12, w - 0.3, h * 0.35, { fill: '#4a7d3e', rx: 0.2, opacity: 0.6 }); }

// ------------------------------------------------------------------ Zeichenstile der Räume
// kleine Erkennungszeichen einzelner Klassenzimmer
function classExtra(id, b) {
  const x = b.x + b.w - 1.6, y = b.y + 1.4;
  if (id === 'dada') { let s = circ(x, y, 0.5, { fill: '#e8e0d0' }); for (let i = 0; i < 5; i++) s += line(x - 1 + i * 0.5, y + 0.3, x - 1.2 + i * 0.5, y + 1, { stroke: '#e8e0d0', strokeWidth: 0.08 }); return s + pathEl(`M${x - 1.4},${y}Q${x - 0.5},${y - 0.8} ${x + 0.4},${y}`, { stroke: '#e8e0d0', strokeWidth: 0.12, fill: 'none' }); }
  if (id === 'charms') { let s = ''; const r = rng('feath'); for (let i = 0; i < 8; i++) s += ell(b.x + 1.5 + r() * (b.w - 3), b.y + 2.5 + r() * (b.h - 3.5), 0.35, 0.1, { fill: '#f4f0e6', transform: `rotate(${f2(r() * 180)} ${f2(b.cx)} ${f2(b.cy)})`, opacity: 0.9 }); return s + rect(b.cx - 0.6, b.y + 1, 1.2, 0.9, { fill: '#7a5a34' }); }
  if (id === 'transf') { let s = ''; for (let i = 0; i < 3; i++) s += rect(b.x + b.w - 1.2, b.y + 2.5 + i * 1.3, 0.9, 0.9, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.08 }) + circ(b.x + b.w - 0.75, b.y + 2.95 + i * 1.3, 0.22, { fill: ['#c9b38a', '#9a9a9a', '#e0e0e0'][i] }); return s; }
  if (id === 'hist') return pathEl(`M${b.cx - 0.5},${b.y + 2}q0.5,-1 1,0v1.2l-0.25,-0.25l-0.25,0.25l-0.25,-0.25l-0.25,0.25z`, { fill: '#dfe8f2', opacity: 0.6, filter: 'url(#glow)' });
  return '';
}
let clipN = 0;
function stdRoom(room, fill, inner, o = {}) {
  const b = bbox(room.rects), id = 'clip' + (++clipN);
  return g(el('clipPath', { id }, pathEl(rectsPath(room.rects), {})) + floor(room.rects, '#000', { opacity: 0.5, transform: 'translate(0.2 0.3)', filter: 'url(#blur1)' }) + floor(room.rects, fill) + (inner ? g(inner(b, big(room.rects)), { clipPath: `url(#${id})` }) : '') + walls(room.rects, o));
}
const ART = {
  room: rm => stdRoom(rm, 'url(#flag)'),
  corridor: rm => stdRoom(rm, 'url(#flag)', b => { let s = rug(b.w > b.h ? b.x + 0.4 : b.cx - 0.6, b.w > b.h ? b.cy - 0.6 : b.y + 0.4, b.w > b.h ? b.w - 0.8 : 1.2, b.w > b.h ? 1.2 : b.h - 0.8, 'carpetRed'); const n = Math.max(2, Math.floor(Math.max(b.w, b.h) / 4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; s += b.w > b.h ? torch(b.x + t * b.w, b.y + 0.35) + torch(b.x + t * b.w, b.y + b.h - 0.35) : torch(b.x + 0.35, b.y + t * b.h) + torch(b.x + b.w - 0.35, b.y + t * b.h); } return s; }),
  stairs: rm => { const b = bbox(rm.rects); return g(floor(rm.rects, '#000', { opacity: 0.5, transform: 'translate(0.2 0.3)', filter: 'url(#blur1)' }) + stairs(b.x, b.y, b.w, b.h, b.h >= b.w ? 'n' : 'e') + walls(rm.rects)); },
  steps: rm => { const b = bbox(rm.rects); return g(stairs(b.x, b.y, b.w, b.h, 'n') + rect(b.x + 0.6, b.y, b.w - 1.2, 0.5, { fill: '#5a3a22' })); },
  hall: rm => stdRoom(rm, 'url(#flag)', b => { // Große Halle: vier Haustische längs, Lehrertisch quer, schwebende Kerzen
    let s = rect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, { fill: '#2b3a66', opacity: 0.18 });
    const tx = [0.17, 0.39, 0.61, 0.83], cols = ['#7a1f26', '#22385f', '#a07a25', '#1d4a35'];
    tx.forEach((t, i) => { const x = b.x + t * b.w; s += bench(x - 0.85, b.y + 4.2, 0.3, b.h - 5.3) + bench(x + 0.55, b.y + 4.2, 0.3, b.h - 5.3) + table(x - 0.5, b.y + 4, 1, b.h - 5) + rect(x - 0.12, b.y + 4.2, 0.24, b.h - 5.4, { fill: cols[i], opacity: 0.85 }); });
    s += rect(b.x + 1, b.y + 0.9, b.w - 2, 1.4, { fill: '#6b5a3a', opacity: 0.5 }) + table(b.x + 1.8, b.y + 1.2, b.w - 3.6, 0.9) + circ(b.cx, b.y + 1.65, 0.45, { fill: '#c9a24a', stroke: '#5a4320', strokeWidth: 0.08 });
    const r = rng('hall'); for (let i = 0; i < 70; i++) s += circ(b.x + 0.8 + r() * (b.w - 1.6), b.y + 2.6 + r() * (b.h - 3.2), 0.07, { fill: '#ffe3a0', opacity: 0.85, filter: 'url(#glow)' });
    return s;
  }),
  hallSmall: rm => stdRoom(rm, 'url(#flag)', b => { let s = ''; const n = Math.max(2, Math.floor(b.w / 3.2)); for (let i = 0; i < n; i++) { const x = b.x + (i + 0.5) * b.w / n; s += table(x - 0.45, b.y + 1.6, 0.9, b.h - 2.4); } s += table(b.x + 1, b.y + 0.6, b.w - 2, 0.7); return s + torch(b.x + 0.4, b.cy) + torch(b.x + b.w - 0.4, b.cy); }),
  parlour: rm => stdRoom(rm, 'url(#wood)', b => rug(b.x + 1, b.y + 1.4, b.w - 2, b.h - 2.2, 'carpetRed') + fireplace(b.cx, b.y + 0.5, 'n') + armchair(b.cx - 1.4, b.cy + 0.3, '#5a2a2a', 20) + armchair(b.cx + 1.4, b.cy + 0.3, '#5a2a2a', -20) + table(b.cx - 0.5, b.cy + 0.6, 1, 0.6)),
  entrance: rm => stdRoom(rm, 'url(#marble)', b => { const cols = ['#c0394b', '#4f8fe0', '#e8c547', '#3fa36b'], hx = [-3, -1, 1, 3]; let s = ''; hx.forEach((d, i) => { const x = b.cx + d, y = b.y + 1.3; s += rect(x - 0.35, y - 0.6, 0.7, 1.2, { fill: '#2a2a2a', rx: 0.25 }) + rect(x - 0.25, y - 0.1, 0.5, 0.6, { fill: cols[i], rx: 0.15 }) + circ(x, y + 2, 0.01, {}); }); for (const [dx, dy] of [[-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5]]) s += circ(b.cx + dx, b.cy + dy + 1, 0.45, { fill: '#9a9186', stroke: '#3a352f', strokeWidth: 0.08, filter: 'url(#softShadow)' }); return s + torch(b.x + 0.4, b.cy) + torch(b.x + b.w - 0.4, b.cy); }),
  court: rm => { const b = bbox(rm.rects); return g(floor(rm.rects, '#5d7d43') + floor(rm.rects, '#2f4a22', { filter: 'url(#mottle)' }) + rect(b.x + 0.4, b.y + 0.4, b.w - 0.8, b.h - 0.8, { fill: 'none', stroke: 'url(#flag)', strokeWidth: 1.6 }) + (() => { let s = ''; for (let i = 1; i < b.w / 2; i++) { s += circ(b.x + i * 2, b.y + 1.2, 0.22, { fill: '#8a8174' }) + circ(b.x + i * 2, b.y + b.h - 1.2, 0.22, { fill: '#8a8174' }); } for (let j = 1; j < b.h / 2; j++) { s += circ(b.x + 1.2, b.y + j * 2, 0.22, { fill: '#8a8174' }) + circ(b.x + b.w - 1.2, b.y + j * 2, 0.22, { fill: '#8a8174' }); } return s; })() + pathEl(`M${b.cx},${b.y + 1.6}V${b.y + b.h - 1.6}M${b.x + 1.6},${b.cy}H${b.x + b.w - 1.6}`, { stroke: 'url(#gravel)', strokeWidth: 1, fill: 'none' }) + fountain(b.cx, b.cy, 1.5) + walls(rm.rects, { w: 0.3 })); },
  forestroom: rm => stdRoom(rm, '#4d6b34', b => { const r = rng('c11'); let s = rect(b.x, b.y, b.w, b.h, { fill: '#2a3f1c', filter: 'url(#mottle)' }); for (let i = 0; i < 14; i++) s += tree(b.x + 0.6 + r() * (b.w - 1.2), b.y + 0.6 + r() * (b.h - 1.2), 0.45 + r() * 0.35, ['#2f5a2a', '#4a7d3e'], r); return s + circ(b.cx, b.cy, 0.8, { fill: '#c9b383', opacity: 0.6 }); }),
  store: rm => stdRoom(rm, 'url(#woodLight)', b => { let s = ''; for (let i = 0; i < Math.max(2, Math.floor(b.w * b.h / 3)); i++) { const r = rng(rm.id + i); s += rect(b.x + 0.3 + r() * (b.w - 1), b.y + 0.3 + r() * (b.h - 1), 0.5, 0.5, { fill: '#7a5a34', stroke: '#3a2a14', strokeWidth: 0.05 }); } return s + shelf(b.x + 0.2, b.y + 0.2, b.w - 0.4, 0.35); }),
  office: rm => stdRoom(rm, 'url(#wood)', b => shelf(b.x + 0.25, b.y + 0.25, b.w - 0.5, 0.45) + table(b.cx - 1, b.cy - 0.4, 2, 1) + chair(b.cx, b.cy + 1) + (b.h > 4 ? shelf(b.x + 0.25, b.y + 1, 0.45, b.h - 1.5) : '') + torch(b.x + b.w - 0.5, b.y + b.h - 0.5)),
  kitchen: rm => stdRoom(rm, 'url(#tiles)', b => { let s = ''; for (let i = 0; i < 5; i++) { const x = b.x + (i + 0.5) * b.w / 5; s += table(x - 0.45, b.y + 4, 0.9, b.h - 5.2, { fill: '#7a5a34' }); } s += fireplace(b.x + 3, b.y + 0.5, 'n') + fireplace(b.x + b.w - 3, b.y + 0.5, 'n'); for (let i = 0; i < 6; i++) s += cauldron(b.x + 1.3 + i * (b.w - 2.6) / 5, b.y + 2.4); return s + rect(b.x + 0.15, b.y + b.h - 0.6, b.w - 0.3, 0.45, { fill: '#5a3a22' }); }),
  commonH: rm => stdRoom(rm, 'url(#woodLight)', b => { let s = ell(b.cx, b.cy, b.w / 2 - 1, b.h / 2 - 1, { fill: 'url(#carpetYellow)', stroke: '#3a2a12', strokeWidth: 0.08 }); s += fireplace(b.cx, b.y + 0.5, 'n'); for (const [dx, dy, a] of [[-2.5, 0.5, 30], [2.5, 0.5, -30], [-1.5, 2.3, 10], [1.5, 2.3, -10]]) s += armchair(b.cx + dx, b.cy + dy, '#a07a25', a); for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2; s += plant(b.cx + Math.cos(t) * (b.w / 2 - 0.9), b.cy + Math.sin(t) * (b.h / 2 - 0.9), 0.9); } for (let i = 0; i < 4; i++) s += circ(b.x + b.w - 0.9, b.y + 1 + i * 0.75, 0.33, { fill: '#7a5a34', stroke: '#3a2a14', strokeWidth: 0.05 }); return s; }),
  commonS: rm => stdRoom(rm, 'url(#flagGreen)', b => { let s = ''; for (let i = 0; i < Math.floor(b.w / 3); i++) s += rect(b.x + 1 + i * 3, b.y + b.h - 0.35, 1.6, 0.3, { fill: '#5fd1a0', opacity: 0.85, filter: 'url(#glow)' }) + circ(b.x + 1.8 + i * 3, b.y + b.h - 1.5, 1.6, { fill: '#4fc08a', opacity: 0.12 }); s += rug(b.cx - 3.5, b.cy - 2, 7, 4, 'carpetGreen') + fireplace(b.cx, b.y + 0.5, 'n'); for (const [dx, dy, a] of [[-2.2, -0.3, 30], [2.2, -0.3, -30], [-2.5, 1.6, 0], [2.5, 1.6, 0]]) s += armchair(b.cx + dx, b.cy + dy, '#1f3d2c', a); for (let i = 0; i < 3; i++) s += circ(b.x + 1.2 + i * 1.2, b.y + 1.2, 0.18, { fill: '#9fe0c0', filter: 'url(#glow)' }); return s + shelf(b.x + b.w - 0.75, b.y + 1, 0.45, b.h - 3); }, { light: '#3f7a5d' }),
  potions: rm => stdRoom(rm, 'url(#flagDark)', b => { let s = shelf(b.x + 0.2, b.y + 0.2, b.w - 0.4, 0.45) + shelf(b.x + 0.2, b.y + 1, 0.45, b.h - 1.4); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = b.x + 2.3 + c * (b.w - 3.5) / 3, y = b.y + 3 + r * 2; s += table(x - 0.7, y - 0.3, 1.4, 0.6, { fill: '#3e2b1c' }) + cauldron(x - 0.35, y - 0.7) + cauldron(x + 0.35, y - 0.7); } return s + table(b.cx - 1.2, b.y + b.h - 1.3, 2.4, 0.8) + torch(b.x + b.w - 0.4, b.cy); }),
  chamber: rm => { const b = bbox(rm.rects); let s = floor(rm.rects, '#000', { opacity: 0.6, transform: 'translate(0.2 0.3)', filter: 'url(#blur1)' }) + floor(rm.rects, 'url(#flagDark)') + rect(b.x, b.y, b.w, b.h, { fill: '#0c2a1c', opacity: 0.35 });
    s += rect(b.cx - 0.9, b.y + 1, 1.8, b.h - 4, { fill: '#1d3a2a', opacity: 0.6 });
    for (let i = 0; i < 7; i++) { const y = b.y + 2.5 + i * (b.h - 8) / 6; for (const x of [b.x + 2, b.x + b.w - 2]) s += circ(x, y, 0.6, { fill: '#4a5a4f', stroke: '#1a221d', strokeWidth: 0.1, filter: 'url(#softShadow)' }) + pathEl(`M${x - 0.5},${y}q0.25,-0.5 0.5,0t0.5,0`, { stroke: '#8fcfa0', strokeWidth: 0.1, fill: 'none' }); }
    s += rect(b.cx - 2.5, b.y + b.h - 3.2, 5, 2.6, { fill: '#55605a', stroke: '#1a221d', strokeWidth: 0.12, filter: 'url(#shadow)' }) + ell(b.cx, b.y + b.h - 2.2, 1.2, 0.9, { fill: '#6d7a72' }) + circ(b.cx, b.y + b.h - 2.7, 0.3, { fill: '#88958d' });
    s += ell(b.cx, b.y + b.h - 4.4, 1.2, 0.5, { fill: '#2a4a3a', opacity: 0.7 });
    return g(s + walls(rm.rects, { light: '#3f6a52' })); },
  tunnel: rm => { const b = bbox(rm.rects); return g(floor(rm.rects, '#2a2420') + circ(b.cx, b.cy, Math.min(b.w, b.h) / 2 - 0.3, { fill: '#1a1512', stroke: '#4a5a4f', strokeWidth: 0.25 }) + (() => { let s = ''; const r = rng('bones'); for (let i = 0; i < 10; i++) { const x = b.x + 0.5 + r() * (b.w - 1), y = b.y + 0.5 + r() * (b.h - 1), a = r() * 180; s += g(rect(-0.25, -0.04, 0.5, 0.08, { fill: '#d9d2c0' }) + circ(-0.25, 0, 0.06, { fill: '#d9d2c0' }) + circ(0.25, 0, 0.06, { fill: '#d9d2c0' }), { transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(a)})` }); } return s; })() + walls(rm.rects)); },
  ward: rm => stdRoom(rm, 'url(#tiles)', b => { let s = ''; const n = Math.floor((b.w - 1) / 1.6); for (let i = 0; i < n; i++) { const x = b.x + 0.8 + i * 1.6; s += bed(x, b.y + 0.4, '#e8e8f2') + bed(x, b.y + b.h - 2.2, '#e8e8f2') + rect(x - 0.25, b.y + 0.4, 0.06, 1.8, { fill: '#d0d0e0', opacity: 0.6 }); } return s + table(b.cx - 1, b.cy - 0.4, 2, 0.8, { fill: '#e0e0e0' }) + rect(b.x + b.w - 1.4, b.cy - 1, 1, 2, { fill: '#7a5a34' }); }),
  classroom: rm => stdRoom(rm, 'url(#wood)', b => classExtra(rm.id, b) + (() => { let s = rect(b.x + 1, b.y + 0.25, b.w - 2, 0.3, { fill: '#2c3a2c', stroke: '#5a4320', strokeWidth: 0.06 }) + table(b.cx - 1, b.y + 1, 2, 0.9); const cols = Math.max(2, Math.floor((b.w - 2) / 2.2)), rows = Math.max(1, Math.floor((b.h - 3) / 1.6)); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = b.x + 1.2 + c * (b.w - 2.4) / cols, y = b.y + 2.8 + r * 1.6; s += table(x, y, 1.5, 0.6, { fill: '#6b4a2e' }) + chair(x + 0.4, y + 0.95) + chair(x + 1.1, y + 0.95); } return s + torch(b.x + 0.4, b.y + b.h - 0.6) + torch(b.x + b.w - 0.4, b.y + b.h - 0.6); })()),
  library: rm => stdRoom(rm, 'url(#wood)', b => { let s = ''; const n = Math.floor((b.w - 2) / 1.6); for (let i = 0; i < n; i++) s += shelf(b.x + 1 + i * 1.6, b.y + 0.6, 0.55, b.h - 3.4); s += shelf(b.x + 0.2, b.y + 0.2, b.w - 0.4, 0.35); for (let i = 0; i < 3; i++) s += table(b.x + 1.5 + i * (b.w - 4) / 2, b.y + b.h - 2.1, 2.2, 0.8) + circ(b.x + 2.6 + i * (b.w - 4) / 2, b.y + b.h - 1.7, 0.6, { fill: 'url(#lampLight)' }); return s; }),
  restricted: rm => stdRoom(rm, 'url(#flagDark)', b => { let s = ''; const n = Math.floor((b.w - 1) / 1.4); for (let i = 0; i < n; i++) s += shelf(b.x + 0.7 + i * 1.4, b.y + 0.5, 0.5, b.h - 1); return s + line(b.x, b.y + 0.15, b.x + b.w, b.y + 0.15, { stroke: '#b03030', strokeWidth: 0.12, strokeDasharray: '0.4 0.2' }) + rect(b.x, b.y, b.w, b.h, { fill: '#1a0f1f', opacity: 0.35 }); }),
  bath: rm => stdRoom(rm, 'url(#tilesBlue)', b => { let s = ''; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s += circ(b.cx + Math.cos(a) * 1.3, b.cy + Math.sin(a) * 1.3, 0.38, { fill: '#e8eef2', stroke: '#7a8a92', strokeWidth: 0.06 }); } s += circ(b.cx, b.cy, 0.7, { fill: '#c0ccd2', stroke: '#7a8a92', strokeWidth: 0.08 }) + pathEl(`M${b.cx - 0.3},${b.cy}q0.15,-0.25 0.3,0t0.3,0`, { stroke: '#2f6b4a', strokeWidth: 0.08, fill: 'none' }); for (let i = 0; i < Math.floor(b.w / 1.3); i++) s += rect(b.x + 0.3 + i * 1.3, b.y + 0.3, 1.1, 1.2, { fill: '#b9c6cc', stroke: '#6a7a82', strokeWidth: 0.05 }); return s + ell(b.x + 1.5, b.y + b.h - 1.2, 1, 0.5, { fill: '#7fb6d4', opacity: 0.6 }); }),
  trophy: rm => stdRoom(rm, 'url(#marble)', b => { let s = ''; for (let i = 0; i < Math.floor((b.w - 1) / 1.6); i++) { const x = b.x + 0.6 + i * 1.6; s += rect(x, b.y + 0.3, 1.2, 0.8, { fill: '#3a2a18', stroke: '#c9a24a', strokeWidth: 0.05 }) + circ(x + 0.6, b.y + 0.7, 0.22, { fill: '#e0c27a' }) + rect(x, b.y + b.h - 1.1, 1.2, 0.8, { fill: '#3a2a18', stroke: '#c9a24a', strokeWidth: 0.05 }) + circ(x + 0.6, b.y + b.h - 0.7, 0.22, { fill: '#cfd3d8' }); } return s + rect(b.cx - 1, b.cy - 0.6, 2, 1.2, { fill: '#3a2a18', stroke: '#c9a24a', strokeWidth: 0.08 }) + poly([[b.cx, b.cy - 0.45], [b.cx + 0.35, b.cy + 0.35], [b.cx - 0.35, b.cy + 0.35]], { fill: '#f3d27a' }); }),
  forbidden: rm => stdRoom(rm, 'url(#flagDark)', b => rect(b.x, b.y, b.w, b.h, { fill: '#200a0a', opacity: 0.35 }) + rect(b.x + b.w - 5, b.y + 0.4, 4.4, b.h - 0.8, { fill: '#3a2a20' }) + rect(b.x + b.w - 3.6, b.cy - 0.6, 1.2, 1.2, { fill: '#5a3a22', stroke: '#1d1209', strokeWidth: 0.1 }) + [[-0.9, -0.5], [-0.9, 0.5], [-0.3, 0]].map(([dx, dy]) => circ(b.x + b.w - 4.7 + dx + 1, b.cy + dy, 0.35, { fill: '#2a1d14' }) + circ(b.x + b.w - 4.6 + dx + 1.2, b.cy + dy - 0.1, 0.07, { fill: '#ff5a2a' })).join('') + line(b.x + b.w - 5, b.y, b.x + b.w - 5, b.y + b.h, { stroke: '#b03030', strokeWidth: 0.15 })),
  grandstairs: rm => { const b = bbox(rm.rects); const r = rng('gs'), id = 'clip' + (++clipN); let s = el('clipPath', { id }, pathEl(rectsPath(rm.rects), {})) + floor(rm.rects, '#000', { opacity: 0.5, transform: 'translate(0.2 0.3)', filter: 'url(#blur1)' }) + floor(rm.rects, '#14111a') + `<g clip-path="url(#${id})">`;
    for (let i = 0; i < 8; i++) { const y = b.y + 0.6 + i * (b.h - 2.2) / 7, ang = (r() - 0.5) * 50, x = b.x + 0.8 + r() * (b.w - 4.5); s += g(stairs(0, 0, 3.2, 1, 'e'), { transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(ang)} 1.6 0.5)`, filter: 'url(#shadow)' }); }
    for (let i = 0; i < 6; i++) s += rect(b.x + 0.15 + (i % 2) * (b.w - 0.75), b.y + 1 + i * (b.h - 2) / 6, 0.45, 1.4, { fill: '#5a4a3a', stroke: '#c9a24a', strokeWidth: 0.04 });
    return g(s + '</g>' + walls(rm.rects)); },
  rr: rm => stdRoom(rm, 'url(#flag)', b => { let s = rect(b.x, b.y, b.w, b.h, { fill: '#6a3d8a', opacity: 0.25 }); const r = rng('rr'); for (let i = 0; i < 22; i++) { const x = b.x + 0.6 + r() * (b.w - 1.6), y = b.y + 0.6 + r() * (b.h - 1.6); s += rect(x, y, 0.5 + r() * 0.8, 0.4 + r() * 0.6, { fill: ['#7a5a34', '#5a4a6a', '#8a6a3a', '#3a3a3a'][i % 4], stroke: '#1d1209', strokeWidth: 0.04, transform: `rotate(${f2(r() * 40 - 20)} ${f2(x)} ${f2(y)})` }); } return s + circ(b.cx, b.cy, 1.8, { fill: '#c9a0ff', opacity: 0.18, filter: 'url(#glow)' }); }),
  // Türme (rund)
  towerG: rm => roundRoom(bbox(rm.rects), 'url(#carpetRed)', (cx, cy, r) => fireplace(cx, cy - r + 0.7, 'n') + armchair(cx - 1.6, cy - 1, '#8b2a2a', 25) + armchair(cx + 1.6, cy - 1, '#8b2a2a', -25) + armchair(cx - 2, cy + 1, '#8b2a2a', 70) + table(cx - 0.6, cy - 0.3, 1.2, 0.8) + spiral(cx - r * 0.55, cy + r * 0.5, 1) + spiral(cx + r * 0.55, cy + r * 0.5, 1) + rect(cx - 0.4, cy + r - 0.7, 0.8, 0.5, { fill: '#c9a24a' }), { rim: '#c9a24a' }),
  towerR: rm => roundRoom(bbox(rm.rects), 'url(#carpetBlue)', (cx, cy, r) => { let s = ''; for (let i = 0; i < 30; i++) { const rr = rng('rav' + i); s += circ(cx + (rr() - 0.5) * r * 1.4, cy + (rr() - 0.5) * r * 1.4, 0.06, { fill: '#fff', opacity: 0.7 }); } return s + circ(cx, cy - r + 1.6, 0.8, { fill: '#e8e4dc', stroke: '#7a7268', strokeWidth: 0.08, filter: 'url(#softShadow)' }) + shelf(cx - r * 0.7, cy + 0.3, 0.5, 2.5) + shelf(cx + r * 0.7 - 0.5, cy + 0.3, 0.5, 2.5) + table(cx - 1, cy + 0.4, 2, 0.8) + armchair(cx - 1.5, cy - 1.2, '#2a4a7a', 20) + armchair(cx + 1.5, cy - 1.2, '#2a4a7a', -20) + spiral(cx, cy + r * 0.65, 0.9); }, { rim: '#b08d57' }),
  towerHead: rm => roundRoom(bbox(rm.rects), 'url(#carpetPurple)', (cx, cy, r) => { let s = table(cx - 1.4, cy - 0.8, 2.8, 1.3, { fill: '#5a3a1a' }) + chair(cx, cy - 1.4, '#7a1f26'); for (let i = 0; i < 12; i++) { const a = Math.PI * (0.15 + i / 11 * 0.7) + Math.PI; s += rect(cx + Math.cos(a) * (r - 0.6) - 0.3, cy + Math.sin(a) * (r - 0.6) - 0.3, 0.6, 0.6, { fill: '#c9a24a', stroke: '#5a4320', strokeWidth: 0.05, transform: `rotate(${f2(a * 57.3)} ${f2(cx + Math.cos(a) * (r - 0.6))} ${f2(cy + Math.sin(a) * (r - 0.6))})` }); } for (let i = 0; i < 5; i++) s += circ(cx - 2 + i, cy + 1.5, 0.22, { fill: '#cfd8e0', stroke: '#6a7680', strokeWidth: 0.05 }); return s + circ(cx + r * 0.55, cy + r * 0.2, 0.55, { fill: '#c9a24a', opacity: 0.5 }) + circ(cx + r * 0.55, cy + r * 0.2, 0.3, { fill: '#ff7a2a' }) + spiral(cx, cy + r - 1.2, 0.8); }, { rim: '#c9a24a' }),
  towerAstro: rm => roundRoom(bbox(rm.rects), 'url(#flag)', (cx, cy, r) => { let s = circ(cx, cy, r - 0.8, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.06, strokeDasharray: '0.2 0.3' }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; s += g(rect(-0.1, -0.7, 0.2, 1.1, { fill: '#c9a24a' }) + circ(0, 0.4, 0.2, { fill: '#5a4320' }), { transform: `translate(${f2(cx + Math.cos(a) * (r - 1.6))} ${f2(cy + Math.sin(a) * (r - 1.6))}) rotate(${f2(a * 57.3 + 90)})` }); } return s + circ(cx, cy, 1.2, { fill: '#1d2440', stroke: '#c9a24a', strokeWidth: 0.08 }) + poly([[cx, cy - 0.8], [cx + 0.2, cy - 0.2], [cx + 0.8, cy], [cx + 0.2, cy + 0.2], [cx, cy + 0.8], [cx - 0.2, cy + 0.2], [cx - 0.8, cy], [cx - 0.2, cy - 0.2]], { fill: '#f3d27a' }); }, { rim: '#9fb0d0' }),
  towerDiv: rm => roundRoom(bbox(rm.rects), 'url(#carpetPurple)', (cx, cy, r) => { let s = circ(cx, cy, r - 0.5, { fill: '#ff9a5a', opacity: 0.12 }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const x = cx + Math.cos(a) * (r - 1.8), y = cy + Math.sin(a) * (r - 1.8); s += circ(x, y, 0.5, { fill: '#5a2a4a', stroke: '#1d0f1a', strokeWidth: 0.04 }) + circ(x, y, 0.18, { fill: '#cfe4ff', opacity: 0.8 }); } return s + rect(cx - 0.6, cy - 0.6, 1.2, 1.2, { fill: '#c9a24a', stroke: '#3a2a14', strokeWidth: 0.08 }) + line(cx - 0.6, cy - 0.6, cx + 0.6, cy + 0.6, { stroke: '#3a2a14', strokeWidth: 0.06 }) + line(cx + 0.6, cy - 0.6, cx - 0.6, cy + 0.6, { stroke: '#3a2a14', strokeWidth: 0.06 }); }, { rim: '#c9a24a' }),
  towerOwl: rm => roundRoom(bbox(rm.rects), '#8d8478', (cx, cy, r) => { let s = ''; const rr = rng('owl'); for (let k = 0; k < 2; k++) s += circ(cx, cy, r - 0.8 - k * 1.2, { fill: 'none', stroke: '#5a3a22', strokeWidth: 0.22 }); for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, d = r - 0.8 - Math.floor(rr() * 2) * 1.2; s += circ(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.2, { fill: ['#c9b38a', '#8a6a4a', '#e8e0d0', '#5a4a3a'][i % 4] }); } for (let i = 0; i < 40; i++) s += circ(cx + (rr() - 0.5) * r * 1.2, cy + (rr() - 0.5) * r * 1.2, 0.05 + rr() * 0.05, { fill: '#e8e0d0', opacity: 0.7 }); return s; }),
  // Ländereien
  castle: rm => { const b = bbox(rm.rects), x = b.x, y = b.y; let s = '';
    const roof = (px, py, w, h) => rect(px, py, w, h, { fill: '#3a4560', stroke: '#1a2030', strokeWidth: 0.12, filter: 'url(#shadow)' }) + line(px + 0.3, py + h / 2, px + w - 0.3, py + h / 2, { stroke: '#7a88a8', strokeWidth: 0.12 }) + rect(px, py, w, h * 0.45, { fill: '#56637f', opacity: 0.5 });
    const tower = (cx, cy, r) => circ(cx + 0.2, cy + 0.3, r, { fill: '#000', opacity: 0.4, filter: 'url(#blur1)' }) + circ(cx, cy, r, { fill: '#8a8174', stroke: '#2a2622', strokeWidth: 0.1 }) + circ(cx, cy, r * 0.82, { fill: 'url(#roofCone)' }) + circ(cx - r * 0.2, cy - r * 0.2, r * 0.12, { fill: '#c9d4ec' });
    s += pathEl(`M${x - 0.5},${y + 13.5}Q${x + 11},${y + 17.5} ${x + 23.5},${y + 13.5}L${x + 23.5},${y + 15.5}Q${x + 11},${y + 19} ${x - 0.5},${y + 15.5}Z`, { fill: '#6e6458', filter: 'url(#mottle)' }); // Felsen
    s += rect(x + 0.5, y + 1.5, 22, 12, { fill: '#6d655b', filter: 'url(#shadow)' });
    s += rect(x + 9, y + 4.5, 7, 5, { fill: '#5d7d43' }) + fountain(x + 12.5, y + 7, 0.8); // Hof
    s += roof(x + 1, y + 5, 7, 8.5) + roof(x + 9, y + 1.5, 13, 3) + roof(x + 16.5, y + 4.5, 5.5, 8.5) + roof(x + 9, y + 10, 7, 3.5);
    s += tower(x + 1.2, y + 2, 1.6) + tower(x + 21.8, y + 2, 1.6) + tower(x + 1.2, y + 13, 1.4) + tower(x + 21.8, y + 13, 1.4) + tower(x + 15.5, y + 0.9, 1.1) + tower(x + 5, y + 1.3, 1.9) + tower(x + 19.5, y + 9, 1.2);
    s += rect(x + 11.3, y + 13.4, 2.4, 1.2, { fill: '#4a3020' });
    return g(s); },
  lake: rm => { const b = bbox(rm.rects); const d = blob(b.x, b.y, b.w, b.h, 'lake', 0.14); let s = pathEl(d, { fill: '#c9b383', transform: `translate(0 0)`, stroke: '#c9b383', strokeWidth: 1.2 }) + pathEl(d, { fill: 'url(#waterG)' }) + pathEl(d, { fill: '#0d2a40', filter: 'url(#mottle)', opacity: 0.6 });
    const r = rng('waves'); for (let i = 0; i < 40; i++) { const x = b.x + 3 + r() * (b.w - 6), y = b.y + 3 + r() * (b.h - 6); s += pathEl(`M${f2(x)},${f2(y)}q0.35,-0.2 0.7,0t0.7,0`, { stroke: '#a8d0e6', strokeWidth: 0.08, fill: 'none', opacity: 0.45 }); }
    s += pathEl(blob(b.x + b.w * 0.62, b.y + b.h * 0.55, 3.5, 2.5, 'isl', 0.25), { fill: '#5d7d43', stroke: '#c9b383', strokeWidth: 0.3 }) + tree(b.x + b.w * 0.62 + 1.7, b.y + b.h * 0.55 + 1.2, 0.7, ['#2f5a2a', '#4a7d3e']);
    s += g(pathEl(`M0,0q1.2,-1.8 2.4,0q-0.6,0.4 -1.2,0.2q-0.6,0.2 -1.2,-0.2`, { fill: '#5a6a8a', opacity: 0.45 }), { transform: `translate(${f2(b.x + b.w * 0.3)} ${f2(b.y + b.h * 0.6)})` });
    for (const [px, py] of [[0.38, 0.12], [0.44, 0.18], [0.5, 0.11]]) s += ell(b.x + b.w * px, b.y + b.h * py, 0.45, 0.22, { fill: '#7a5a34', stroke: '#3a2a14', strokeWidth: 0.05 }) + circ(b.x + b.w * px, b.y + b.h * py, 0.08, { fill: '#ffd27a' });
    return g(s); },
  lakeCold: rm => { const b = bbox(rm.rects); const d = blob(b.x, b.y, b.w, b.h, 'dlake', 0.1); let s = pathEl(d, { fill: '#9aa8b0', stroke: '#9aa8b0', strokeWidth: 1 }) + pathEl(d, { fill: 'url(#waterCold)' }) + pathEl(d, { fill: '#0d1a28', filter: 'url(#mottle)', opacity: 0.6 });
    // Schiff
    const sx = b.cx - 3, sy = b.y + 4; s += g(pathEl(`M0,1L6,1L5.3,2.6L0.7,2.6Z`, { fill: '#3a2a1a', stroke: '#1a1209', strokeWidth: 0.08 }) + rect(1.2, 1.2, 3.6, 0.9, { fill: '#5a4a3a' }) + line(3, -1.5, 3, 1.5, { stroke: '#2a1d10', strokeWidth: 0.15 }) + poly([[3.1, -1.4], [4.6, 0.2], [3.1, 0.6]], { fill: '#d8d0c0', opacity: 0.85 }), { transform: `translate(${f2(sx)} ${f2(sy)})`, filter: 'url(#shadow)' });
    const r = rng('ice'); for (let i = 0; i < 20; i++) s += pathEl(blob(b.x + 2 + r() * (b.w - 4), b.y + 2 + r() * (b.h - 4), 0.8 + r(), 0.5 + r() * 0.6, 'ice' + i, 0.3, 10), { fill: '#e8f2f8', opacity: 0.6 });
    return g(s); },
  forest: rm => { const b = bbox(rm.rects), r = rng(rm.id + 'f'), id = 'clip' + (++clipN);
    const edge = []; for (let y = -1; y <= b.h + 1; y += 1.5) edge.push([b.x + 0.6 + Math.sin(y * 0.7) * 0.8 + r() * 1.2, b.y + y]);
    const d = `M${b.x + b.w + 1},${b.y - 1}` + edge.map(p => `L${f2(p[0])},${f2(p[1])}`).join('') + `L${b.x + b.w + 1},${b.y + b.h + 1}Z`;
    let s = el('clipPath', { id }, pathEl(d, {})) + `<g clip-path="url(#${id})">` + rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, { fill: '#1d3519' });
    for (let i = 0; i < b.w * b.h * 0.9; i++) { const x = b.x - 0.5 + r() * (b.w + 1), y = b.y + r() * b.h; s += tree(x, y, 0.55 + r() * 0.55, r() > 0.5 ? ['#1f4020', '#2f5a2a'] : ['#284a24', '#3d6b33'], r); }
    for (let i = 0; i < 6; i++) s += circ(b.x + 2 + r() * (b.w - 2), b.y + r() * b.h, 0.15, { fill: '#cfe8ff', opacity: 0.6, filter: 'url(#glow)' });
    return g(s + '</g>', { filter: 'url(#softShadow)' }); },
  jungle: rm => { const r = rng('jungle'); let s = ''; for (const [x0, y0, w, h] of rm.rects) { s += rect(x0, y0, w, h, { fill: '#173a17' }); for (let i = 0; i < w * h * 1.1; i++) s += tree(x0 + r() * w, y0 + r() * h, 0.5 + r() * 0.7, r() > 0.5 ? ['#1d5a22', '#3d8a34'] : ['#2a6a1f', '#5aa03a'], r); } return g(s); },
  taiga: rm => { const r = rng('taiga'); let s = ''; for (const [x0, y0, w, h] of rm.rects) for (let i = 0; i < w * h * 0.9; i++) s += conifer(x0 + r() * w, y0 + r() * h, 0.5 + r() * 0.4, true); return g(s); },
  hut: rm => { const b = bbox(rm.rects); return g(circ(b.cx, b.cy, 1.25, { fill: '#7a5a34', stroke: '#3a2a14', strokeWidth: 0.12, filter: 'url(#shadow)' }) + circ(b.cx, b.cy, 0.9, { fill: '#8a6a3a' }) + circ(b.cx + 0.6, b.cy - 0.6, 0.3, { fill: '#4a4440' }) + circ(b.cx + 0.6, b.cy - 0.6, 0.12, { fill: '#cfcfcf', opacity: 0.6 }) + rect(b.cx - 0.25, b.cy + 1.1, 0.5, 0.3, { fill: '#3a2a14' })); },
  patch: rm => { const b = bbox(rm.rects), r = rng('pk'); let s = rect(b.x + 0.1, b.y + 0.1, b.w - 0.2, b.h - 0.2, { fill: '#5a4020', rx: 0.2 }); for (let i = 0; i < 7; i++) s += circ(b.x + 0.5 + r() * (b.w - 1), b.y + 0.5 + r() * (b.h - 1), 0.22 + r() * 0.2, { fill: '#e07a1f', stroke: '#8a4a10', strokeWidth: 0.04 }); return g(s); },
  pitch: rm => { const b = bbox(rm.rects); let s = ell(b.cx, b.cy, b.w / 2 - 0.2, b.h / 2 - 0.2, { fill: '#000', opacity: 0.35, filter: 'url(#blur1)' }); const cols = ['#c0394b', '#e8c547', '#4f8fe0', '#3fa36b'];
    for (let i = 0; i < 4; i++) s += pathEl(`M${b.x + 0.4 + i * (b.w - 0.8) / 4},${b.y + 0.4}h${(b.w - 0.8) / 4 - 0.2}v0.9h${-((b.w - 0.8) / 4 - 0.2)}Z M${b.x + 0.4 + i * (b.w - 0.8) / 4},${b.y + b.h - 1.3}h${(b.w - 0.8) / 4 - 0.2}v0.9h${-((b.w - 0.8) / 4 - 0.2)}Z`, { fill: cols[i], stroke: '#2a2018', strokeWidth: 0.06 });
    s += ell(b.cx, b.cy, b.w / 2 - 1.2, b.h / 2 - 1.5, { fill: '#5f8f3e', stroke: '#e8f0d8', strokeWidth: 0.12 }) + ell(b.cx, b.cy, 1, 1, { fill: 'none', stroke: '#e8f0d8', strokeWidth: 0.1 }) + line(b.cx, b.y + 1.5, b.cx, b.y + b.h - 1.5, { stroke: '#e8f0d8', strokeWidth: 0.08, opacity: 0.6 });
    for (const sx of [b.x + 2, b.x + b.w - 2]) for (const dy of [-1, 0, 1]) s += circ(sx, b.cy + dy * 0.9, 0.3, { fill: 'none', stroke: '#e0c27a', strokeWidth: 0.12 });
    return g(s); },
  greenhouses: rm => { const b = bbox(rm.rects); let s = ''; const n = 3, w = (b.w - 0.8) / n; for (let i = 0; i < n; i++) { const x = b.x + 0.3 + i * (w + 0.1); s += rect(x, b.y + 0.3, w - 0.2, b.h - 0.6, { fill: '#a8d8c8', stroke: '#e8f4ee', strokeWidth: 0.1, opacity: 0.85, filter: 'url(#shadow)' }); for (let k = 1; k < 4; k++) s += line(x + k * (w - 0.2) / 4, b.y + 0.3, x + k * (w - 0.2) / 4, b.y + b.h - 0.3, { stroke: '#e8f4ee', strokeWidth: 0.05 }); s += circ(x + (w - 0.2) / 2, b.cy, 0.35, { fill: '#3f7a34', opacity: 0.8 }); } return g(s); },
  willow: rm => { const b = bbox(rm.rects), r = rng('willow'); let s = circ(b.cx + 0.2, b.cy + 0.3, 1.4, { fill: '#000', opacity: 0.35 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + r() * 0.3; s += pathEl(`M${b.cx},${b.cy}q${f2(Math.cos(a + 0.6) * 0.8)},${f2(Math.sin(a + 0.6) * 0.8)} ${f2(Math.cos(a) * 1.5)},${f2(Math.sin(a) * 1.5)}`, { stroke: '#4a3a1a', strokeWidth: 0.12, fill: 'none' }); } return g(s + circ(b.cx, b.cy, 1.1, { fill: '#5a7a2a', opacity: 0.75 }) + circ(b.cx, b.cy, 0.35, { fill: '#4a3a1a' })); },
  boathouse: rm => { const b = bbox(rm.rects); return g(rect(b.x + 0.2, b.y + 0.2, b.w - 0.4, b.h - 0.6, { fill: '#5a3a22', stroke: '#2a1a0e', strokeWidth: 0.08, filter: 'url(#shadow)' }) + line(b.x + 0.4, b.cy - 0.1, b.x + b.w - 0.4, b.cy - 0.1, { stroke: '#8a6a3a', strokeWidth: 0.1 }) + rect(b.cx - 0.2, b.y + b.h - 0.5, 0.4, 0.8, { fill: '#7a5a34' })); },
  gate: rm => { const b = bbox(rm.rects); return g(rect(b.x + 0.3, b.cy - 0.15, b.w - 0.6, 0.3, { fill: '#2a2a2a' }) + rect(b.x + 0.1, b.cy - 0.5, 0.6, 1, { fill: '#8a8174', stroke: '#2a2622', strokeWidth: 0.06 }) + rect(b.x + b.w - 0.7, b.cy - 0.5, 0.6, 1, { fill: '#8a8174', stroke: '#2a2622', strokeWidth: 0.06 }) + circ(b.x + 0.4, b.cy, 0.22, { fill: '#c9b38a' }) + circ(b.x + b.w - 0.4, b.cy, 0.22, { fill: '#c9b38a' })); },
  tomb: rm => { const b = bbox(rm.rects); return g(rect(b.x + 0.3, b.y + 0.5, b.w - 0.6, b.h - 1, { fill: '#f4f2ec', stroke: '#9a968c', strokeWidth: 0.08, filter: 'url(#shadow)' })); },
  tree: rm => { const b = bbox(rm.rects); return g(tree(b.cx, b.cy, 1.3, ['#2f5a2a', '#4a7d3e'])); },
  // andere Schulen
  palace: rm => { const b = bbox(rm.rects); return g(rect(b.x, b.y, b.w, b.h, { fill: '#e2dccf', stroke: '#7a7060', strokeWidth: 0.2, filter: 'url(#shadow)' }) + rect(b.x + 0.4, b.y + 0.4, b.w - 0.8, b.h - 0.8, { fill: '#5e7aa8', opacity: 0.85 }) + (() => { let s = ''; for (let i = 1; i < b.w / 1.5; i++) s += line(b.x + i * 1.5, b.y + 0.4, b.x + i * 1.5, b.y + b.h - 0.4, { stroke: '#8aa4cf', strokeWidth: 0.06 }); return s; })() + circ(b.cx, b.cy, 2.2, { fill: '#c9a24a', stroke: '#6a5020', strokeWidth: 0.15 }) + circ(b.cx, b.cy, 1.2, { fill: '#e8d08a' }) + circ(b.cx, b.cy, 0.3, { fill: '#6a5020' })); },
  dorm: rm => stdRoom(rm, 'url(#woodLight)', b => { let s = ''; const n = Math.max(2, Math.floor((b.w - 0.6) / 1.4)); for (let i = 0; i < n; i++) { const x = b.x + 0.4 + i * (b.w - 0.8) / n; s += bed(x, b.y + 0.4, '#5a6aa8') + (b.h > 5 ? bed(x, b.y + b.h - 2.2, '#5a6aa8') : ''); } return s + rug(b.x + 1, b.cy - 0.5, b.w - 2, 1, 'carpetBlue'); }),
  parterre: rm => { let s = ''; for (const q of rm.rects) { const [x, y, w, h] = q; s += rect(x, y, w, h, { fill: 'url(#gravel)' }); if (w > 6 && h > 6) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const px = x + 1 + i * (w - 2) / 2, py = y + 1 + j * (h - 2) / 2, pw = (w - 2) / 2 - 0.8, ph = (h - 2) / 2 - 0.8; s += hedgeRect(px, py, pw, ph) + ell(px + pw / 2, py + ph / 2, pw / 3, ph / 3, { fill: '#c25a7a', opacity: 0.85 }) + ell(px + pw / 2, py + ph / 2, pw / 6, ph / 6, { fill: '#f0d070' }); } } } return g(s); },
  fountain: rm => { const b = bbox(rm.rects); return g(rect(b.x, b.y, b.w, b.h, { fill: 'url(#gravel)' }) + fountain(b.cx, b.cy, Math.min(b.w, b.h) / 2 - 0.3)); },
  stable: rm => stdRoom(rm, 'url(#woodLight)', b => { let s = ''; for (let i = 0; i < 3; i++) { const y = b.y + 0.6 + i * (b.h - 1) / 3; s += rect(b.x + 0.4, y, b.w - 2.2, (b.h - 1.4) / 3, { fill: '#c9a24a', opacity: 0.5, stroke: '#5a3a22', strokeWidth: 0.08 }) + ell(b.x + 2.2, y + 0.9, 1.1, 0.5, { fill: '#c8a060' }); } return s; }),
  yard: rm => stdRoom(rm, 'url(#cobble)', b => torch(b.x + 0.5, b.y + 0.5) + torch(b.x + b.w - 0.5, b.y + 0.5) + circ(b.cx, b.cy, 1.2, { fill: '#5a5450', stroke: '#2a2622', strokeWidth: 0.1 }) + circ(b.cx, b.cy, 0.6, { fill: '#ff8a2a', opacity: 0.8, filter: 'url(#glow)' })),
  pier: rm => { const b = bbox(rm.rects); let s = rect(b.cx - 0.8, b.y, 1.6, b.h, { fill: '#6b4a2e', stroke: '#2e1d10', strokeWidth: 0.06, filter: 'url(#shadow)' }); for (let i = 0; i < b.h / 0.5; i++) s += line(b.cx - 0.8, b.y + i * 0.5, b.cx + 0.8, b.y + i * 0.5, { stroke: '#3e2a18', strokeWidth: 0.04 }); return g(s + rect(b.x + 0.3, b.y + 0.2, b.w - 0.6, 1, { fill: '#5a5450' })); },
  training: rm => { const b = bbox(rm.rects); return g(floor(rm.rects, '#7a8a6a') + floor(rm.rects, '#3a4a30', { filter: 'url(#mottle)' }) + circ(b.cx, b.cy, Math.min(b.w, b.h) / 2 - 1, { fill: 'none', stroke: '#e8e0c8', strokeWidth: 0.12, strokeDasharray: '0.5 0.3' }) + rect(b.cx - 0.15, b.cy - 2, 0.3, 4, { fill: '#e8e0c8', opacity: 0.6 }) + walls(rm.rects, { w: 0.25, light: '#9a9a8a' })); },
  rotunda: rm => roundRoom(bbox(rm.rects), 'url(#marble)', (cx, cy, r) => { const cols = ['#3fa38f', '#9a6a3a', '#c0394b', '#8a5ab0']; let s = ''; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 - Math.PI * 3 / 4; s += circ(cx + Math.cos(a) * (r - 1.2), cy + Math.sin(a) * (r - 1.2), 0.7, { fill: cols[i], stroke: '#2a2418', strokeWidth: 0.08 }); } return s + circ(cx, cy, 1.4, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.25 }) + pathEl(`M${cx - 1},${cy}C${cx - 1},${cy - 1.4} ${cx + 1},${cy + 1.4} ${cx + 1},${cy}C${cx + 1},${cy - 1.4} ${cx - 1},${cy + 1.4} ${cx - 1},${cy}`, { stroke: '#c9a24a', strokeWidth: 0.15, fill: 'none' }); }, { rim: '#c9a24a' }),
  houseSerp: rm => stdRoom(rm, '#2f5f55', b => rug(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 'carpetGreen') + fireplace(b.cx, b.y + 0.5) + shelf(b.x + 0.25, b.y + 1, 0.45, b.h - 2) + armchair(b.cx - 1.3, b.cy + 0.8, '#1f4a40', 20) + armchair(b.cx + 1.3, b.cy + 0.8, '#1f4a40', -20)),
  houseWampus: rm => stdRoom(rm, '#5f4430', b => rug(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 'carpetYellow') + fireplace(b.cx, b.y + 0.5) + armchair(b.cx - 1.3, b.cy + 0.8, '#6a3a1f', 20) + armchair(b.cx + 1.3, b.cy + 0.8, '#6a3a1f', -20)),
  houseThunder: rm => stdRoom(rm, '#5f2f30', b => rug(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 'carpetRed') + fireplace(b.cx, b.y + b.h - 0.5, 's') + armchair(b.cx - 1.3, b.cy - 0.8, '#7a2a2a', 160) + armchair(b.cx + 1.3, b.cy - 0.8, '#7a2a2a', 200)),
  housePuk: rm => stdRoom(rm, '#4a3060', b => rug(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 'carpetPurple') + fireplace(b.cx, b.y + b.h - 0.5, 's') + plant(b.x + 1, b.y + 1) + plant(b.x + b.w - 1, b.y + 1) + armchair(b.cx - 1.3, b.cy - 0.8, '#5a3a7a', 160) + armchair(b.cx + 1.3, b.cy - 0.8, '#5a3a7a', 200)),
  pyramid: rm => { const b = bbox(rm.rects); let s = rect(b.x + 0.3, b.y + 0.5, b.w, b.h, { fill: '#000', opacity: 0.45, filter: 'url(#blur1)' }); for (let i = 0; i < 5; i++) { const k = i * 1.5; s += rect(b.x + k, b.y + k, b.w - 2 * k, b.h - 2 * k, { fill: 'url(#goldStone)', stroke: '#6a5020', strokeWidth: 0.1 }) + rect(b.x + k, b.y + k, b.w - 2 * k, 0.4, { fill: '#fff3c0', opacity: 0.25 }); } s += rect(b.cx - 1, b.y + b.h - 7.5, 2, 7.5, { fill: '#a8862f', stroke: '#6a5020', strokeWidth: 0.06 }); for (let i = 0; i < 18; i++) s += line(b.cx - 1, b.y + b.h - 7.5 + i * 0.42, b.cx + 1, b.y + b.h - 7.5 + i * 0.42, { stroke: '#6a5020', strokeWidth: 0.05 }); const r = rng('vines'); for (let i = 0; i < 14; i++) s += circ(b.x + r() * b.w, b.y + r() * b.h, 0.3 + r() * 0.4, { fill: '#3d7a2a', opacity: 0.7 }); return g(s); },
  terrace: rm => { const b = bbox(rm.rects); let s = ''; for (let i = 0; i < 3; i++) s += rect(b.x + i * 0.8, b.y + i * 1.6, b.w - i * 1.6, 2, { fill: 'url(#goldStone)', stroke: '#6a5020', strokeWidth: 0.08, opacity: 0.9 }); return g(s); },
  huts: rm => { const b = bbox(rm.rects); let s = ''; for (let i = 0; i < 4; i++) { const cy = b.y + 1.8 + i * (b.h - 3.6) / 3, cx = b.cx + (i % 2 ? 1 : -1); s += circ(cx + 0.15, cy + 0.25, 1.5, { fill: '#000', opacity: 0.35 }) + circ(cx, cy, 1.5, { fill: '#b08a4a', stroke: '#5a4020', strokeWidth: 0.1 }); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; s += line(cx, cy, cx + Math.cos(a) * 1.5, cy + Math.sin(a) * 1.5, { stroke: '#7a5a2a', strokeWidth: 0.06 }); } } return g(s); },
  herbgarden: rm => { const b = bbox(rm.rects), r = rng('herb'); let s = rect(b.x, b.y, b.w, b.h, { fill: '#4a3a24' }); for (let j = 0; j < Math.floor(b.h / 2); j++) { s += rect(b.x + 0.4, b.y + 0.4 + j * 2, b.w - 0.8, 1.3, { fill: '#5a4430', rx: 0.3 }); for (let i = 0; i < b.w / 0.9; i++) s += circ(b.x + 0.8 + i * 0.9, b.y + 1.05 + j * 2, 0.32, { fill: ['#3f8a34', '#6ab04c', '#c25a7a', '#e8a33d'][Math.floor(r() * 4)] }); } return g(s); },
  enclosures: rm => { const b = bbox(rm.rects), r = rng('enc'); let s = ''; const n = 4; for (let i = 0; i < n; i++) { const x = b.x + i * b.w / n + 0.3, w = b.w / n - 0.6; s += rect(x, b.y + 0.3, w, b.h - 0.6, { fill: ['#4a6a2a', '#6a5a3a', '#3a5a4a', '#5a6a3a'][i], stroke: '#3a2a14', strokeWidth: 0.15, strokeDasharray: '0.3 0.15' }); for (let k = 0; k < 4; k++) s += tree(x + 0.6 + r() * (w - 1.2), b.y + 1 + r() * (b.h - 2), 0.5, ['#2a5a1f', '#4a8a34']); } return g(s); },
  jade: rm => { let s = ''; for (const [x, y, w, h] of rm.rects) s += rect(x + 0.2, y + 0.3, w, h, { fill: '#000', opacity: 0.4, filter: 'url(#blur1)' }); for (const [x, y, w, h] of rm.rects) s += rect(x, y, w, h, { fill: 'url(#jadeP)', stroke: '#1f4a35', strokeWidth: 0.15 }) + rect(x + 0.3, y + 0.3, w - 0.6, h - 0.6, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.08 }); const b = bbox(rm.rects); for (const [px, py] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) s += circ(px, py, 1.1, { fill: '#2f7a55', stroke: '#c9a24a', strokeWidth: 0.12 }) + circ(px, py, 0.4, { fill: '#c9a24a' }); return g(s); },
  cliff: rm => { const b = bbox(rm.rects); return g(pathEl(blob(b.x, b.y, b.w, b.h, 'cliff', 0.2), { fill: '#6e6458', stroke: '#3a342e', strokeWidth: 0.12, filter: 'url(#shadow)' }) + rect(b.cx - 1, b.cy - 0.6, 2, 1.2, { fill: '#8a8174' }) + g(pathEl('M0,0l1,-0.4l1,0.4l-1,-0.1z', { fill: '#2a2a3a' }), { transform: `translate(${f2(b.cx + 1.4)} ${f2(b.y + 1.2)})` })); },
  crater: rm => { const b = bbox(rm.rects); return g(ell(b.cx, b.cy, b.w / 2, b.h / 2, { fill: '#5a4a3a', filter: 'url(#shadow)' }) + ell(b.cx, b.cy, b.w / 2 - 1, b.h / 2 - 1, { fill: 'url(#crater)' }) + ell(b.cx, b.cy, 1.5, 1, { fill: '#ff6a2a', opacity: 0.25, filter: 'url(#glow)' })); },
  rockhall: rm => stdRoom(rm, 'url(#rockP)', b => { let s = ''; for (let i = 0; i < 6; i++) for (const y of [b.y + 2, b.y + b.h - 2]) s += circ(b.x + 2 + i * (b.w - 4) / 5, y, 0.6, { fill: '#8a6a4a', stroke: '#3a2a1a', strokeWidth: 0.08 }); return s + circ(b.cx, b.cy, 2, { fill: '#c97a2a', opacity: 0.25, filter: 'url(#glow)' }) + circ(b.cx, b.cy, 0.8, { fill: '#ff9a3a', opacity: 0.8 }); }, { light: '#a07a52' }),
  terraceMist: rm => { const b = bbox(rm.rects); let s = ''; for (let i = 0; i < 3; i++) s += rect(b.x + i, b.y + i * 2.4, b.w - 2 * i, 2.6, { fill: '#9a7a5a', stroke: '#5a4a3a', strokeWidth: 0.08 }); return g(s + rect(b.x - 2, b.y + b.h - 2, b.w + 4, 3, { fill: '#e8eef2', opacity: 0.55, filter: 'url(#blur1)' })); },
  observatory: rm => stdRoom(rm, 'url(#flag)', b => circ(b.cx, b.cy, Math.min(b.w, b.h) / 2 - 0.6, { fill: '#1d2440', stroke: '#c9a24a', strokeWidth: 0.1 }) + rect(b.cx - 0.25, b.cy - 2, 0.5, 2.6, { fill: '#c9a24a', transform: `rotate(35 ${b.cx} ${b.cy})` }) + circ(b.cx, b.cy, 0.5, { fill: '#5a4320' })),
  cells: rm => stdRoom(rm, 'url(#rockP)', b => { let s = ''; for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = b.x + 0.6 + i * (b.w - 1.2) / 2, y = b.y + 0.6 + j * (b.h - 1.2) / 3; s += rect(x, y, (b.w - 1.2) / 2 - 0.4, (b.h - 1.2) / 3 - 0.4, { fill: '#5a4430', stroke: '#2a1d10', strokeWidth: 0.08 }) + bed(x + 0.3, y + 0.3, '#c97a2a', false); } return s; }),
  wooden: rm => { const b = bbox(rm.rects); let s = rect(b.x, b.y, b.w, b.h, { fill: 'url(#wood)', stroke: '#3a2414', strokeWidth: 0.25, filter: 'url(#shadow)' }); for (const [px, py, r] of [[b.x + 2, b.y + 2, 1.6], [b.x + b.w - 2, b.y + 2, 1.6], [b.cx, b.cy, 2.4], [b.x + 2, b.y + b.h - 2, 1.4], [b.x + b.w - 2, b.y + b.h - 2, 1.4]]) s += circ(px, py, r, { fill: '#3a7a6a', stroke: '#c9a24a', strokeWidth: 0.12 }) + circ(px - r * 0.25, py - r * 0.25, r * 0.35, { fill: '#7ac0b0' }) + circ(px, py, r * 0.15, { fill: '#c9a24a' }); return g(s); },
  fieldSnow: rm => { const b = bbox(rm.rects); return g(rect(b.x, b.y, b.w, b.h, { fill: '#dfe8ee', stroke: '#9fb0bc', strokeWidth: 0.1 }) + rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, { fill: 'none', stroke: '#c0392b', strokeWidth: 0.1, opacity: 0.6 }) + circ(b.cx, b.cy, 1.2, { fill: 'none', stroke: '#c0392b', strokeWidth: 0.1, opacity: 0.6 })); }
};

// ------------------------------------------------------------------ Zusätzliche Zeichnungen pro Karte (Wege, Gelände)
const pathStroke = (pts, w = 1, col = '#c9b383') => pathEl(smooth(pts, false), { stroke: '#000', strokeOpacity: 0.25, strokeWidth: w + 0.3, fill: 'none', strokeLinecap: 'round' }) + pathEl(smooth(pts, false), { stroke: col, strokeWidth: w, fill: 'none', strokeLinecap: 'round' }) + pathEl(smooth(pts, false), { stroke: '#e0d0a0', strokeWidth: w * 0.3, fill: 'none', strokeLinecap: 'round', opacity: 0.5 });
const UNDER = { // unter den Räumen
  hogwarts_g: () => pathStroke([[31.5, 18.5], [31.5, 20.5], [30.5, 22.5]], 0.9) + pathStroke([[33, 18.5], [37, 20], [42, 22.5]], 0.9) + pathStroke([[42, 18], [43.5, 10], [44.5, 3]], 1.1) + pathStroke([[44.5, 0.5], [50, -0.5], [64, -1]], 1.1) + pathStroke([[20, 12], [17, 10], [17.5, 8.5]], 0.8) + pathStroke([[23, 18.5], [23, 23.5]], 0.6) + pathStroke([[30, 22.5], [36, 25], [44, 27.5]], 0.6),
  hogwarts_e: () => castleMass([[3, 5], [13.5, 5], [13.5, 7.5], [35.5, 7.5], [35.5, 7.5], [53.5, 7.5], [53.5, 32.5], [36, 32.5], [36, 33], [31, 33], [31, 33.5], [3, 33.5]], [[3.5, 5.5, 2.4], [53, 8, 2], [53, 32, 2], [3.5, 33, 2.2], [36, 7.5, 1.6]]),
  hogwarts_u: () => castleMass([[1.5, 1.5], [62.5, 1.5], [62.5, 42.5], [1.5, 42.5]], [[1.8, 1.8, 2], [62.2, 1.8, 2], [1.8, 42.2, 2], [62.2, 42.2, 2]]),
  hogwarts_t: () => '',
  hogwarts_d: () => pathEl(`M23,4V39M25,23.5H47`, { stroke: '#000', strokeOpacity: 0.35, strokeWidth: 6, fill: 'none', filter: 'url(#blur1)' }),
  beauxbatons_p: () => pathStroke([[28, 16], [28, 19]], 2, '#cbbd9a') + pathStroke([[28, 37], [28, 40]], 2, '#cbbd9a') + pathStroke([[38, 13], [46, 22], [51, 26]], 1, '#cbbd9a') + mountainsEdge(56, 0, 'n'),
  durmstrang_c: () => mountainsEdge(56, 0, 'n') + pathStroke([[28, 17], [28, 18.5]], 1.5, '#9aa8b0'),
  ilvermorny_m: () => '', castelobruxo_t: () => pathEl(smooth([[7, 38], [16, 37.5], [28, 39], [40, 37.5], [49, 38.5]], false), { stroke: '#3a7aa0', strokeWidth: 1.2, fill: 'none', opacity: 0.85 }) + pathStroke([[28, 26], [28, 29]], 1.5, '#c9a24a'),
  mahoutokoro_i: () => { const isl = blob(3, 2, 50, 36, 'mahou', 0.16, 30); return pathEl(isl, { fill: '#e8dcb0', stroke: '#e8dcb0', strokeWidth: 1.5 }) + pathEl(isl, { fill: '#5d7d43' }) + pathEl(isl, { fill: '#2f4a22', filter: 'url(#mottle)' }); },
  uagadou_m: () => '', koldovstoretz_m: () => pathStroke([[24, 19], [24, 23]], 1.5, '#b8c4cc')
};
// Grundfläche des Schlosses: dunkler Stein mit Gängen zwischen den Räumen, Ecktürme
function castleMass(pts, towers) {
  let s = poly(pts, { fill: '#000', opacity: 0.55, transform: 'translate(0.3 0.45)', filter: 'url(#blur1)' }) + poly(pts, { fill: '#3b3640' }) + poly(pts, { fill: 'url(#flagDark)', opacity: 0.55 }) + poly(pts, { fill: 'none', stroke: '#15121a', strokeWidth: 0.9 }) + poly(pts, { fill: 'none', stroke: '#6a6070', strokeWidth: 0.25 });
  for (const [x, y, r] of towers) s += circ(x + 0.2, y + 0.3, r, { fill: '#000', opacity: 0.4 }) + circ(x, y, r, { fill: '#4a4450', stroke: '#15121a', strokeWidth: 0.4 }) + circ(x, y, r * 0.65, { fill: 'url(#flagDark)' }) + spiral(x, y, r * 0.45);
  return s;
}
function mountainsEdge(W, y, side) { const r = rng('mt' + W); let s = ''; for (let x = -1; x < W + 2; x += 1.6 + r()) { const h = 1.6 + r() * 1.4; s += poly([[x - 1.4, y + 2.6], [x, y + 2.6 - h], [x + 1.4, y + 2.6]], { fill: '#7a8288', stroke: '#4a5056', strokeWidth: 0.08 }) + poly([[x - 0.4, y + 2.6 - h * 0.7], [x, y + 2.6 - h], [x + 0.4, y + 2.6 - h * 0.7]], { fill: '#f0f4f6' }); } return s; }

// ------------------------------------------------------------------ Türen zwischen benachbarten Räumen
function doors(rooms) {
  let s = '';
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
    const ea = sharedEdges(rooms[i], rooms[j]); if (ea.length < 2) continue;
    // längste zusammenhängende Kante, Tür in die Mitte
    const vs = ea.filter(e => e.v), hs = ea.filter(e => !e.v), set = vs.length >= hs.length ? vs : hs; if (!set.length) continue;
    set.sort((a, b) => a.v ? a.y - b.y : a.x - b.x); const m = set[Math.floor(set.length / 2)];
    const w = 1.2, fill = '#8f877b';
    s += m.v ? rect(m.x - 0.3, m.y + 0.5 - w / 2, 0.6, w, { fill }) + line(m.x - 0.3, m.y + 0.5 - w / 2, m.x - 0.3, m.y + 0.5 + w / 2, { stroke: '#5a3a22', strokeWidth: 0.12 }) + line(m.x + 0.3, m.y + 0.5 - w / 2, m.x + 0.3, m.y + 0.5 + w / 2, { stroke: '#5a3a22', strokeWidth: 0.12 })
      : rect(m.x + 0.5 - w / 2, m.y - 0.3, w, 0.6, { fill }) + line(m.x + 0.5 - w / 2, m.y - 0.3, m.x + 0.5 + w / 2, m.y - 0.3, { stroke: '#5a3a22', strokeWidth: 0.12 }) + line(m.x + 0.5 - w / 2, m.y + 0.3, m.x + 0.5 + w / 2, m.y + 0.3, { stroke: '#5a3a22', strokeWidth: 0.12 });
  }
  return s;
}
const OUTDOOR = new Set(['castle', 'lake', 'lakeCold', 'forest', 'jungle', 'taiga', 'hut', 'patch', 'pitch', 'greenhouses', 'willow', 'boathouse', 'gate', 'tomb', 'tree', 'parterre', 'fountain', 'pier', 'pyramid', 'terrace', 'huts', 'herbgarden', 'enclosures', 'cliff', 'crater', 'terraceMist', 'fieldSnow', 'palace', 'jade', 'wooden', 'towerG', 'towerR', 'towerHead', 'towerAstro', 'towerDiv', 'towerOwl', 'rotunda', 'training', 'grandstairs', 'chamber', 'tunnel']);

// ------------------------------------------------------------------ Karte bauen
function compass(x, y, r) {
  return g(circ(0, 0, r, { fill: '#1b1622', opacity: 0.7, stroke: '#c9a24a', strokeWidth: 0.08 }) + poly([[0, -r * 0.9], [r * 0.2, 0], [0, r * 0.25], [-r * 0.2, 0]], { fill: '#f3d27a' }) + poly([[0, r * 0.9], [r * 0.2, 0], [0, -r * 0.25], [-r * 0.2, 0]], { fill: '#8a7a5a' }) + poly([[-r * 0.9, 0], [0, r * 0.15], [r * 0.9, 0], [0, -r * 0.15]], { fill: '#c9a24a', opacity: 0.7 }) + el('text', { x: 0, y: -r * 1.05, fontSize: r * 0.45, textAnchor: 'middle', fill: '#f3d27a', fontFamily: 'Georgia, serif', fontWeight: 'bold' }, 'N'), { transform: `translate(${f2(x)} ${f2(y)})` });
}
const COMPASS = { hogwarts_g: [5, 39, 1.8], hogwarts_d: [3, 4, 1.5], hogwarts_e: [58, 39, 1.8], hogwarts_u: [59, 22, 1.6], hogwarts_t: [58, 39.5, 1.8], beauxbatons_p: [52, 37, 1.6], durmstrang_c: [52, 36, 1.6], ilvermorny_m: [46, 38.4, 1.1], castelobruxo_t: [52, 36, 1.6], mahoutokoro_i: [51, 35, 1.6], uagadou_m: [52, 36, 1.6], koldovstoretz_m: [44, 32, 1.6] };
function buildDeck(plan, deck) {
  const key = plan.id.replace('wz_hs_', '') + '_' + deck.id, W = deck.cols, H = deck.rows;
  let body = background(deck.bg, W, H, key);
  body += (UNDER[key] ? UNDER[key]() : '');
  for (const rm of deck.rooms) { const fn = ART[rm.art] || ART.room; body += `<g id="${rm.id}">${fn(rm)}</g>`; }
  const indoor = deck.rooms.filter(r => !OUTDOOR.has(r.art));
  body += doors(indoor);
  if (COMPASS[key]) body += compass(...COMPASS[key]);
  body += rect(0, 0, W, H, { fill: 'url(#vign)' });
  body += rect(0.15, 0.15, W - 0.3, H - 0.3, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.12, opacity: 0.8 }) + rect(0.45, 0.45, W - 0.9, H - 0.9, { fill: 'none', stroke: '#c9a24a', strokeWidth: 0.05, opacity: 0.6 });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 32}" height="${H * 32}">\n<!-- Ascandir RP-Manager: eigene Schulkarte (${plan.name} – ${deck.name}), erzeugt von tools/schoolmaps.js -->\n<defs>${DEFS}</defs>\n${body}\n</svg>\n`;
  return { key, svg };
}

fs.mkdirSync(OUT, { recursive: true });
let total = 0;
for (const plan of PLANS) for (const deck of plan.decks) { const { key, svg } = buildDeck(plan, deck); fs.writeFileSync(path.join(OUT, key + '.svg'), svg); total += svg.length; console.log(key.padEnd(20), (svg.length / 1024).toFixed(0) + ' KB'); }
console.log('gesamt', (total / 1024).toFixed(0) + ' KB');
