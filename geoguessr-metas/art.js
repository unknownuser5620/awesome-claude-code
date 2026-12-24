// Kleine Bilder: Merkmal eines Landes, Merkmal als Auswahlfeld, Flaggen und Karten.
{
  const { esc, uid, tone, path, rect, dot, line, bollard, hasBack, pole, warn, chevron, stop, board, plate } = window.Parts;
  const { scene, theme, car, carView } = window.Scene;
  const { tokens, first, scripts, SCRIPTS } = window.Clues;
  const W = 240, H = 150;
  const typical = (v) => { const t = tokens(v); return (t.some((x) => !x.maybe) ? t.filter((x) => !x.maybe) : t).map((x) => x.v); };
  const svg = (inner, w = W, h = H, cls = '') => `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
  const text = (s, x, y, fill = '#fff', size = 13, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="600" fill="${fill}" ${more}>${esc(s)}</text>`;
  const place = (inner, x, y, k, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${inner}</g>`;

  // Himmel und Boden in den Farben des Landes
  function back(L, w, h, ground) {
    const a = uid();
    return `<linearGradient id="${a}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(L.sky[0], 0.12)}"/><stop offset="1" stop-color="${L.sky[1]}"/></linearGradient>${rect(0, 0, w, h, `url(#${a})`)}${ground < h ? rect(0, ground, w, h - ground, L.g[0]) + rect(0, ground, w, 7, L.g[1]) : ''}`;
  }
  const L0 = theme({ land: 'temperate' });

  const bollards = (code, L, small) => {
    if (small) return svg(back(L, 110, H, 104) + `<ellipse cx="62" cy="140" rx="24" ry="4" fill="rgba(15,25,20,.28)"/>` + place(bollard(code), 55, 140, 1.24), 110, H, 'slim');
    const both = hasBack(code);
    const k = 1.18, y = 128;
    return svg(back(L, W, H, 96) + (both
      ? [[82, false, 'vorn'], [158, true, 'hinten']].map(([x, b, s]) => `<ellipse cx="${x + 8}" cy="${y}" rx="22" ry="4" fill="rgba(15,25,20,.28)"/>` + place(bollard(code, b), x, y, k) + text(s, x, 145, '#14210f', 13)).join('')
      : `<ellipse cx="${W / 2 + 8}" cy="${y}" rx="24" ry="4" fill="rgba(15,25,20,.28)"/>` + place(bollard(code), W / 2, y, k)));
  };
  const post = (x, y, h) => rect(x - 3, y, 6, h, '#8f989e') + rect(x + 0.5, y, 2.5, h, 'rgba(20,25,30,.25)');
  const signs = (list, L, draw, k, r) => {
    const two = list.length > 1, wide = (v) => String(v).endsWith('#');
    const xs = !two ? [W / 2] : wide(list[1]) ? [44, 156] : wide(list[0]) ? [84, 196] : [72, 168];
    return svg(back(L, W, H, 118) + xs.map((x, i) => post(x, 66, 72) + place(draw(list[i]), x, 66, two ? (wide(list[i]) ? 0.8 : 0.98) : k)).join(''));
  };
  // Straße von vorn: für Linien und Google-Auto
  function road(L, w, h, { c = '', e = '', both = false, solid = false, left = false } = {}) {
    const y0 = h * 0.3, mid = w * 0.5, X = (t, y) => mid + (left ? -t : t) * (0.05 + 0.95 * ((y - y0) / (h - y0))) * w * 0.62;
    const quad = (a, b, y1, y2, fill) => path(`M${X(a, y1).toFixed(1)} ${y1.toFixed(1)}L${X(b, y1).toFixed(1)} ${y1.toFixed(1)}L${X(b, y2).toFixed(1)} ${y2.toFixed(1)}L${X(a, y2).toFixed(1)} ${y2.toFixed(1)}z`, fill);
    const COL = { white: '#f7f8f5', yellow: '#f6bd1b', green: '#3da35d', dashed: '#f7f8f5' };
    const dashes = (a, b, fill) => { let s = ''; for (let t = 0.02; t < 1; t += 0.05 + t * 0.62) s += quad(a, b, y0 + (h - y0) * t, y0 + (h - y0) * Math.min(1, t + 0.02 + t * 0.34), fill); return s; };
    let s = back(L, w, h, y0) + quad(-0.92, 0.72, y0, h, '#6f7579');
    const m = -0.1;
    if (c) s += solid ? quad(m - 0.045, m - 0.015, y0, h, COL[c]) + quad(m + 0.015, m + 0.045, y0, h, COL[c]) : c === 'green' ? quad(m - 0.05, m + 0.05, y0, h, COL.green) + quad(m - 0.065, m - 0.045, y0, h, COL.white) + quad(m + 0.045, m + 0.065, y0, h, COL.white) : dashes(m - 0.018, m + 0.018, COL[c]);
    if (both) s += quad(m + 0.05, m + 0.085, y0, h, COL.yellow);
    if (e) for (const x of [-0.86, 0.66]) s += e === 'dashed' ? dashes(x - 0.014, x + 0.014, COL.white) : quad(x - 0.014, x + 0.014, y0, h, COL[e]);
    return s;
  }
  const isDouble = (id) => ['us', 'ca', 'pr', 'vi', 'gu', 'mp', 'as'].includes(id);
  const setPlate = (c, side, x, y, w, blank) => { const s = plate(c, side, { blank }); const [, vw, vh] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number); return s.replace('<svg class="plate"', `<svg class="plate" x="${x}" y="${y}" width="${w}" height="${((w * vh) / vw).toFixed(1)}"`); };
  const plateH = (c, w) => ({ long: 46 / 208, mid: 66 / 186, short: 80 / 156 }[first(c.plate.shape)] || 46 / 208) * w;
  function plates(c, blank = false) {
    const same = first(c.plate.f) === first(c.plate.r) && !(c.plate.mark || '').includes('crest2');
    const shape = first(c.plate.shape) || 'long';
    const bg = rect(0, 0, W, H, '#3f454b') + path(`M0 0H${W}V${H * 0.34}Q${W / 2} ${H * 0.5} 0 ${H * 0.34}z`, 'rgba(255,255,255,.07)');
    if (same) { const w = shape === 'long' ? 206 : shape === 'mid' ? 176 : 150; return svg(bg + setPlate(c, 'r', (W - w) / 2, (H - plateH(c, w)) / 2, w, blank)); }
    const w = shape === 'long' ? 172 : shape === 'mid' ? 116 : 100, h = plateH(c, w), x = shape === 'long' ? 58 : 84, gap = (H - 2 * h) / 3;
    return svg(bg + ['f', 'r'].map((s, i) => setPlate(c, s, x, gap + i * (h + gap), w, blank) + text(s === 'f' ? 'vorn' : 'hinten', shape === 'long' ? 30 : 46, gap + i * (h + gap) + h / 2 + 4.5, '#fff', 13)).join(''));
  }
  const CAR = [420, 262];
  function google(codes, L, left) {
    const [w, h] = CAR;
    let s = road(L, w, h, { c: 'white', e: 'white', left });
    if (codes.includes('boat')) s = back(L, w, h, h * 0.42) + rect(0, h * 0.42, w, h, '#3f8fae') + line(`M30 150h70M260 170h90M120 196h60`, 'rgba(255,255,255,.5)', 3) + path(`M${w * 0.24} ${h}Q${w * 0.3} ${h * 0.74} ${w * 0.5} ${h * 0.62}Q${w * 0.7} ${h * 0.74} ${w * 0.76} ${h}z`, '#e9ecee') + path(`M${w * 0.5} ${h * 0.62}Q${w * 0.7} ${h * 0.74} ${w * 0.76} ${h}H${w * 0.5}z`, '#c5ccd0');
    if (codes.includes('rift')) s += path('M205 0L188 26L212 46L186 74L204 92L224 92L236 72L214 46L228 24L222 0z', tone(L.sky[0], -0.25)) + path('M205 0L188 26L212 46L186 74L204 92L212 92L196 74L222 46L200 26L214 0z', '#fff', 'opacity=".75"');
    if (codes.includes('low')) s += path(`M0 ${h * 0.2}H${w * 0.26}L${w * 0.4} ${h * 0.32}V${h * 0.44}L0 ${h * 0.98}z`, '#b8ab98') + path(`M0 ${h * 0.2}H${w * 0.26}L${w * 0.4} ${h * 0.32}V${h * 0.35}L${w * 0.26} ${h * 0.25}H0z`, '#d2c7b5');
    if (codes.includes('follow')) s += place(car({}, true, '#23282c', { ghost: true }) + rect(-30, -166, 60, 12, '#e8a52b', 5), w * 0.52, h * 0.78, 0.8);
    const rest = codes.filter((k) => !['boat', 'rift', 'follow'].includes(k));
    return svg(s + (rest.length ? carView(rest, w, h, { cx: w * 0.5, side: left ? 'l' : 'r' }) : ''), w, h);
  }
  const POLE = [240, 384];
  function poles(code, L, { mark, base, form, label } = {}) {
    const [w, h] = POLE, y = 362, k = 0.415;
    const one = (x, z, s) => place(pole(code, { mark, base, h: 800, form }), x, z, s);
    const wires = [-28, 0, 28].map((o) => line(`M-10 ${60 + o * 0.12}Q${40 + o} ${74} ${w / 2 + o} ${y - 790 * k}Q${w * 0.8 + o * 0.6} ${64} ${w + 10} ${50 + o * 0.1}`, 'rgba(25,30,36,.55)', 1.2)).join('');
    return svg(back(L, w, h, 318) + (code === 'none' ? text('Kabel im Boden', w / 2, 350, '#14210f', 15) : wires + `<ellipse cx="${w / 2 + 12}" cy="${y}" rx="30" ry="5" fill="rgba(15,25,20,.26)"/>` + one(w / 2, y, k)), w, h, 'tall');
  }
  const form = (id) => (['is', 'kz'].includes(id) ? 'H' : id === 'ar' ? 'C' : 'A');

  // ------------------------------------------------------------ Merkmal eines Landes
  function country(id, c, { hide = false } = {}) {
    const L = theme(c), left = first(c.side) === 'l';
    if (id === 'plate') return plates(c);
    if (id === 'bollard') { const t = typical(c.bollard); return t[0] ? bollards(t[0], L) : ''; }
    if (id === 'pole') { const t = typical(c.pole); return t[0] ? poles(t[0], L, { mark: c.polemark || '', base: c.polebase || '', form: form(c.id) }) : ''; }
    if (id === 'warn') { const t = typical(c.warn); return t.length ? signs(t.slice(0, 2), L, warn, 1.12) : ''; }
    if (id === 'chev') { const t = typical(c.chev); return t.length ? signs(t.slice(0, 2), L, chevron, t[0].endsWith('#') ? 1.12 : 1.3) : ''; }
    if (id === 'stop') return c.stop ? signs([c.stop.replace(/\S+\?/g, '').trim() || c.stop.replace('?', '')], L, stop, 1.16) : '';
    if (id === 'dir') return c.sign ? svg(back(L, W, H, 122) + rect(66, 70, 7, 70, '#8f989e') + rect(167, 70, 7, 70, '#8f989e') + place(board(first(c.dir) || 'none', c.sign, c.road, c.id, hide), W / 2, c.road ? 76 : 68, { 2: 0.8, 4: 0.7, 6: 0.54 }[c.sign.split(/[;|]/).length] || 0.7)) : '';
    if (id === 'line') { const y = tokens(c.line?.c).filter((t) => !t.maybe).map((t) => t.v); return first(c.line?.c) || first(c.line?.e) ? svg(road(L, W, H, { c: y.includes('white') ? 'white' : y[0], both: y.includes('white') && y.includes('yellow'), e: first(c.line?.e), solid: isDouble(c.id), left })) : ''; }
    if (id === 'car') { const t = tokens(c.car); return t.length ? google((t.some((x) => !x.maybe) ? t.filter((x) => !x.maybe) : t.slice(0, 1)).map((x) => x.v), L, left) : ''; }
    return '';
  }

  // ------------------------------------------------------------ Auswahlfeld
  const sample = (f, r, strip = 'none', shape = 'long') => ({ id: 'x', plate: { f, r, strip, shape, text: '' } });
  const FEAT = { flat: 'steppe', hills: 'temperate', mountains: 'alpine', coast: 'med', forest: 'taiga', treeless: 'faroe', tropic: 'tropic', palms: 'atoll', med: 'med', savanna: 'bush', steppe: 'steppe', desert: 'desert', redsoil: 'redsoil', rice: 'rice', volcanic: 'andes', snow: 'snow', city: 'bigcity' };
  const cache = new Map();
  function option(id, v) {
    const key = id + ' ' + v;
    if (!cache.has(key)) cache.set(key, make(id, v));
    return cache.get(key);
  }
  function make(id, v) {
    if (id === 'side') return svg(road(L0, W, H, { c: 'white', e: 'white', left: v === 'l' }) + place(car({}, false, '#b7332c', { ghost: true }), v === 'l' ? 164 : 76, 104, 0.4));
    if (id === 'script') return svg(rect(0, 0, W, H, '#0b4ea2') + rect(8, 8, W - 16, H - 16, 'none', 10, 'stroke="#fff" stroke-width="3"') + text(SCRIPTS[v][1], W / 2, 91, '#fff', 46));
    if (id === 'plate') { const P = { ww: ['white', 'white'], wy: ['white', 'yellow'], yy: ['yellow', 'yellow'], kk: ['black', 'black'], bb: ['blue', 'blue'], rr: ['red', 'red'], nofront: ['none', 'white'] }[v]; const bars = (c) => plates(c, true); return bars(sample(P[0], P[1])); }
    if (id === 'strip') { const S = { left: 'blue', both: 'blue2', none: 'none', top: 'top', red: 'red', gold: 'yellowR' }[v]; return plates(sample('white', 'white', S), true); }
    if (id === 'shape') return plates(sample('white', 'white', 'none', v), true);
    if (id === 'center') return svg(road(L0, W, H, { c: v }));
    if (id === 'edge') return svg(road(L0, W, H, { e: v }));
    if (id === 'bollard') return bollards(v, L0, true);
    if (id === 'pole') {
      // Ausschnitt statt ganzer Mast: oben für die Bauart, unten für gestrichene Füße
      const base = v.startsWith('b-') || v === 'm-stripes' || v === 'm-yellow';
      const code = v.startsWith('b-') ? (v === 'b-concrete' ? 'wood' : 'round') : v.startsWith('m-') ? (v === 'm-transformer' ? 'wood' : 'round') : v;
      if (v === 'none') return svg(back(L0, W, H, 100) + text('Kabel im Boden', W / 2, 132, '#14210f', 15) + line('M0 116H240', 'rgba(20,30,15,.4)', 2, 'stroke-dasharray="8 6"'));
      const inner = pole(code, { mark: v.startsWith('m-') ? v.slice(2) : '', base: v.startsWith('b-') ? v.slice(2) : '', h: 800, form: 'A' });
      const k = base ? 0.46 : v === 'double' ? 0.17 : 0.4;
      return svg(back(L0, W, H, base || v === 'double' ? 118 : 200) + place(inner, W / 2, base || v === 'double' ? 138 : 800 * k + 22, k));
    }
    if (id === 'warn') return signs([v], L0, warn, 1.12);
    if (id === 'chev') return signs([v], L0, chevron, 1.3);
    if (id === 'stop') return signs([v], L0, stop, 1.16);
    if (id === 'dir') return svg(back(L0, W, H, 122) + rect(66, 70, 7, 70, '#8f989e') + rect(167, 70, 7, 70, '#8f989e') + place(board(v, 'Nordstadt; Altdorf', '', ''), W / 2, 68, 0.78));
    if (id === 'car') return google([v], L0, false);
    if (id === 'feat') return scene({ id: 'feat-' + v, side: 'r', land: FEAT[v] }, { W, H }).svg.replace('class="scene"', 'class="art"').replace(/ width="\d+" height="\d+"/, ' preserveAspectRatio="xMidYMid slice"');
    if (id === 'gen') return `<span class="art gen gen-${v}">${scene({ id: 'gen', side: 'r', land: 'kiwi', line: { c: 'white', e: 'white' }, pole: 'wood' }, { W, H }).svg.replace(/ width="\d+" height="\d+"/, '')}</span>`;
    if (id === 'sun') {
      const x = W / 2, y = 78, r = 48, to = v === 'z' ? 0 : r + 16, dy = v === 's' ? to : v === 'n' ? -to : 0;
      const sunDraw = (sx, sy) => Array.from({ length: 8 }, (_, i) => line(`M${sx} ${sy}l${(Math.cos(i * 0.785) * 17).toFixed(1)} ${(Math.sin(i * 0.785) * 17).toFixed(1)}`, '#ffc21c', 3)).join('') + dot(sx, sy, 10.5, '#ffc21c');
      return svg(rect(0, 0, W, H, '#3478b8') + dot(x, y, r, '#fff', 'opacity=".96"') + path(`M${x} ${y - 36}l9 36h-18z`, '#d3222a') + path(`M${x} ${y + 36}l9 -36h-18z`, '#5b646b') + (v === 'z' ? sunDraw(x, y) : '') + text('N', x + 26, y - 26, '#17191c', 15) + text('S', x + 26, y + 36, '#17191c', 15) + (v === 'z' ? '' : sunDraw(x, y + dy * 0.86)));
    }
    return '';
  }

  // ------------------------------------------------------------ Flaggen und Karten
  const { cols, order } = window.FLAGS, rows = Math.ceil(order.length / cols);
  const flag = (id, cls = '') => { const i = order.indexOf(id); return i < 0 ? '' : `<i class="flag ${cls}" style="background-position:${(((i % cols) / (cols - 1)) * 100).toFixed(3)}% ${((Math.floor(i / cols) / (rows - 1)) * 100).toFixed(3)}%"></i>`; };

  const WORLD = window.WORLD;
  const VIEW = { '': [0, 60, 10000, 4240], eu: [4480, 330, 1900, 1160], af: [4450, 1330, 2200, 2360], as: [5880, 640, 3320, 2360], na: [300, 260, 3420, 2320], sa: [2600, 2120, 1500, 2180], oc: [7820, 1960, 2180, 2000] };
  // Karte einmal anlegen, danach nur noch Klassen und Ausschnitt ändern
  function map(el, { pick = false } = {}) {
    const name = Object.fromEntries([...window.COUNTRIES, ...window.SPECIALS].map((c) => [c.id, c.name]));
    const land = Object.entries(WORLD.shapes).map(([id, d]) => `<path data-id="${id}" d="${d}"${pick ? `><title>${esc(name[id] || '')}</title></path>` : '/>'}`).join('');
    const spots = Object.entries(WORLD.points).map(([id, [x, y]]) => `<circle data-id="${id}" cx="${x}" cy="${y}" r="26"${pick ? `><title>${esc(name[id] || '')}</title></circle>` : '/>'}`).join('');
    el.innerHTML = `<svg class="map" viewBox="${VIEW[''].join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path class="rest" d="${WORLD.neutral}"/>${land}<g class="spots">${spots}</g><circle class="ring" r="0"/></svg>`;
    const root = el.firstElementChild, all = [...root.querySelectorAll('[data-id]')], ring = root.querySelector('.ring');
    const api = {
      root,
      paint(fn) { for (const n of all) n.setAttribute('class', fn(n.dataset.id) || ''); },
      zoom(box) {
        root.setAttribute('viewBox', box.map(Math.round).join(' '));
        const k = box[2] / 1000; // Punkte bleiben unabhängig vom Ausschnitt gleich groß
        root.style.setProperty('--dot', `${(8.5 * k).toFixed(1)}px`);
        for (const n of all) if (n.tagName === 'circle') n.setAttribute('r', (8.5 * k).toFixed(1));
      },
      region(r) { api.zoom(VIEW[r] || VIEW['']); },
      country(id, ratio = 1.5) {
        const b = WORLD.boxes[id], p = WORLD.points[id];
        const [x0, y0, x1, y1] = b || [p[0], p[1], p[0], p[1]];
        let w = Math.max((x1 - x0) * 1.7, (y1 - y0) * 1.7 * ratio, 1100), h = w / ratio;
        if (w > 10000) { w = 10000; h = w / ratio; }
        const x = Math.max(0, Math.min(10000 - w, (x0 + x1) / 2 - w / 2)), y = Math.max(-200, Math.min(4500 - h, (y0 + y1) / 2 - h / 2));
        api.zoom([x, h > 4500 ? (4366 - h) / 2 : y, w, h]);
        const small = Math.max(x1 - x0, y1 - y0) < w * 0.045;
        ring.setAttribute('cx', p ? p[0] : (x0 + x1) / 2); ring.setAttribute('cy', p ? p[1] : (y0 + y1) / 2); ring.setAttribute('r', small ? (w * 0.032).toFixed(1) : 0);
      },
    };
    return api;
  }

  window.Art = { country, option, flag, map, typical, scriptsOf: (c) => scripts(c) };
}
