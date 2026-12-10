// Integrationstest: MCP-Schemas, Rechte, Bild-Uploads (Weltbild, Charakterbild)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'iam-test-'));
const hash = t => crypto.createHash('sha256').update(t).digest('hex');
const TOK = { admin: 'MasterToken123', editor: 'EditorToken456', viewer: 'ViewerToken789' };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
let srv;

function seed() {
  for (const d of ['worlds', 'timelines']) fs.mkdirSync(path.join(DATA, d), { recursive: true });
  fs.writeFileSync(path.join(DATA, 'worlds', 'Eldoria.json'), JSON.stringify({ id: 'w1', name: 'Eldoria', type: 'fantasy', yearFmt: { neg: 'v.K.', pos: 'n.K.' } }));
  fs.writeFileSync(path.join(DATA, 'timelines', 'Haupt.json'), JSON.stringify({ id: 't1', name: 'Haupt', world: 'w1', eras: [{ id: 'e1', name: 'Anfang', year: 0, control: {}, zones: [] }], factions: [], objects: [{ id: 'p1', name: 'Nordhafen', type: 'city', x: 100, y: 100 }], routes: [] }));
  fs.writeFileSync(path.join(DATA, 'users.json'), JSON.stringify({
    users: [
      { id: 'u1', name: 'editor', role: 'user', perms: { worlds: { w1: 'edit' }, timelines: {} }, apiToken: hash(TOK.editor) },
      { id: 'u2', name: 'viewer', role: 'user', perms: { worlds: { w1: 'view' }, timelines: {} }, apiToken: hash(TOK.viewer) }
    ],
    guest: { worlds: { '*': 'none' }, timelines: {} }
  }));
}
async function call(method, p, body, tok) {
  const r = await fetch(BASE + p, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let json = null; try { json = JSON.parse(txt); } catch { }
  return { status: r.status, json, text: txt };
}
let rpcId = 1;
async function rpc(tok, method, params) {
  const r = await fetch(`${BASE}/mcp/${tok}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method, params }) });
  return (await r.json()).result;
}
async function mcp(tok, name, args) {
  const res = await rpc(tok, 'tools/call', { name, arguments: args });
  const txt = res.content[0].text; let data = null; try { data = JSON.parse(txt); } catch { }
  return { isError: res.isError, text: txt, data };
}

test.before(async () => {
  seed();
  srv = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, IAM_PASSWORD: 'geheim', IAM_API_TOKEN: TOK.admin, IAM_PUBLIC_VIEW: 'false', IAM_FETCH_ALLOW: '127.0.0.2' }), stdio: ['ignore', 'ignore', 'pipe'] });
  srv.stderr.on('data', d => process.stderr.write(d));
  for (let i = 0; i < 100; i++) { try { const r = await fetch(BASE + '/api/info'); if (r.ok) return; } catch { } await new Promise(r => setTimeout(r, 100)); }
  throw new Error('Server startet nicht');
});
test.after(() => { if (srv) srv.kill(); fs.rmSync(DATA, { recursive: true, force: true }); });

test('MCP: alle Werkzeug-Schemas sind vollständig typisiert (Voraussetzung für ChatGPT)', async () => {
  const tools = (await rpc(TOK.admin, 'tools/list')).tools;
  const bad = [];
  const walk = (sc, p) => {
    if (!sc.type) bad.push(p + ': kein type');
    if (sc.type === 'array') { if (!sc.items || !sc.items.type) bad.push(p + ': array ohne items.type'); else walk(sc.items, p + '[]'); }
    if (sc.type === 'object' && sc.properties) for (const [k, v] of Object.entries(sc.properties)) walk(v, p + '.' + k);
  };
  for (const t of tools) { assert.match(t.name, /^[a-z_]{1,64}$/); walk(t.inputSchema, t.name); }
  assert.deepEqual(bad, []);
  assert.ok(tools.some(t => t.name === 'set_world_image'));
  assert.ok(!tools.some(t => /map/.test(t.name)), 'keine Zeichenwerkzeuge mehr');
  const ro = (await rpc(TOK.viewer, 'tools/list')).tools.map(t => t.name);
  assert.ok(ro.includes('get_summary') && !ro.includes('set_world_image'), 'Leser bekommt nur lesende Werkzeuge');
});

test('Weltbild setzen nur als Welt-Admin, übrige Weltdaten bleiben', async () => {
  const no = await mcp(TOK.editor, 'set_world_image', { world: 'Eldoria', data: PNG });
  assert.ok(no.isError && /Admins/.test(no.text));
  const ok = await mcp(TOK.admin, 'set_world_image', { world: 'Eldoria', data: PNG, opacity: 0.8 });
  assert.ok(!ok.isError, ok.text);
  const w = JSON.parse(fs.readFileSync(path.join(DATA, 'worlds', 'Eldoria.json'), 'utf8'));
  assert.match(w.mapImage.src, /^images\/img[0-9a-f]+\.png$/); assert.equal(w.mapImage.h, 1700); assert.equal(w.mapImage.opacity, 0.8);
  assert.equal(w.name, 'Eldoria'); assert.deepEqual(w.yearFmt, { neg: 'v.K.', pos: 'n.K.' });
  assert.ok(fs.existsSync(path.join(DATA, w.mapImage.src)));
  const img = await fetch(BASE + '/' + w.mapImage.src); assert.equal(img.headers.get('content-type'), 'image/png');
  const sw = await mcp(TOK.admin, 'set_world_image', { world: 'starwars', data: PNG });
  assert.ok(sw.isError);
  const clr = await mcp(TOK.admin, 'set_world_image', { world: 'Eldoria', clear: true });
  assert.ok(!clr.isError); assert.equal(JSON.parse(fs.readFileSync(path.join(DATA, 'worlds', 'Eldoria.json'), 'utf8')).mapImage, undefined);
});

test('Bild-Uploads: nur echte Bilder, keine Downloads aus dem lokalen Netz', async () => {
  const c = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin' });
  assert.ok(!c.isError, c.text);
  const ok = await mcp(TOK.editor, 'add_character_image', { timeline: 'Haupt', name: 'Arin', data: PNG, portrait: true });
  assert.ok(!ok.isError, ok.text); assert.match(ok.data.src, /^images\/.*\.png$/);
  const fake = await mcp(TOK.editor, 'add_character_image', { timeline: 'Haupt', name: 'Arin', data: Buffer.from('<svg onload=alert(1)>').toString('base64') });
  assert.ok(fake.isError && /not a supported image/.test(fake.text));
  const ssrf = await mcp(TOK.editor, 'add_character_image', { timeline: 'Haupt', name: 'Arin', url: `http://127.0.0.1:${PORT}/api/info` });
  assert.ok(ssrf.isError && /lokalen Netz/.test(ssrf.text));
  const priv = await mcp(TOK.editor, 'add_character_image', { timeline: 'Haupt', name: 'Arin', url: 'http://192.168.178.1/bild.png' });
  assert.ok(priv.isError && /lokalen Netz/.test(priv.text));
});

test('Kanon bleibt schreibgeschützt, Orte bleiben erhalten', async () => {
  const r = await mcp(TOK.admin, 'upsert_place', { timeline: 'Kanon', name: 'Testwelt' });
  assert.ok(r.isError);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8'));
  assert.equal(tl.objects.length, 1); assert.equal(tl.objects[0].name, 'Nordhafen');
});

// ---------------------------------------------------------------- Housing
const http = require('node:http');
let web;
test('Housing über MCP: Schiff anlegen, Räume, Wand verschieben, lesen', async () => {
  const h = await mcp(TOK.editor, 'upsert_housing', { timeline: 'Haupt', name: 'Ebon Talon', kind: 'ship', owners: ['Arin'], place: 'Nordhafen', description: 'Leichter Frachter' });
  assert.ok(!h.isError, h.text); assert.equal(h.data.created, true);
  const a = await mcp(TOK.editor, 'upsert_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Cockpit', rects: [[2, 10, 6, 8]], description: 'Zwei Sitze', items: [{ name: 'Navicomputer' }] });
  assert.ok(!a.isError, a.text);
  const b = await mcp(TOK.editor, 'upsert_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Lounge', rects: [[8, 8, 12, 12], [8, 20, 4, 3]], furnishing: 'Dejarik-Tisch, Sofa' });
  assert.ok(!b.isError, b.text); assert.equal(b.data.room.area, 156);
  const w = await mcp(TOK.editor, 'move_wall', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Cockpit', side: 'right', by: 2 });
  assert.ok(!w.isError, w.text);
  assert.deepEqual(w.data.changed.find(x => x.name === 'Cockpit').rects, [[2, 10, 8, 8]]);
  assert.deepEqual(w.data.changed.find(x => x.name === 'Lounge').rects[0], [10, 8, 10, 12], 'Nachbarwand wandert mit');
  const ov = await mcp(TOK.editor, 'upsert_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Kabine', rects: [[15, 10, 3, 3]] });
  assert.match(ov.data.warning, /Lounge/);
  const bad = await mcp(TOK.editor, 'upsert_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Zu groß', rects: [[38, 0, 5, 5]] });
  assert.ok(bad.isError && /Rand/.test(bad.text));
  const tooFar = await mcp(TOK.editor, 'move_wall', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Cockpit', side: 'right', by: 15 });
  assert.ok(tooFar.isError);
  const g = await mcp(TOK.viewer, 'get_housing', { timeline: 'Haupt', housing: 'Ebon Talon' });
  assert.match(g.text, /Besitzer: Arin/); assert.match(g.text, /Ort: Nordhafen/); assert.match(g.text, /Navicomputer/); assert.match(g.text, /überlappende/);
  const ls = await mcp(TOK.viewer, 'list_housing', { timeline: 'Haupt' });
  assert.match(ls.text, /Ebon Talon/);
  const del = await mcp(TOK.editor, 'delete_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Kabine' });
  assert.ok(!del.isError);
  const vw = await rpc(TOK.viewer, 'tools/list');
  assert.ok(!vw.tools.some(t => t.name === 'upsert_room'), 'Leser kann nicht ändern');
});

