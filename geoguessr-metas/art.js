// Bilder der App: Straßenfotos und ihre Ausschnitte, Nachweise, Flaggen und Karten.
{
  const { tokens, first, scripts, SCRIPTS, label, desc, text, low1 } = window.Clues;
  const FOTOS = window.FOTOS, KACHELN = window.KACHELN, WAHL = window.BEISPIELE || {}, ALLE = window.LAENDERBOGEN || [];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const typical = (v) => { const t = tokens(v); return (t.some((x) => !x.maybe) ? t.filter((x) => !x.maybe) : t).map((x) => x.v); };

  // ------------------------------------------------------------ Fotos
  const fotos = (id) => FOTOS[id] || [];
  const datei = (f) => `fotos/${f.id}.webp`;
  // Ein Feld aus einem Bogen mit gleich großen Bildern
  const feld = (src, sp, n, i, { cls = '', name = '', tag = 'i', more = '', inner = '' } = {}) => {
    const z = Math.ceil(n / sp), x = sp > 1 ? ((i % sp) / (sp - 1)) * 100 : 0, y = z > 1 ? (Math.floor(i / sp) / (z - 1)) * 100 : 0;
    return `<${tag} class="pic ${cls}" ${name ? `${tag === 'i' ? 'role="img" ' : ''}aria-label="${esc(name)}"` : 'aria-hidden="true"'} ${more} style="background-image:url(${src});background-size:${sp * 100}% auto;background-position:${x.toFixed(3)}% ${y.toFixed(3)}%">${inner}</${tag}>`;
  };
  const zellen = (id) => (KACHELN[id] || []).length + (fotos(id).length > 1 ? fotos(id).length : 0);
  // Nummern der Kacheln eines Landes zu einem Merkmal
  const nummern = (id, part) => (KACHELN[id] || []).map((k, i) => [k[0], i]).filter(([k]) => k === part).map((x) => x[1]);
  // Mehrere Länder teilen sich einen Bogen: Nummer des Bogens, erstes Feld des Landes, Zahl aller Felder
  const PLATZ = {};
  (window.BOEGEN || []).forEach((ids, nr) => { let n = 0; for (const id of ids) { PLATZ[id] = [nr + 1, n]; n += zellen(id); } for (const id of ids) PLATZ[id].push(n); });
  const kachel = (id, i, opt) => { const [nr, start, n] = PLATZ[id]; return feld(`fotos/k/${nr}.webp`, 4, n, start + i, opt); };
  const vorschau = (id, i, opt) => kachel(id, (KACHELN[id] || []).length + i, { cls: 'wide43', ...opt });
  const karte = (id, opt) => { const i = ALLE.indexOf(id); return i < 0 ? '' : feld('fotos/alle.webp', 10, ALLE.length, i, { cls: 'card32', ...opt }); };
  // Beispielbild zu einem Wert im Finder und im Spickzettel
  const option = (clue, v) => { const w = WAHL[clue], i = w ? w.werte.indexOf(v) : -1; return i < 0 ? '' : feld(`fotos/o/${clue}.webp`, 5, w.werte.length, i, { cls: w.hoch ? 'hoch' : '' }); };
  const tall = (clue) => Boolean(WAHL[clue]?.hoch);

  // ------------------------------------------------------------ Nachweise
  const LIZ = {
    bysa4: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.de'], bysa3: ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/deed.de'], bysa25: ['CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/deed.de'], bysa2: ['CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/deed.de'],
    by4: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.de'], by3: ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/deed.de'], by25: ['CC BY 2.5', 'https://creativecommons.org/licenses/by/2.5/deed.de'], by2: ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/deed.de'],
    cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.de'], pd: ['gemeinfrei', ''], lo2: ['Licence Ouverte 2.0', 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/'],
  };
  const lizenz = (k) => { const [n, u] = LIZ[k] || [k, '']; return u ? `<a href="${u}">${n}</a>` : n; };
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const zeit = (z) => { const [j, m] = String(z || '').split('-'); return j ? `${m ? MONAT[m - 1] + ' ' : ''}${j}` : ''; };
  const quelle = (f) => `<a href="${esc(f.url)}">${esc(f.von)}${f.qu && !f.von.startsWith(f.qu) ? ` über ${f.qu}` : ''}</a>, ${lizenz(f.liz)}`;
  const nachweis = (f) => [`Foto: ${quelle(f)}`, zeit(f.zeit)].filter(Boolean).join(', ');
  const streetview = (f) => (f.lat === undefined ? '' : `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${f.lat.toFixed(6)},${f.lng.toFixed(6)}`);

  // ------------------------------------------------------------ Beschriftung einer Stelle im Foto: Name und typischer Wert
  const TEIL = { bollard: 'bollard', pole: 'pole', polemark: 'pole', line: 'line', edge: 'line', dir: 'dir', chev: 'chev', warn: 'warn', stop: 'stop', plate: 'plate' };
  function stelle(c, m) {
    const [key, x, y, b, own] = m, out = { key, x, y, b, href: TEIL[key] ? `#teil-${TEIL[key]}` : '', d: own || '' };
    const farbe = (v, id) => low1(label(id, v)).replace(', durchgezogen', '').replace('weiß, gestrichelt', 'gestrichelt');
    if (key === 'x') return { ...out, t: own, d: '' };
    if (key === 'bollard') return { ...out, t: 'Leitpfosten', d: own || low1(label('bollard', typical(c.bollard)[0] || '')) };
    if (key === 'pole') { const p = typical(c.pole)[0]; return { ...out, t: own || (p && p !== 'none' ? label('pole', p) : 'Strommast'), d: '' }; }
    if (key === 'polemark') { const p = typical(c.polemark)[0]; return { ...out, t: own || (p ? label('pole', 'm-' + p) : 'Markierung am Mast'), d: '' }; }
    if (key === 'line') { const v = typical(c.line?.c); return { ...out, t: own ? 'Mittellinie' : `Mittellinie ${v.map((k) => farbe(k, 'center')).join(' oder ')}`.trim(), d: own || '' }; }
    if (key === 'edge') { const v = typical(c.line?.e); return { ...out, t: own ? 'Randlinie' : `Randlinie ${v.map((k) => farbe(k, 'edge')).join(' oder ')}`.trim(), d: own || '' }; }
    if (key === 'warn') return { ...out, t: 'Warnschild', d: own || low1(label('warn', typical(c.warn)[0] || '')) };
    if (key === 'chev') return { ...out, t: 'Kurvenpfeil', d: own || label('chev', (typical(c.chev)[0] || '').replace('#', '')) };
    if (key === 'dir') return { ...out, t: 'Wegweiser', d: own || typical(c.dir).map((k) => low1(label('dir', k))).join(' oder ') };
    if (key === 'stop') return { ...out, t: 'Stoppschild' };
    if (key === 'plate') return { ...out, t: 'Kennzeichen', d: own || text('plate', c) };
    if (key === 'script') return { ...out, t: 'Schrift', d: own || scripts(c).filter((t) => !t.maybe && t.v !== 'latin').map((t) => SCRIPTS[t.v][0]).join(' und ') };
    return { ...out, t: own || key };
  }

  // ------------------------------------------------------------ Flaggen und Karten
  const { cols, order } = window.FLAGS, rows = Math.ceil(order.length / cols);
  const flag = (id, cls = '') => { const i = order.indexOf(id); return i < 0 ? '' : `<i class="flag ${cls}" style="background-position:${(((i % cols) / (cols - 1)) * 100).toFixed(3)}% ${((Math.floor(i / cols) / (rows - 1)) * 100).toFixed(3)}%"></i>`; };

  const WORLD = window.WORLD;
  // Breite und Länge auf die Karte legen (Projektion „Natural Earth“, wie in tools/build-assets.mjs)
  const SIZE = 10000 / (2 * Math.PI * 0.8707);
  const rise = (p) => { const a = p * p, b = a * a; return p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b))); };
  const TOP = (84.2 * Math.PI) / 180, bend = (a, b) => 0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b));
  function spot(lat, lng) {
    const p = (lat * Math.PI) / 180, a = p * p, b = a * a;
    return [5000 + SIZE * ((lng * Math.PI) / 180) * bend(a, b), SIZE * (rise(TOP) - rise(p))];
  }
  // Zurück von der Karte zu Breite und Länge
  function place(x, y) {
    const goal = rise(TOP) - y / SIZE;
    let p = goal;
    for (let i = 0; i < 12; i++) p -= (rise(p) - goal) / ((rise(p + 1e-5) - rise(p - 1e-5)) / 2e-5);
    p = Math.max(-1.5, Math.min(1.5, p));
    const a = p * p, b = a * a, lng = ((x - 5000) / SIZE / bend(a, b)) * (180 / Math.PI);
    return [(p * 180) / Math.PI, Math.max(-180, Math.min(180, lng))];
  }
  const VIEW = { '': [0, 60, 10000, 4240], eu: [4480, 330, 1900, 1160], af: [4450, 1330, 2200, 2360], as: [5880, 640, 3320, 2360], na: [300, 260, 3420, 2320], sa: [2600, 2120, 1500, 2180], oc: [7820, 1960, 2180, 2000] };
  // Karte einmal anlegen, danach nur noch Klassen und Ausschnitt ändern
  function map(el, { pick = false } = {}) {
    const name = Object.fromEntries([...window.COUNTRIES, ...window.SPECIALS].map((c) => [c.id, c.name]));
    const land = Object.entries(WORLD.shapes).map(([id, d]) => `<path data-id="${id}" d="${d}"${pick ? `><title>${esc(name[id] || '')}</title></path>` : '/>'}`).join('');
    const spots = Object.entries(WORLD.points).map(([id, [x, y]]) => `<circle data-id="${id}" cx="${x}" cy="${y}" r="26"${pick ? `><title>${esc(name[id] || '')}</title></circle>` : '/>'}`).join('');
    el.innerHTML = `<svg class="map" viewBox="${VIEW[''].join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path class="rest" d="${WORLD.neutral}"/>${land}<g class="spots">${spots}</g><circle class="ring" r="0"/><g class="pins"></g></svg>`;
    const root = el.firstElementChild, all = [...root.querySelectorAll('[data-id]')], ring = root.querySelector('.ring'), pins = root.querySelector('.pins');
    let unit = 10;
    const api = {
      root,
      paint(fn) { for (const n of all) n.setAttribute('class', fn(n.dataset.id) || ''); },
      zoom(box) {
        root.setAttribute('viewBox', box.map(Math.round).join(' '));
        const k = unit = box[2] / 1000; // Punkte bleiben unabhängig vom Ausschnitt gleich groß
        root.style.setProperty('--dot', `${(8.5 * k).toFixed(1)}px`);
        for (const n of all) if (n.tagName === 'circle') n.setAttribute('r', (8.5 * k).toFixed(1));
      },
      region(r) { api.zoom(VIEW[r] || VIEW['']); },
      // Aufnahmeorte: [Breite, Länge, gerade gezeigt?]
      pins(list) { pins.innerHTML = [...list].sort((a, b) => a[2] - b[2]).map(([lat, lng, on]) => { const [x, y] = spot(lat, lng); return `<circle class="${on ? 'pin on' : 'pin'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${((on ? 24 : 15) * unit).toFixed(1)}"/>`; }).join(''); },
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

  window.Art = { LIZ, esc, typical, first, desc, fotos, datei, zellen, kachel, nummern, vorschau, karte, option, tall, nachweis, quelle, streetview, zeit, stelle, flag, map, spot, place, VIEW };
}
