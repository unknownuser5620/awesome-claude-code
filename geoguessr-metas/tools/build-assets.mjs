// Erzeugt data/world.js (Weltkarte) und flags.webp (Flaggenbogen).
//
// Quellen: Natural Earth 1:50 Mio. über world-atlas (ISC / gemeinfrei),
//          flag-icons (MIT).
//
// Aufruf (Pakete in ein beliebiges Verzeichnis legen, nicht ins Repo):
//   npm install --prefix /tmp/karte world-atlas@2.0.2 topojson-client topojson-simplify \
//       d3-geo flag-icons@7.9.0 playwright
//   MODULE_DIR=/tmp/karte node geoguessr-metas/tools/build-assets.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..');
const req = createRequire(pathToFileURL(join(process.env.MODULE_DIR || here, 'x.js')));
const topojson = { ...req('topojson-client'), ...req('topojson-simplify') };
const d3 = req('d3-geo');

globalThis.window = {};
for (const file of ['europe', 'africa', 'asia', 'americas', 'oceania', 'extras']) {
  await import(pathToFileURL(join(app, 'data', file + '.js')));
}
const codes = [...window.COUNTRIES, ...window.SPECIALS].map((c) => c.id);

// ---------------------------------------------------------------- Karte
// ISO-3166-Nummer → Kürzel. Kosovo hat keine Nummer und wird über den Namen zugeordnet.
const NUM = Object.fromEntries(`
  008 al, 020 ad, 032 ar, 036 au, 040 at, 050 bd, 056 be, 060 bm, 064 bt, 068 bo, 070 ba, 072 bw, 076 br,
  100 bg, 116 kh, 124 ca, 152 cl, 156 cn, 170 co, 188 cr, 191 hr, 531 cw, 196 cy, 203 cz, 208 dk, 214 do,
  218 ec, 233 ee, 748 sz, 234 fo, 246 fi, 250 fr, 268 ge, 276 de, 288 gh, 300 gr, 304 gl, 316 gu, 320 gt,
  344 hk, 348 hu, 352 is, 356 in, 360 id, 372 ie, 833 im, 376 il, 380 it, 392 jp, 832 je, 400 jo, 398 kz,
  404 ke, 417 kg, 418 la, 428 lv, 422 lb, 426 ls, 438 li, 440 lt, 442 lu, 446 mo, 450 mg, 458 my, 470 mt,
  484 mx, 492 mc, 496 mn, 499 me, 516 na, 524 np, 528 nl, 554 nz, 566 ng, 807 mk, 580 mp, 578 no, 512 om,
  586 pk, 275 ps, 591 pa, 600 py, 604 pe, 608 ph, 616 pl, 620 pt, 630 pr, 634 qa, 642 ro, 643 ru, 646 rw,
  666 pm, 674 sm, 678 st, 686 sn, 688 rs, 702 sg, 703 sk, 705 si, 710 za, 410 kr, 724 es, 144 lk, 752 se,
  756 ch, 158 tw, 764 th, 788 tn, 792 tr, 800 ug, 804 ua, 784 ae, 826 gb, 840 us, 850 vi, 858 uy, 704 vn,
  248 ax, 016 as, 004 af, 112 by, 086 io, 818 eg, 238 fk, 368 iq, 466 ml, 612 pn, 239 gs, 834 tz, 548 vu,
  010 aq
`.trim().split(/,\s*/).map((pair) => pair.split(' ')));
let topo = JSON.parse(readFileSync(req.resolve('world-atlas/countries-50m.json')));
topo = topojson.presimplify(topo);
topo = topojson.simplify(topo, 0.012);

const geoms = topo.objects.countries.geometries;
const polys = {}; // id → Liste einzelner Polygone (Bogenlisten)
const add = (id, arcs) => (polys[id] ||= []).push(arcs);
for (const g of geoms) {
  const name = g.properties.name;
  const id = NUM[g.id] || { Kosovo: 'xk' }[name] || '';
  if (id === 'aq' || name === 'Ashmore and Cartier Is.') continue;
  for (const arcs of g.type === 'Polygon' ? [g.arcs] : g.arcs) {
    const f = topojson.feature(topo, { type: 'Polygon', arcs });
    const [lon, lat] = d3.geoCentroid(f);
    let to = id;
    if (name === 'France' && !(lon > -6 && lon < 10 && lat > 41 && lat < 52)) {
      to = lon > 54 && lon < 57 ? 're' : lat > 14 && lat < 15.2 && lon < -60 ? 'mq' : '';
    } else if (name === 'Norway' && (lat > 72.5 || lat < 50 || lon < 0)) {
      to = lat > 74 ? 'sj' : '';
    } else if (name === 'Netherlands' && lat < 40) {
      to = '';
    } else if (name === 'Russia' && lon > 32 && lon < 37 && lat > 44 && lat < 46.3) {
      to = 'ua'; // Krim: völkerrechtlich Ukraine
    } else if (name === 'Indian Ocean Ter.') {
      to = lon > 100 ? 'cx' : 'cc';
    }
    add(codes.includes(to) ? to : '_', arcs);
  }
}

const W = 10000;
const proj = d3.geoNaturalEarth1().precision(0.3);
proj.fitWidth(W, { type: 'Sphere' });
const top = proj([0, 84.2])[1];
const bottom = proj([0, -57.5])[1];
const [tx, ty] = proj.translate();
proj.translate([tx, ty - top]);
const H = Math.round(bottom - top);