test('Housing: Grundriss-Bild per Base64 und per Webseiten-Link (Vorschaubild)', async () => {
  const png = Buffer.from(PNG.split(',')[1], 'base64');
  web = http.createServer((req, res) => {
    if (req.url === '/plan.png') { res.writeHead(200, { 'Content-Type': 'image/png' }); return res.end(png); }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<html><head><meta property="og:image" content="/plan.png"></head><body>Deckplan</body></html>');
  });
  await new Promise(r => web.listen(0, '127.0.0.2', r));
  const base = `http://127.0.0.2:${web.address().port}`;
  const a = await mcp(TOK.editor, 'set_deck_image', { timeline: 'Haupt', housing: 'Ebon Talon', data: PNG });
  assert.ok(!a.isError, a.text); assert.match(a.data.image.src, /^images\//);
  const page = await mcp(TOK.editor, 'set_deck_image', { timeline: 'Haupt', housing: 'Ebon Talon', url: base + '/wiki/Datei:Plan' });
  assert.ok(!page.isError, page.text); assert.equal(page.data.image.w, 1);
  const pin = await mcp(TOK.editor, 'upsert_room', { timeline: 'Haupt', housing: 'Ebon Talon', room: 'Frachtraum', pin: [20, 20], description: 'Laderaum' });
  assert.ok(!pin.isError, pin.text);
  const clr = await mcp(TOK.editor, 'set_deck_image', { timeline: 'Haupt', housing: 'Ebon Talon', clear: true });
  assert.ok(!clr.isError);
  web.close();
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8'));
  assert.equal(tl.housing.length, 1); assert.equal(tl.housing[0].decks[0].image, null);
  assert.equal(tl.objects.length, 1, 'Orte unverändert'); assert.equal(tl.characters.length, 1, 'Charaktere unverändert');
});

// ---------------------------------------------------------------- Konfliktzonen
test('Konfliktzonen: GPT markiert, beendet und löscht', async () => {
  for (const [name, color] of [['Sith', '#aa0000'], ['Republik', '#0044aa']]) { const f = await mcp(TOK.editor, 'upsert_faction', { timeline: 'Haupt', name, color }); assert.ok(!f.isError, f.text); }
  const bad = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'X', places: ['Nordhafen'], factions: ['Unbekannt'] });
  assert.ok(bad.isError && /Fraktion/.test(bad.text));
  const noArea = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Ohne Ort' });
  assert.ok(noArea.isError && /Fläche/.test(noArea.text));
  const c = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Schlacht um Nordhafen', places: ['Nordhafen'], factions: ['Sith', 'Republik'], from: '5 n.K.', size: 'medium', description: 'Belagerung des Hafens' });
  assert.ok(!c.isError, c.text);
  assert.equal(c.data.conflict.x, 100); assert.equal(c.data.conflict.radius, 55); assert.deepEqual(c.data.conflict.factions, ['Sith', 'Republik']);
  const before = await mcp(TOK.viewer, 'list_conflicts', { timeline: 'Haupt', year: '4 n.K.' });
  assert.match(before.text, /Keine aktiven/);
  const during = await mcp(TOK.viewer, 'get_summary', { timeline: 'Haupt', year: '7 n.K.', places: ['Nordhafen'] });
  assert.match(during.text, /Aktive Konfliktzonen/); assert.match(during.text, /Schlacht um Nordhafen.*Sith vs\. Republik/); assert.match(during.text, /Liegt in Konfliktzone: Schlacht um Nordhafen/);
  const end = await mcp(TOK.editor, 'end_conflict', { timeline: 'Haupt', name: 'Schlacht um Nordhafen', year: '9 n.K.' });
  assert.ok(!end.isError, end.text);
  const after = await mcp(TOK.viewer, 'list_conflicts', { timeline: 'Haupt', year: '10 n.K.' });
  assert.match(after.text, /Keine aktiven/);
  const all = await mcp(TOK.viewer, 'list_conflicts', { timeline: 'Haupt', all: true });
  assert.match(all.text, /5 n\.K\. – 9 n\.K\./);
  const order = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Schlacht um Nordhafen', to: '1 n.K.' });
  assert.ok(order.isError, 'Ende vor Beginn');
  const miss = await mcp(TOK.editor, 'end_conflict', { timeline: 'Haupt', name: 'Gibt es nicht', year: '9 n.K.' });
  assert.ok(miss.isError && /not found/.test(miss.text));
  const del = await mcp(TOK.editor, 'delete_conflict', { timeline: 'Haupt', name: 'Schlacht um Nordhafen' });
  assert.ok(!del.isError);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8'));
  assert.equal(tl.conflicts.length, 0); assert.equal(tl.objects.length, 1); assert.ok(tl.eras[0].control, 'Gebiete unberührt');
});

