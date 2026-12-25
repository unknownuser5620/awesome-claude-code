// Erzeugt data/atlas.js: die Landkarte im Quiz mit Ländern, Bundesstaaten, Seen und Orten.
//
// Quelle: Natural Earth (gemeinfrei). Diese Ebenen von https://www.naturalearthdata.com laden und je in einen
// Ordner mit dem Namen der Ebene entpacken:
//   ne_50m_admin_0_countries, ne_50m_admin_0_map_subunits, ne_50m_admin_1_states_provinces_lakes,
//   ne_50m_admin_1_states_provinces_lines, ne_50m_lakes, ne_10m_populated_places
//
// Aufruf (Pakete und Ebenen in beliebige Verzeichnisse legen, nicht ins Repo):
//   npm install --prefix /tmp/karte shapefile topojson-client topojson-server topojson-simplify
//   MODULE_DIR=/tmp/karte NE_DIR=/tmp/karte/ne node geoguessr-metas/tools/build-atlas.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(pathToFileURL(join(process.env.MODULE_DIR || app, 'x.js')));
const topojson = { ...req('topojson-client'), ...req('topojson-server'), ...req('topojson-simplify') };
const shapefile = req('shapefile');
const read = async (n) => (await shapefile.read(join(process.env.NE_DIR, n, `${n}.shp`), join(process.env.NE_DIR, n, `${n}.dbf`), { encoding: 'utf-8' })).features
  .map((f) => ({ ...f, properties: Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toUpperCase(), typeof v === 'string' ? v.replace(/\0/g, '').trim() : v])) }));

globalThis.window = {};
for (const file of ['europe', 'africa', 'asia', 'americas', 'oceania', 'extras']) await import(pathToFileURL(join(app, 'data', file + '.js')));
const NAMES = Object.fromEntries([...window.COUNTRIES, ...window.SPECIALS].map((c) => [c.id, c.name]));

// ---------------------------------------------------------------- Projektion „Natural Earth“, dieselbe wie in art.js
const SIZE = 10000 / (2 * Math.PI * 0.8707);
const rise = (p) => { const a = p * p, b = a * a; return p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b))); };
const spot = ([lng, lat]) => {
  const p = (lat * Math.PI) / 180, a = p * p, b = a * a;
  return [5000 + SIZE * ((lng * Math.PI) / 180) * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b))), SIZE * (rise((84.2 * Math.PI) / 180) - rise(p))];
};
const each = (g, fn) => (typeof g[0] === 'number' ? fn(g) : g.map((x) => each(x, fn)));
const flat = (f, id) => ({ type: 'Feature', id, properties: {}, geometry: { type: f.geometry.type, coordinates: each(f.geometry.coordinates, spot) } });
const K = Number(process.env.GITTER || 4); // Gitter: 4 Schritte je Karteneinheit, rund ein Kilometer
const R = (v) => Math.round(v * K);

// ---------------------------------------------------------------- Länder
const LAND = { KOS: 'xk', SOL: 'so', CYN: 'cy', SAH: 'eh', PSX: 'ps', IOT: 'io', SGS: 'gs', SHN: 'sh', ATC: 'au', KAS: 'in' };
const EIGEN = { NSV: 'sj', RUC: 'ua', REU: 're', MTQ: 'mq', GLP: 'gp', GUF: 'gf', MYT: 'yt', CXR: 'cx', CCK: 'cc', NLY: 'bq' };
const units = await read('ne_50m_admin_0_map_subunits'), lands = await read('ne_50m_admin_0_countries');
const idOf = (p) => EIGEN[p.SU_A3] ?? LAND[p.ADM0_A3] ?? String(p.ISO_A2_EH).toLowerCase();
const parts = units.filter((f) => f.properties.ADM0_A3 !== 'ATA').map((f) => flat(f, idOf(f.properties)));
for (const f of units) if (f.properties.ADM0_A3 !== 'ATA' && !/^[a-z]{2}$/.test(idOf(f.properties))) console.warn('ohne Kürzel:', f.properties.ADM0_A3, f.properties.SU_A3, f.properties.NAME_DE);