// Pfad mit ganzzahligen, relativen Koordinaten – klein und gut komprimierbar
function toPath(geometry, clip) {
  let out = '';
  let cur = null;
  let start = null;
  let open = [];
  const flush = () => {
    if (open.length > 2) {
      let [x, y] = open[0];
      let s = `M${x} ${y}l`;
      let first = true;
      for (const [a, b] of open.slice(1)) {
        const dx = a - x;
        const dy = b - y;
        s += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy;
        first = false;
        x = a;
        y = b;
      }
      out += s + 'z';
    }
    open = [];
  };
  const ctx = {
    moveTo(x, y) { flush(); cur = [Math.round(x), Math.round(y)]; start = cur; open = [cur]; },
    lineTo(x, y) {
      const p = [Math.round(x), Math.round(y)];
      if (p[0] !== cur[0] || p[1] !== cur[1]) { open.push(p); cur = p; }
    },
    closePath() { flush(); },
    arc() {},
  };
  d3.geoPath(proj, ctx)(geometry);
  flush();
  return out;
}

const shapes = {};
const boxes = {};
let neutral = '';
for (const [id, list] of Object.entries(polys)) {
  const merged = id === '_'
    ? { type: 'GeometryCollection', geometries: list.map((arcs) => topojson.feature(topo, { type: 'Polygon', arcs }).geometry) }
    : topojson.merge(topo, list.map((arcs) => ({ type: 'Polygon', arcs })));
  const d = toPath(merged);
  if (id === '_') { neutral = d; continue; }
  if (d) shapes[id] = d;
  const b = d3.geoPath(proj).bounds(merged);
  boxes[id] = [b[0][0], b[0][1], b[1][0], b[1][1]].map(Math.round);
}

// Kleinstgebiete bekommen einen Punkt, damit man sie sieht und trifft.
const EXTRA = {
  gi: [-5.35, 36.14], sj: [16, 78.2], re: [55.53, -21.13], mq: [-61.0, 14.64], cx: [105.65, -10.49], cc: [96.87, -12.16],
  mc: [7.42, 43.74], sm: [12.45, 43.94], li: [9.55, 47.16], ad: [1.57, 42.54], mt: [14.4, 35.92], je: [-2.13, 49.21],
  im: [-4.53, 54.23], ax: [20.0, 60.2], fo: [-6.95, 62.05], lu: [6.1, 49.77], hk: [114.17, 22.35], mo: [113.55, 22.17], sg: [103.82, 1.35],
  st: [6.72, 0.3], bm: [-64.75, 32.32], cw: [-68.95, 12.18], pr: [-66.4, 18.22], vi: [-64.8, 18.05], pm: [-56.28, 46.9],
  gu: [144.78, 13.45], mp: [145.73, 15.18], as: [-170.72, -14.3], pn: [-130.1, -25.07], io: [72.42, -7.33], gs: [-36.7, -54.4],
  fk: [-59.2, -51.75], um: [-177.37, 28.21], vu: [167.7, -16.2], xk: null, qa: [51.2, 25.3],
};
const points = {};
for (const id of codes) {
  if (EXTRA[id]) points[id] = proj(EXTRA[id]).map(Math.round);
  if (!shapes[id] && !points[id] && id !== 'aq') console.warn('ohne Kartenform:', id);
}
const COLS = 12; // Spalten im Flaggenbogen
const js = `// Erzeugt mit tools/build-assets.mjs. Nicht von Hand ändern.
/*
Karte: Natural Earth 1:50 Mio. (gemeinfrei), aufbereitet mit world-atlas.
Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.

Flaggen (flags.webp): flag-icons, The MIT License (MIT)
Copyright (c) 2013 Panayiotis Lipiridis

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
window.WORLD = ${JSON.stringify({ w: W, h: H, neutral, shapes, boxes, points })};
window.FLAGS = ${JSON.stringify({ cols: COLS, order: codes })};
`;
writeFileSync(join(app, 'data/world.js'), js);
console.log('world.js', (js.length / 1024).toFixed(0) + ' KB', 'Formen', Object.keys(shapes).length, 'Punkte', Object.keys(points).length, W + '×' + H);

// ---------------------------------------------------------------- Flaggen
const CW = 96;
const CH = 72;
let playwright;
try { playwright = req('playwright'); } catch { playwright = createRequire(import.meta.url)('playwright'); }
const { chromium } = playwright;
const flags = codes.map((id) => {
  const file = req.resolve('flag-icons/package.json').replace('package.json', `flags/4x3/${id}.svg`);
  return 'data:image/svg+xml;base64,' + readFileSync(file).toString('base64');
});
const browser = await chromium.launch();
const page = await browser.newPage();
const webp = await page.evaluate(async ({ flags, COLS, CW, CH }) => {
  const c = document.createElement('canvas');
  c.width = COLS * CW;
  c.height = Math.ceil(flags.length / COLS) * CH;
  const g = c.getContext('2d');
  for (let i = 0; i < flags.length; i++) {
    const im = new Image();
    im.width = CW * 2;
    im.height = CH * 2;
    im.src = flags[i];
    await im.decode();
    g.drawImage(im, (i % COLS) * CW, Math.floor(i / COLS) * CH, CW, CH);
  }
  return c.toDataURL('image/webp', 0.86).split(',')[1];
}, { flags, COLS, CW, CH });
await browser.close();
writeFileSync(join(app, 'flags.webp'), Buffer.from(webp, 'base64'));
console.log('flags.webp', (webp.length * 0.75 / 1024).toFixed(0) + ' KB', flags.length, 'Flaggen in', COLS, 'Spalten');