test('Konfliktzonen: Grenzstreifen und Fläche um mehrere Orte', async () => {
  for (const [n, x, y] of [['Ostfeste', 400, 100], ['Südwacht', 250, 400]]) { const r = await mcp(TOK.editor, 'upsert_place', { timeline: 'Haupt', name: n, type: 'fortress', x, y }); assert.ok(!r.isError, r.text); }
  const one = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Front', kind: 'border', factions: ['Sith'] });
  assert.ok(one.isError && /zwei Fraktionen/.test(one.text));
  const whole = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Grenzkrieg', kind: 'border', factions: ['Sith', 'Republik'], size: 'large', from: '1 n.K.' });
  assert.ok(!whole.isError, whole.text); assert.equal(whole.data.conflict.kind, 'border'); assert.equal(whole.data.conflict.width, 55); assert.equal(whole.data.conflict.radius, 0);
  const sec = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Grenzgefechte Ost', kind: 'border', factions: ['Sith', 'Republik'], places: ['Ostfeste'] });
  assert.ok(!sec.isError, sec.text); assert.ok(sec.data.conflict.radius >= 80, 'Abschnitt');
  const area = await mcp(TOK.editor, 'upsert_conflict', { timeline: 'Haupt', name: 'Kampfgebiet', kind: 'area', places: ['Nordhafen', 'Ostfeste', 'Südwacht'], size: 'small', factions: ['Sith'] });
  assert.ok(!area.isError, area.text); assert.equal(area.data.conflict.kind, 'area'); assert.ok(area.data.conflict.polygonPoints > 6);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8')), poly = tl.conflicts.find(c => c.name === 'Kampfgebiet').poly;
  const inside = (x, y) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
  assert.ok(inside(100, 100) && inside(400, 100) && inside(250, 400) && inside(250, 200), 'Orte und Mitte liegen in der Fläche');
  assert.ok(!inside(100, 400) && !inside(400, 400), 'Ecken außerhalb – folgt der Lage der Orte, kein Kreis');
  const s2 = await mcp(TOK.viewer, 'get_summary', { timeline: 'Haupt', year: '2 n.K.', places: ['Ostfeste'] });
  assert.match(s2.text, /Grenzkrieg.*Grenzstreifen \(ganze gemeinsame Grenze\).*Sith vs\. Republik/); assert.match(s2.text, /Liegt in Konfliktzone: .*Grenzgefechte Ost/);
});

