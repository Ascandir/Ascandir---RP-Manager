/* Erzeugt src/worlds/earth.js aus Natural Earth (world-atlas 2, gemeinfrei).
   Einmalig nötig: npm i --no-save world-atlas@2 topojson-client@3 && node tools/gen-earth.js */
const topo = require('topojson-client'), fs = require('fs');
const r = (v, k) => Math.round(v * k) / k;
function rings(geo, k) {
  const out = [];
  const add = poly => poly.forEach(ring => { const pts = []; let last = null; for (const [x, y] of ring) { const p = [r(x, k), r(y, k)]; if (!last || p[0] !== last[0] || p[1] !== last[1]) pts.push(p); last = p; } if (pts.length > 3) out.push(pts); });
  for (const f of geo.features || [geo]) { const g = f.geometry || f; if (!g) continue; if (g.type === 'Polygon') add(g.coordinates); else if (g.type === 'MultiPolygon') g.coordinates.forEach(add); }
  return out;
}
const land50 = require('world-atlas/land-50m.json'), c110 = require('world-atlas/countries-110m.json');
const land = rings(topo.feature(land50, land50.objects.land), 10);
const borders = topo.mesh(c110, c110.objects.countries, (a, b) => a !== b).coordinates.map(l => l.map(([x, y]) => [r(x, 10), r(y, 10)]));
// kompakt: Ringe als flache Zahlenlisten
function dp(pts, tol) { if (pts.length < 4) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) { const [px, py] = pts[i]; let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(px - ax - t * dx, py - ay - t * dy); if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]); }
const area = rg => { let a = 0; for (let i = 0; i < rg.length; i++) { const [x1, y1] = rg[i], [x2, y2] = rg[(i + 1) % rg.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); };
const landS = land.map(rg => dp(rg, 0.12)).filter(rg => rg.length > 3 && area(rg) > 0.08);
const bordS = borders.map(l => dp(l, 0.15));
land.length = 0; landS.forEach(x => land.push(x)); borders.length = 0; bordS.forEach(x => borders.push(x));
const enc = rs => rs.map(rr => rr.flat());
const c50 = require('world-atlas/countries-50m.json'), countries = {};
for (const f of topo.feature(c50, c50.objects.countries).features) {
  const key = f.id || ('x-' + f.properties.name.replace(/[^A-Za-z]/g, ''));
  const rs = rings(f, 10).map(rg => dp(rg, 0.12)).filter(rg => rg.length > 3 && area(rg) > 0.05);
  if (rs.length) countries[key] = { n: f.properties.name, r: enc(rs) };
}
const js = `/* Erdkarte für den Globus der Zaubererwelt.
   Quelle: Natural Earth (public domain, naturalearthdata.com) über world-atlas 2.0.2 (ISC); Küsten und Länderflächen 1:50 Mio., Grenzlinien 1:110 Mio.; countries: ISO-3166-Nummer → { n: englischer Name, r: Ringe }
   Format: Ringe/Linien als flache Listen [lon, lat, lon, lat, …], Grad mit einer Nachkommastelle. */
(function (root) {
  root.IAM_EARTH = { land: ${JSON.stringify(enc(land))}, borders: ${JSON.stringify(enc(borders))},\n    countries: ${JSON.stringify(countries)} };
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(require('path').join(__dirname, '..', 'src', 'worlds', 'earth.js'), js);
console.log('land rings', land.length, 'pts', land.reduce((n, x) => n + x.length, 0), 'borders', borders.length, 'bytes', js.length);