const ring = (r) => { let s = 0; for (let i = 0; i + 1 < r.length; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(s / 2); };
const raw = topojson.topology({ land: { type: 'FeatureCollection', features: parts } });
const thin = topojson.simplify(topojson.presimplify(topojson.topology({ land: { type: 'FeatureCollection', features: parts } })), Number(process.env.FEIN || 2));
const path = (rings, close) => {
  let out = '';
  for (const r of rings) {
    const p = [];
    for (const c of r) { const q = c.map(R), l = p.at(-1); if (!l || l[0] !== q[0] || l[1] !== q[1]) p.push(q); }
    if (close && p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
    if (p.length < (close ? 3 : 2)) continue;
    let [x, y] = p[0], s = `M${x} ${y}l`, first = true;
    for (const [a, b] of p.slice(1)) { const dx = a - x, dy = b - y; s += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy; first = false; x = a; y = b; }
    out += s + (close ? 'z' : '');
  }
  return out;
};
const land = {}, box = {};
const SMALL = Number(process.env.KLEIN || 0.3);
for (const id of [...new Set(parts.map((p) => p.id))]) {
  const merge = (t) => topojson.merge(t, t.objects.land.geometries.filter((g) => g.id === id)).coordinates;
  const size = (polys) => polys.reduce((a, p) => a + ring(p[0]), 0);
  const full = merge(raw); let polys = merge(thin);
  if (size(polys) < size(full) * 0.6) polys = full; // Winzige Gebiete bleiben ungekürzt
  polys = polys.map((p) => [ring(p[0]), p]).sort((a, b) => b[0] - a[0]).filter(([a], i) => i < 9 || a > SMALL).map((x) => x[1]);
  const d = path(polys.flat(), true);
  if (!d) { console.warn('zu klein für eine Form:', id); continue; }
  const pts = polys.flatMap((p) => p[0]);
  box[id] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))].map(R);
  land[id] = d;
}
// Beschriftung: Stelle, Zoomstufe, ab der sie erscheint, und deutscher Name
const KURZ = { cd: 'DR Kongo', cg: 'Kongo', fm: 'Mikronesien', va: 'Vatikanstadt', um: 'US-Außengebiete', tf: 'Französische Südgebiete', cz: 'Tschechien', kn: 'St. Kitts und Nevis', vc: 'St. Vincent und die Grenadinen', bq: 'Karibische Niederlande' };
const label = {};
const own = new Set(Object.values(EIGEN).filter((x) => x !== 'ua'));
for (const f of [...lands, ...units.filter((u) => own.has(idOf(u.properties)))]) {
  const p = f.properties, id = own.has(idOf(p)) ? idOf(p) : LAND[p.ADM0_A3] ?? String(p.ISO_A2_EH).toLowerCase();
  if (['SOL', 'CYN', 'ATC', 'KAS', 'ATA', 'IOA'].includes(p.ADM0_A3) && !own.has(id)) continue;
  if (label[id] || p.LABEL_X === undefined) continue;
  label[id] = [...spot([p.LABEL_X, p.LABEL_Y]).map(R), p.MIN_LABEL, NAMES[id] || KURZ[id] || p.NAME_DE];
}
for (const id of Object.keys(land)) if (!label[id]) console.warn('ohne Beschriftung:', id);
for (const id of Object.keys(NAMES)) if (!land[id] && id !== 'aq') console.warn('Land der App ohne Form:', id);

// ---------------------------------------------------------------- Bundesstaaten und Provinzen der großen Länder, Seen
const states = (await read('ne_50m_admin_1_states_provinces_lakes')).map((f) => f.properties)
  .map((p) => [p.NAME_DE || p.NAME, ...spot([p.LONGITUDE, p.LATITUDE]).map(R), p.MIN_LABEL, p.ADM0_A3]).filter((s) => s[0] && s[1] > 0);
const borders = await read('ne_50m_admin_1_states_provinces_lines');
const cuts = topojson.simplify(topojson.presimplify(topojson.topology({ l: { type: 'FeatureCollection', features: borders.map((f) => flat(f)) } })), Number(process.env.GROB || 4));
const lines = topojson.feature(cuts, cuts.objects.l).features.map((f) => f.geometry).flatMap((g) => (g.type === 'LineString' ? [g.coordinates] : g.coordinates));
const lakes = (await read('ne_50m_lakes')).map((f) => flat(f)).flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).filter((p) => ring(p[0]) > 100);
const wet = topojson.simplify(topojson.presimplify(topojson.topology({ l: { type: 'MultiPolygon', coordinates: lakes } })), 2);

// ---------------------------------------------------------------- Orte: Name, Stelle, Zoomstufe
const MAX = Number(process.env.ORTE || 6);
const towns = (await read('ne_10m_populated_places')).map((f) => f.properties).filter((p) => p.POP_MAX > 0 && !/station/i.test(p.FEATURECLA) && p.LATITUDE > -60)
  .map((p) => ({ n: (p.NAME_DE || p.NAME).replace(/[;|]/g, ' '), p: spot([p.LONGITUDE, p.LATITUDE]).map(R), z: p.MIN_ZOOM, cap: /^Admin-0 capital/.test(p.FEATURECLA), pop: p.POP_MAX, iso: String(p.ISO_A2).toLowerCase() }));
// In Ländern mit wenigen Orten kommen auch kleinere dazu
const per = {}; for (const t of [...towns].sort((a, b) => a.z - b.z || b.pop - a.pop)) (per[t.iso] ||= []).push(t);
const keep = towns.filter((t) => t.z <= MAX || t.cap || (NAMES[t.iso] && per[t.iso].indexOf(t) < 14)).sort((a, b) => a.z - b.z || b.pop - a.pop);
const places = keep.map((t) => `${t.n}|${t.p.join('|')}|${Math.round(t.z * 10)}${t.cap ? '|1' : ''}`).join(';');

const js = `// Erzeugt mit tools/build-atlas.mjs. Nicht von Hand ändern.
// Karte: Natural Earth 1:50 Mio., Orte 1:10 Mio. (gemeinfrei). Alle Maße in ${K}teln der Karteneinheit von art.js.
window.ATLAS = {
  k: ${K},
  land: ${JSON.stringify(land)},
  box: ${JSON.stringify(box)},
  name: ${JSON.stringify(label)},
  staaten: ${JSON.stringify(states.map((s) => s.slice(0, 4)))},
  grenzen: ${JSON.stringify(path(lines, false))},
  seen: ${JSON.stringify(path(topojson.feature(wet, wet.objects.l).geometry.coordinates.flat(), true))},
  orte: ${JSON.stringify(places)},
};
`;
writeFileSync(process.env.OUT || join(app, 'data', 'atlas.js'), js);
const kb = (s) => (Buffer.byteLength(typeof s === 'string' ? s : JSON.stringify(s)) / 1024).toFixed(0) + ' KB';
console.log(`${Object.keys(land).length} Länder ${kb(land)}, Namen ${kb(label)}, ${states.length} Staaten ${kb(states)}, Grenzen ${kb(path(lines, false))}, Seen ${lakes.length}, ${keep.length} Orte ${kb(places)}, zusammen ${kb(js)}`);