// ---------------------------------------------------------------- Kalender (Monate/Tage)
test('Kalender: aktivieren, Story/Weltnotizen/Geld mit Tag und Monat', async () => {
  const off = await mcp(TOK.editor, 'add_story_entry', { timeline: 'Haupt', title: 'Ohne Kalender', text: 'x', year: '10 n.K.', month: 'Elona', day: 3 });
  assert.ok(off.isError && /kein Kalender/.test(off.text), 'ohne aktiven Kalender keine Monate');
  const bad = await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', months: [{ name: 'Leer', days: 0 }] });
  assert.ok(bad.isError);
  const cal = await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', preset: 'gsc' });
  assert.ok(!cal.isError, cal.text); assert.equal(cal.data.daysPerYear, 368); assert.equal(cal.data.enabled, true);
  const a = await mcp(TOK.editor, 'add_story_entry', { timeline: 'Haupt', title: 'Ankunft', text: 'Wir landen.', year: '10 n.K.', month: 'Kelona', day: 12 });
  assert.ok(!a.isError, a.text); assert.equal(a.data.section.yearLabel, '12. Kelona 10 n.K.');
  const b = await mcp(TOK.editor, 'add_story_entry', { timeline: 'Haupt', title: 'Vorher', text: 'Abflug.', year: '3. Elona 10 n.K.' });
  assert.ok(!b.isError, b.text); assert.equal(b.data.section.yearLabel, '3. Elona 10 n.K.');
  const tooBig = await mcp(TOK.editor, 'add_story_entry', { timeline: 'Haupt', title: 'X', text: 'x', year: '10 n.K.', month: 'Elona', day: 36 });
  assert.ok(tooBig.isError && /1…35/.test(tooBig.text));
  const ls = await mcp(TOK.viewer, 'list_story', { timeline: 'Haupt' });
  assert.ok(ls.text.indexOf('Vorher') < ls.text.indexOf('Ankunft'), 'nach Tag/Monat sortiert');
  const upd = await mcp(TOK.editor, 'update_story_entry', { timeline: 'Haupt', id: b.data.section.id, month: 'Welona', day: 1 });
  assert.equal(upd.data.section.yearLabel, '1. Welona 10 n.K.');
  const s = await mcp(TOK.viewer, 'get_summary', { timeline: 'Haupt' });
  assert.match(s.text, /aktuelles RP-Datum \(neuester Story-Abschnitt\): 1\. Welona 10 n\.K\./);
  // Weltnotiz: zwei Stände im selben Jahr
  await mcp(TOK.editor, 'upsert_world_note', { timeline: 'Haupt', title: 'Hafenlage', text: 'ruhig', year: '10 n.K.', month: 'Elona', day: 1 });
  await mcp(TOK.editor, 'upsert_world_note', { timeline: 'Haupt', title: 'Hafenlage', text: 'blockiert', year: '10 n.K.', month: 'Selona', day: 20 });
  const w1 = await mcp(TOK.viewer, 'list_world_notes', { timeline: 'Haupt', year: '10 n.K.', month: 'Kelona', day: 5 });
  assert.match(w1.text, /ruhig/); assert.doesNotMatch(w1.text, /blockiert/);
  const w2 = await mcp(TOK.viewer, 'list_world_notes', { timeline: 'Haupt', year: '10 n.K.', history: true });
  assert.match(w2.text, /blockiert.*seit 20\. Selona 10 n\.K\.|seit 20\. Selona 10 n\.K\..*blockiert/s); assert.match(w2.text, /1\. Elona 10 n\.K\.: \[gesichert\] ruhig/);
  // Geld mit Datum
  const m = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin', moneyDelta: 500, moneyReason: 'Belohnung', moneyMonth: 'Telona', moneyDay: 2 });
  assert.ok(!m.isError, m.text);
  const ch = await mcp(TOK.viewer, 'get_character', { timeline: 'Haupt', name: 'Arin' });
  assert.match(ch.text, /\+500 \(Belohnung\) – 2\. Telona/);
  // Kalender wechseln: nicht vorhandene Monate fallen weg, Jahr bleibt
  const g = await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', preset: 'custom', months: [{ name: 'Frost', days: 30 }, { name: 'Glut', days: 30 }] });
  assert.ok(!g.isError, g.text); assert.ok(g.data.adjustedEntries > 0);
  const gc = await mcp(TOK.viewer, 'get_calendar', { timeline: 'Haupt' });
  assert.match(gc.text, /Frost/);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8'));
  assert.ok(tl.story.every(e => e.year === 10 && (!e.month || e.month <= 2)));
  const offAgain = await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', enabled: false });
  assert.equal(offAgain.data.enabled, false);
  const plain = await mcp(TOK.viewer, 'list_story', { timeline: 'Haupt' });
  assert.match(plain.text, /\(10 n\.K\./, 'ohne Kalender wieder nur Jahre');
  const canon = await mcp(TOK.admin, 'set_calendar', { timeline: 'Kanon', preset: 'gsc' });
  assert.ok(canon.isError, 'Kanon bleibt schreibgeschützt');
});

test('Aktuelles Datum: setzen, weiterzählen, rechnen', async () => {
  await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', preset: 'gsc', enabled: true });
  const s = await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', date: '33. Welona 10 n.K.' });
  assert.ok(!s.isError, s.text); assert.equal(s.data.current.label, '33. Welona 10 n.K.'); assert.equal(s.data.current.dayOfYear, 363);
  const adv = await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', advanceDays: 10 });
  assert.equal(adv.data.current.label, '5. Festwoche 1 11 n.K.', 'über den Jahreswechsel'); assert.equal(adv.data.daysPassed, 10);
  const g = await mcp(TOK.viewer, 'get_current_date', { timeline: 'Haupt', compare: '1. Elona 11 n.K.' });
  assert.match(g.text, /Aktuelles Datum \(Haupt\): 5\. Festwoche 1 11 n\.K\./); assert.match(g.text, /Tag 5 von 368/); assert.match(g.text, /in 1 Tagen/); assert.match(g.text, /Elona \(35\)/);
  const c1 = await mcp(TOK.viewer, 'calc_date', { timeline: 'Haupt', addDays: 40 });
  assert.equal(c1.data.result, '5. Kelona 11 n.K.');
  const c2 = await mcp(TOK.viewer, 'calc_date', { timeline: 'Haupt', from: '1. Elona 5 n.K.', to: '1. Elona 11 n.K.' });
  assert.equal(c2.data.days, 6 * 368); assert.equal(c2.data.years, 6); assert.equal(c2.data.remainingDays, 0);
  const sum = await mcp(TOK.viewer, 'get_summary', { timeline: 'Haupt' });
  assert.match(sum.text, /aktuelles RP-Datum: 5\. Festwoche 1 11 n\.K\./);
  // neue Weltnotiz-Stände nehmen das aktuelle Datum
  const wn = await mcp(TOK.editor, 'upsert_world_note', { timeline: 'Haupt', title: 'Neujahr', text: 'Feste' });
  assert.match(JSON.stringify(wn.data.note.revisions), /5\. Festwoche 1 11 n\.K\./);
  const clr = await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', clear: true });
  assert.ok(!clr.isError);
  const off = await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', enabled: false });
  assert.equal(off.data.enabled, false);
  const noCal = await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', advanceDays: 1 });
  assert.ok(noCal.isError && /Kalender/.test(noCal.text));
  const yr = await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', year: '12 n.K.', advanceYears: 2 });
  assert.equal(yr.data.current.label, '14 n.K.');
});

test('Charakter: Geburtstag, berechnetes Alter, nächster Geburtstag', async () => {
  const y = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin', birth: '-10 n.K.' });
  assert.ok(!y.isError, y.text);
  await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', year: '14 n.K.' });
  let g = await mcp(TOK.viewer, 'get_character', { timeline: 'Haupt', name: 'Arin' });
  assert.match(g.text, /Alter – Geburtstag: 24 Jahre – 10 v\.K\./);
  await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', preset: 'gsc', enabled: true });
  await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', date: '18. Kelona 14 n.K.' });
  const d = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin', birth: '-10 n.K.', birthMonth: 'Kelona', birthDay: 20 });
  assert.ok(!d.isError, d.text);
  g = await mcp(TOK.viewer, 'get_character', { timeline: 'Haupt', name: 'Arin' });
  assert.match(g.text, /Alter – Geburtstag: 23 Jahre – 20\. Kelona 10 v\.K\. \(nächster Geburtstag in 2 Tagen\)/);
  const bad = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin', birthMonth: 'Kelona', birthDay: 40 });
  assert.ok(bad.isError && /1…35/.test(bad.text));
  const lst = await mcp(TOK.viewer, 'list_characters', { timeline: 'Haupt' });
  assert.ok(!lst.isError);
  const clr = await mcp(TOK.editor, 'upsert_character', { timeline: 'Haupt', name: 'Arin', birth: '' });
  assert.ok(!clr.isError);
  g = await mcp(TOK.viewer, 'get_character', { timeline: 'Haupt', name: 'Arin' });
  assert.doesNotMatch(g.text, /Geburtstag/);
  await mcp(TOK.editor, 'set_current_date', { timeline: 'Haupt', clear: true });
  await mcp(TOK.editor, 'set_calendar', { timeline: 'Haupt', enabled: false });
});

test('Chatverlauf: speichern mit Rollen, Textblock aufteilen, lesen, ersetzen, leeren', async () => {
  const a = await mcp(TOK.editor, 'append_chat_log', { timeline: 'Haupt', messages: [{ role: 'user', text: 'Ich betrete die Cantina.' }, { role: 'assistant', text: 'Rauch hängt in der Luft.\nEin Rodianer mustert dich.' }] });
  assert.ok(!a.isError, a.text); assert.equal(a.data.added, 2); assert.equal(a.data.user, 1);
  const b = await mcp(TOK.editor, 'append_chat_log', { timeline: 'Haupt', text: 'Du: Ich setze mich an die Bar.\nChatGPT: Der Barkeeper nickt.\nEr stellt ein Glas hin.\n**Du:** Danke.' });
  assert.ok(!b.isError, b.text); assert.equal(b.data.added, 3); assert.equal(b.data.total, 5);
  const g = await mcp(TOK.viewer, 'get_chat_log', { timeline: 'Haupt' });
  assert.match(g.text, /Nachrichten 1–5 von 5/);
  assert.match(g.text, /\[3\] Du:\nIch setze mich an die Bar\./); assert.match(g.text, /\[4\] ChatGPT:\nDer Barkeeper nickt\.\nEr stellt ein Glas hin\./);
  const s = await mcp(TOK.viewer, 'get_chat_log', { timeline: 'Haupt', query: 'rodianer' });
  assert.match(s.text, /von 1 \(Suche/);
  const bad = await mcp(TOK.editor, 'append_chat_log', { timeline: 'Haupt', messages: [{ role: 'erzähler2', text: 'x' }] });
  assert.ok(bad.isError);
  const ro = await rpc(TOK.viewer, 'tools/list'); assert.ok(!ro.tools.some(t => t.name === 'append_chat_log'));
  const r = await mcp(TOK.editor, 'append_chat_log', { timeline: 'Haupt', mode: 'replace', messages: [{ role: 'user', text: 'Neu' }] });
  assert.equal(r.data.total, 1);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', 'Haupt.json'), 'utf8'));
  assert.equal(tl.chatlog, undefined, 'Verlauf liegt nicht in der Zeitlinien-Datei');
  assert.ok(fs.existsSync(path.join(DATA, 'chatlogs', 't1.json')));
  const no = await call('DELETE', '/api/v1/chatlog', { timeline: 'Haupt', all: true, confirm: 'falsch' }, TOK.editor);
  assert.equal(no.status, 400);
  const yes = await call('DELETE', '/api/v1/chatlog', { timeline: 'Haupt', all: true, confirm: 'Haupt' }, TOK.editor);
  assert.equal(yes.status, 200); assert.equal(yes.json.total, 0);
});

test('Zaubererwelt: eingebaute Globus-Welt, Kanon kopierbar, Orte per lat/lon, Grundrisse der Schulen', async () => {
  const ws = await call('GET', '/api/v1/worlds', null, TOK.admin);
  const wz = ws.json.find(w => w.id === 'wizarding'); assert.ok(wz && wz.builtin && wz.type === 'globe');
  const hog = await call('GET', '/api/v1/place?timeline=canon-wizarding&name=Hogwarts', null, TOK.admin);
  assert.strictEqual(hog.status, 200); assert.strictEqual(hog.json.type, 'school'); assert.strictEqual(hog.json.floorPlan, 'Hogwarts'); assert.match(hog.json.studentsFrom, /Irland/);
  assert.ok(Math.abs(hog.json.lat - 57) < 0.01 && Math.abs(hog.json.lon + 4.9) < 0.01);
  // Kanon ist schreibgeschützt
  const ro = await call('POST', '/api/v1/place?timeline=canon-wizarding', { name: 'Neu' }, TOK.admin); assert.ok(ro.status >= 400);
  // Kopie anlegen, Ort mit Erdkoordinaten setzen
  const cp = await call('POST', '/api/v1/timeline/copy', { from: 'canon-wizarding', name: 'Mein Hogwarts-RP' }, TOK.admin); assert.strictEqual(cp.status, 201);
  const add = await call('POST', '/api/v1/place?timeline=' + encodeURIComponent(cp.json.id), { name: 'Fuchsbau', type: 'village', lat: 50.7, lon: -3.25 }, TOK.admin);
  assert.ok(add.status === 201, add.text);
  const got = await call('GET', '/api/v1/place?timeline=' + encodeURIComponent(cp.json.id) + '&name=Fuchsbau', null, TOK.admin);
  assert.ok(Math.abs(got.json.lat - 50.7) < 0.01 && Math.abs(got.json.lon + 3.25) < 0.01);
  const bad = await call('POST', '/api/v1/place?timeline=' + encodeURIComponent(cp.json.id), { name: 'X', lat: 95, lon: 0 }, TOK.admin); assert.strictEqual(bad.status, 400);
  // alle acht Schulen haben einen Grundriss; Räume liegen im Raster und überlappen nicht
  global.window = global; require('../src/worlds/wizarding.js'); const H = require('../src/housing-core.js');
  const tl = global.window.IAM_WORLDS.wizarding.canonTimeline('de');
  const schools = tl.objects.filter(o => o.type === 'school'); assert.strictEqual(schools.length, 8);
  for (const s of schools) assert.ok(tl.housing.some(h => h.place === s.id), 'Grundriss fehlt: ' + s.name);
  for (const h of tl.housing) for (const d of h.decks) { assert.strictEqual(d.style, 'map'); assert.ok(fs.existsSync(path.join(ROOT, 'src', d.image.src)), 'Karte fehlt: ' + d.image.src); }
  const st = await call('GET', '/' + tl.housing[0].decks[0].image.src); assert.strictEqual(st.status, 200); assert.match(st.text, /<svg/);
  for (const h of H.normalize(JSON.parse(JSON.stringify(tl.housing)))) for (const d of h.decks) {
    const seen = new Map();
    for (const r of d.rooms) for (const [x, y, w, hh] of r.rects) {
      assert.ok(x >= 0 && y >= 0 && x + w <= d.cols && y + hh <= d.rows, `${h.name}/${r.name} ragt aus dem Raster`);
      for (let i = x; i < x + w; i++) for (let j = y; j < y + hh; j++) { const k = i + ',' + j, o = seen.get(k); assert.ok(!o || o === r.id, `${h.name}: ${r.name} überlappt ${o}`); seen.set(k, r.id); }
    }
  }
});

test('Zeitlinie löschen entfernt Chatverlauf, nur hier genutzte Bilder und Einzelrechte', async () => {
  const img = n => path.join(DATA, 'images', n);
  fs.mkdirSync(path.join(DATA, 'images'), { recursive: true });
  for (const n of ['img_only1.png', 'img_shared.png']) fs.writeFileSync(img(n), 'x');
  fs.writeFileSync(path.join(DATA, 'timelines', 'Weg.json'), JSON.stringify({ id: 'tdel', name: 'Weg', world: 'w1', eras: [{ id: 'e1', name: 'A', year: 0, control: {}, zones: [] }], factions: [],
    objects: [{ id: 'o1', name: 'Ort', type: 'city', x: 1, y: 1, image: 'images/img_only1.png' }], characters: [{ id: 'c1', name: 'Hans', image: 'images/img_shared.png' }] }));
  fs.writeFileSync(path.join(DATA, 'timelines', 'Bleibt.json'), JSON.stringify({ id: 'tkeep', name: 'Bleibt', world: 'w1', eras: [{ id: 'e1', name: 'A', year: 0, control: {}, zones: [] }], factions: [], objects: [{ id: 'o2', name: 'X', type: 'city', x: 1, y: 1, image: 'images/img_shared.png' }] }));
  fs.mkdirSync(path.join(DATA, 'chatlogs'), { recursive: true }); fs.writeFileSync(path.join(DATA, 'chatlogs', 'tdel.json'), '{"messages":[]}');
  const r = await call('DELETE', '/api/files/timelines/Weg.json', null, TOK.admin); assert.strictEqual(r.status, 200, r.text);
  assert.ok(!fs.existsSync(path.join(DATA, 'timelines', 'Weg.json')));
  assert.ok(!fs.existsSync(path.join(DATA, 'chatlogs', 'tdel.json')), 'Chatverlauf gelöscht');
  assert.ok(!fs.existsSync(img('img_only1.png')), 'nur hier genutztes Bild gelöscht');
  assert.ok(fs.existsSync(img('img_shared.png')), 'anderswo genutztes Bild bleibt');
  fs.rmSync(path.join(DATA, 'timelines', 'Bleibt.json'));
});

test('Housing: 4K-Grundriss per MCP (große Anfrage), alte Räume löschen, altes Bild aufräumen', async () => {
  const cp = await call('POST', '/api/v1/timeline/copy', { from: 'canon-wizarding', name: 'Grundriss-Test' }, TOK.admin); assert.strictEqual(cp.status, 201);
  // PNG-Kopf mit 3840×2160 plus ~12 MB Füllung → größer als die alte 2-MB-Grenze
  const head = Buffer.from(PNG.split(',')[1], 'base64'); head.writeUInt32BE(3840, 16); head.writeUInt32BE(2160, 20);
  const big = 'data:image/png;base64,' + Buffer.concat([head, Buffer.alloc(12 * 1024 * 1024)]).toString('base64');
  const r = await mcp(TOK.admin, 'set_deck_image', { timeline: cp.json.id, housing: 'Hogwarts', deck: 'Erdgeschoss', data: big, clearRooms: true, style: 'map' });
  const txt = JSON.stringify(r); assert.match(txt, /3840×2160/); assert.doesNotMatch(txt, /warning/);
  const tl = JSON.parse(fs.readFileSync(path.join(DATA, 'timelines', fs.readdirSync(path.join(DATA, 'timelines')).find(f => fs.readFileSync(path.join(DATA, 'timelines', f), 'utf8').includes('Grundriss-Test'))), 'utf8'));
  const d = tl.housing.find(h => h.name === 'Hogwarts').decks.find(x => x.name === 'Erdgeschoss');
  assert.strictEqual(d.rooms.length, 0); assert.strictEqual(d.image.w, 3840); assert.strictEqual(d.style, 'map');
  const first = d.image.src;
  // kleines Bild → Warnung; das alte große Bild wird gelöscht
  const r2 = await mcp(TOK.admin, 'set_deck_image', { timeline: cp.json.id, housing: 'Hogwarts', deck: 'Erdgeschoss', data: PNG });
  assert.match(JSON.stringify(r2), /Vorschaubild/);
  assert.ok(!fs.existsSync(path.join(DATA, first)), 'altes Bild entfernt');
  const c = await mcp(TOK.admin, 'clear_deck_rooms', { timeline: cp.json.id, housing: 'Hogwarts', deck: 'Kerker' });
  assert.match(JSON.stringify(c), /deletedRooms/);
});
