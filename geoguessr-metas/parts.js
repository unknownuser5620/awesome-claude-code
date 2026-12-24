// Einzelteile am Straßenrand als SVG: Leitpfosten, Masten, Schilder, Kennzeichen.
// Alle Teile sind in Zentimetern gezeichnet; der Nullpunkt liegt am Boden, nach oben ist y negativ.
{
  const WHITE = '#f7f8f6', BLACK = '#17191c', RED = '#d3222a', DARKRED = '#9b1b23', ORANGE = '#ee6a1f',
    YELLOW = '#f4bd0c', SILVER = '#dfe5e9', GREY = '#aab2b8', GREEN = '#1c7a4a', BLUE = '#1257a8';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  // „a b?“ → erster (typischer) Wert ohne Fragezeichen
  const first = (v) => String(v ?? '').split(' ')[0].replace('?', '');
  let ids = 0;
  const uid = () => 'g' + ++ids;

  const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const rect = (x, y, w, h, fill, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const dot = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const line = (d, stroke, width, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more}/>`;

  // Farbe aufhellen (t > 0) oder abdunkeln (t < 0)
  const tone = (hex, t) => {
    const n = parseInt(hex.slice(1), 16);
    const to = t > 0 ? 255 : 0;
    const k = Math.abs(t);
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * k));
    return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  // ---------------------------------------------------------------- Leitpfosten
  // [Breite, Höhe, Kopfform, Grundfarbe, Teile vorn, Teile hinten (optional)]
  // Teile: b Band [oben, unten, Farbe, Schräge] · r Rechteck [x, oben, Breite, Höhe, Farbe] · d Punkt [x, y, r, Farbe]
  const BOLLARDS = {
    de: [13, 104, 'slant', WHITE, [['b', 94, 64, BLACK, 7], ['r', 0, 88, 5, 17, SILVER]], [['b', 94, 64, BLACK, 7], ['d', 0, 85, 2.9, SILVER], ['d', 0, 75, 2.9, SILVER]]],
    at: [13, 100, 'slant', WHITE, [['b', 120, 70, BLACK, 0], ['r', 0, 91, 4.5, 16, DARKRED]], [['b', 120, 70, BLACK, 0], ['r', 0, 91, 4.5, 16, GREY]]],
    ch: [15, 100, 'round', WHITE, [['b', 86, 60, BLACK, 5], ['r', 0, 81, 5.5, 15, SILVER]]],
    nl: [13, 94, 'flat', WHITE, [['r', 0, 84, 6.5, 17, RED]], [['r', 0, 84, 6.5, 17, SILVER]]],
    be: [12, 88, 'flat', WHITE, [['r', 0, 78, 6, 9, ORANGE]]],
    fr: [22, 100, 'round', WHITE, [['b', 82, 68, RED, 0]]],
    mc: [14, 96, 'round', WHITE, [['b', 86, 77, RED, 0], ['b', 69, 60, RED, 0]]],
    gb: [16, 100, 'flat', WHITE, [['b', 120, 56, BLACK, 0], ['r', 0, 92, 9.5, 28, RED], ['b', 14, 0, BLACK, 0]], [['b', 120, 56, BLACK, 0], ['r', 0, 92, 9.5, 28, SILVER], ['b', 14, 0, BLACK, 0]]],
    dk: [13, 100, 'slant', WHITE, [['b', 120, 88, '#e8502a', 0], ['r', 0, 82, 6.5, 15, YELLOW]]],
    no: [8, 104, 'flat', WHITE, [['b', 94, 66, BLACK, 0], ['r', 0, 88, 4, 15, SILVER]]],
    se: [12, 102, 'slant', WHITE, [['b', 92, 64, BLACK, 5], ['r', 0, 86, 5, 15, SILVER]]],
    is: [12, 102, 'flat', '#f5c518', [['b', 90, 72, WHITE, 7]]],
    fo: [6, 54, 'flat', '#f5c518', [['b', 60, 38, RED, 0]]],
    baltic: [12, 100, 'slant', WHITE, [['b', 90, 62, BLACK, 6], ['r', 0, 84, 5.2, 15, '#f3efcf']], [['b', 90, 62, BLACK, 6], ['d', 0, 81, 2.7, SILVER], ['d', 0, 72, 2.7, SILVER]]],
    lt: [12, 100, 'slant', WHITE, [['b', 90, 62, BLACK, 6], ['r', 0, 84, 5.4, 15, '#ee4b22']], [['b', 90, 62, BLACK, 6], ['r', 0, 84, 5.4, 15, SILVER]]],
    pl: [13, 104, 'slant', WHITE, [['b', 92, 66, RED, 9], ['r', 0, 83, 4.4, 10, SILVER]]],
    cz: [13, 104, 'slant', WHITE, [['b', 96, 56, BLACK, 5], ['r', 0, 91, 5.4, 12, '#ee4b22'], ['r', 0, 74, 5.4, 12, '#ee4b22']], [['b', 96, 56, BLACK, 5], ['r', 0, 91, 5.4, 12, SILVER], ['r', 0, 74, 5.4, 12, SILVER]]],
    hr: [13, 102, 'slant', WHITE, [['b', 92, 62, BLACK, 7], ['r', 0, 86, 5.4, 16, RED]], [['b', 92, 62, BLACK, 7], ['r', 0, 86, 5.4, 16, SILVER]]],
    tr: [13, 98, 'slant', WHITE, [['r', 0, 86, 6.5, 17, RED]], []],
    it: [13, 100, 'wedge', WHITE, [['b', 120, 70, BLACK, 0], ['r', 0, 86, 5, 13, RED]]],
    es: [13, 104, 'slant', WHITE, [['b', 94, 64, BLACK, 6], ['r', 0, 88, 5.6, 17, '#f7c500']]],
    pt: [13, 104, 'slant', WHITE, [['b', 94, 64, BLACK, 6], ['r', 0, 88, 5.6, 17, '#f07f1c']]],
    ad: [13, 98, 'round', WHITE, [['b', 98, 84, GREEN, 0], ['b', 68, 52, GREEN, 0], ['b', 36, 20, GREEN, 0]]],
    ru: [13, 100, 'slant', WHITE, [['b', 90, 60, BLACK, 8], ['r', 0, 83, 5.4, 15, DARKRED]], [['b', 90, 60, BLACK, 8], ['r', 0, 83, 5.4, 15, SILVER]]],
    bw: [26, 66, 'tri', WHITE, []],
    jp: [7, 92, 'flat', WHITE, [['ball', 0, 92, 8, '#f28a1c']]],
    kr: [13, 98, 'slant', WHITE, [['b', 90, 60, BLACK, 7], ['r', 0, 85, 7, 17, WHITE], ['d', 0, 76.5, 2.9, YELLOW]]],
    bd: [15, 96, 'flat', WHITE, [['b', 96, 80, RED, 0], ['b', 64, 48, RED, 0], ['b', 32, 16, RED, 0]]],
    th: [14, 90, 'round', WHITE, [['b', 24, 0, BLACK, 0], ['r', 0, 78, 6, 8, RED]]],
    kh: [18, 84, 'flat', '#efece4', [['b', 90, 66, '#cf5a52', 0]]],
    la: [14, 92, 'flat', WHITE, [['b', 92, 74, BLACK, 0], ['b', 56, 38, BLACK, 0], ['b', 20, 0, BLACK, 0]]],
    vn: [22, 80, 'point', '#efece4', [['b', 90, 60, '#cf2f2a', 0]]],
    my: [14, 96, 'flat', WHITE, [['b', 80, 64, BLACK, 0], ['b', 48, 32, BLACK, 0], ['b', 16, 0, BLACK, 0]]],
    qa: [9, 98, 'flat', WHITE, [['b', 98, 82, RED, 0]]],
    mx: [13, 98, 'round', WHITE, [['r', 0, 88, 8, 10, SILVER], ['b', 16, 0, BLACK, 0]]],
    co: [9, 96, 'flat', WHITE, [['r', 0, 88, 5, 10, RED]]],
    ec: [15, 94, 'round', WHITE, [['b', 82, 73, RED, 0], ['b', 62, 53, RED, 0]]],
    uy: [13, 92, 'flat', WHITE, [['r', 0, 82, 7, 9, YELLOW]]],
    au: [12, 98, 'roundflat', WHITE, [['r', 0, 90, 5.6, 21, RED]]],
    nz: [12, 98, 'round', WHITE, [['b', 86, 72, RED, 0]]],
    ghost: [13, 100, 'slant', 'none', []],
  };

  const HEADS = {
    flat: (a, h) => `M${-a} 0V${-h}H${a}V0z`,
    slant: (a, h) => `M${-a} 0V${-h + 7}L${a} ${-h}V0z`,
    wedge: (a, h) => `M${-a} 0V${-h + 15}L${a} ${-h}V0z`,
    round: (a, h) => `M${-a} 0V${-h + a}A${a} ${a} 0 0 1 ${a} ${-h + a}V0z`,
    roundflat: (a, h) => `M${-a} 0V${-h + 4}Q${-a} ${-h} ${-a + 4} ${-h}H${a - 4}Q${a} ${-h} ${a} ${-h + 4}V0z`,
    point: (a, h) => `M${-a} 0V${-h + 13}L0 ${-h}L${a} ${-h + 13}V0z`,
    tri: (a, h) => `M${-a} 0L${-a * 0.3} ${-h}H${a * 0.3}L${a} 0z`,
  };

  function bollard(code, back = false) {
    const spec = BOLLARDS[code] || BOLLARDS.ghost;
    const [w, h, head, fill, front, rear] = spec;
    const a = w / 2;
    const shape = HEADS[head](a, h);
    if (fill === 'none') return `<path d="${shape}" class="ghost"/>`;
    const id = uid();
    const part = ([kind, ...v]) => {
      if (kind === 'b') {
        const [top, bottom, color, slope] = v;
        return path(`M${-a} ${-top + slope}L${a} ${-top}V${-bottom}L${-a} ${-bottom + slope}z`, color);
      }
      if (kind === 'r') return rect(v[0] - v[2] / 2, -v[1], v[2], v[3], v[4], 0.8);
      if (kind === 'd') return dot(v[0], -v[1], v[2], v[3]);
      return '';
    };
    const parts = back && rear ? rear : front;
    const ball = parts.filter((p) => p[0] === 'ball').map((p) => dot(p[1], -p[2], p[3] + 1.6, WHITE) + dot(p[1], -p[2], p[3], p[4])).join('');
    return `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${fill}" stroke="rgba(20,28,34,.5)" stroke-width="1.1"/>`
      + `<g clip-path="url(#${id})">${parts.map(part).join('')}`
      + (code === 'bw' ? path(`M0 ${-h}H${a}V0H${a * 0.35}z`, 'rgba(20,30,40,.2)') : rect(a * 0.45, -h, a * 0.55, h, 'rgba(15,25,35,.2)') + rect(-a, -h, a * 0.22, h, 'rgba(255,255,255,.5)'))
      + `</g>${ball}`;
  }
  const hasBack = (code) => Boolean(BOLLARDS[code]?.[5]);

  // ---------------------------------------------------------------- Masten
  const WOOD = '#8a6748', CONCRETE = '#b9b8b0', STEEL = '#8f989e';
  function pole(code, { mark = '', base = '', h = 800, form = 'A', arms = true } = {}) {
    if (!code || code === 'ghost') return `<path class="ghost" d="M-13 0L-9 ${-h}H9L13 0z"/>` + `<path class="ghost" d="M-70 ${-h + 60}H70"/>`;
    if (code === 'none') return '';
    const taper = (a, b, color) => path(`M${-a} 0L${-b} ${-h}H${b}L${a} 0z`, color) + path(`M${a * 0.25} 0L${b * 0.2} ${-h}H${b}L${a} 0z`, 'rgba(15,20,25,.22)');
    const arm = (y, half, color) => rect(-half, -y, half * 2, 11, color, 2) + rect(-half, -y + 7, half * 2, 4, 'rgba(0,0,0,.25)')
      + [-half + 8, 0, half - 8].map((x) => rect(x - 4, -y - 15, 8, 16, '#59656c', 3)).join('');
    let out = '';
    if (code === 'wood') out = taper(16, 11, WOOD) + line(`M-5 ${-h * 0.9}V-60M4 ${-h * 0.72}V-190`, 'rgba(60,38,20,.45)', 2);
    else if (code === 'metal') out = taper(9, 5, STEEL);
    else if (code === 'round') out = taper(19, 11, CONCRETE);
    else if (code === 'square') out = path(`M-16 0L-11 ${-h}H11L16 0z`, CONCRETE) + path(`M5 0L3 ${-h}H11L16 0z`, 'rgba(20,25,30,.3)');
    else if (code === 'octagonal') out = path(`M-20 0L-12 ${-h}H12L20 0z`, CONCRETE) + path(`M-20 0L-12 ${-h}H-5L-9 0z`, 'rgba(255,255,255,.35)') + path(`M8 0L5 ${-h}H12L20 0z`, 'rgba(20,25,30,.35)') + line(`M-9 0L-5 ${-h}M8 0L5 ${-h}`, 'rgba(30,35,40,.5)', 1.6);
    else if (code === 'holed') {
      out = path(`M-24 0L-14 ${-h}H14L24 0z`, CONCRETE) + path(`M14 0L9 ${-h}H14L24 0z`, 'rgba(20,25,30,.25)');
      for (let y = 70; y < h - 60; y += 62) { const k = 1 - (y / h) * 0.4; out += rect(-9 * k, -y - 42, 18 * k, 40, 'rgba(38,44,50,.78)', 5 * k); }
    } else if (code === 'stepped') {
      out = path(`M-25 0L-13 ${-h}H13L25 0z`, CONCRETE);
      for (let y = 90; y < h - 50; y += 58) { const k = 1 - (y / h) * 0.46; out += rect(-15 * k, -y - 38, 30 * k, 36, '#8b8c87', 3) + rect(-15 * k, -y - 38, 30 * k, 7, 'rgba(20,25,30,.45)', 3); }
    } else if (code === 'double') {
      const c = form === 'C' ? CONCRETE : WOOD;
      out = form === 'A'
        ? path(`M-92 0L-9 ${-h}H7L-70 0z`, c) + path(`M70 0L-6 ${-h}H10L92 0z`, tone(c, -0.18)) + rect(-52, -h * 0.42, 104, 13, tone(c, -0.3))
        : path(`M-84 0L-80 ${-h}H-62L-60 0z`, c) + path(`M60 0L62 ${-h}H80L84 0z`, tone(c, -0.18)) + (form === 'C' ? rect(-70, -h * 0.5, 140, 14, tone(c, -0.25)) : '');
    } else if (code === 'lattice') {
      const a = 46, b = 14, n = 8;
      const X = (y) => a + (b - a) * (y / h);
      let d = `M${-a} 0L${-b} ${-h}M${a} 0L${b} ${-h}`;
      for (let i = 0; i < n; i++) { const y0 = (h / n) * i, y1 = (h / n) * (i + 1); d += `M${-X(y0)} ${-y0}L${X(y1)} ${-y1}M${X(y0)} ${-y0}L${-X(y1)} ${-y1}M${-X(y1)} ${-y1}H${X(y1)}`; }
      out = line(d, '#7b858b', 6);
    }
    const color = code === 'wood' || (code === 'double' && form !== 'C') ? tone(WOOD, -0.25) : '#7f868a';
    const half = code === 'double' && form !== 'A' ? 150 : 82;
    if (arms) out += code === 'metal' ? rect(-34, -h + 20, 68, 7, STEEL, 3) + [-28, 28].map((x) => rect(x - 4, -h + 24, 8, 18, '#59656c', 3)).join('') : arm(h - 26, half, color);
    // Kennzeichnungen am Mast
    const id = uid();
    const wrap = (y1, y2, inner) => `<clipPath id="${id}"><path d="M-17.5 ${-y1}L-15 ${-y2}H15L17.5 ${-y1}z"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
    if (mark === 'stripes') {
      let s = rect(-20, -230, 40, 180, '#f5c518');
      for (let y = 40; y < 260; y += 40) s += path(`M-20 ${-y}L20 ${-y - 26}V${-y - 46}L-20 ${-y - 20}z`, BLACK);
      out += wrap(50, 230, s);
    } else if (mark === 'yellow') {
      out += code === 'square' ? wrap(110, 190, rect(-20, -190, 40, 80, '#f5c518') + rect(-20, -175, 40, 14, BLACK) + rect(-20, -140, 40, 14, BLACK)) : rect(-21, -230, 9, 130, '#f5c518') + rect(12, -230, 9, 130, '#e3b30a');
    } else if (mark === 'transformer') {
      out += rect(14, -h + 90, 46, 78, '#9aa5ab', 12) + rect(42, -h + 90, 18, 78, 'rgba(20,25,30,.22)', 9) + rect(22, -h + 78, 7, 16, '#59656c', 2) + rect(42, -h + 78, 7, 16, '#59656c', 2);
    } else if (mark === 'cables') {
      out += rect(-34, -h + 150, 30, 40, '#6f767a', 4) + line(`M-60 ${-h + 120}C-20 ${-h + 190} 30 ${-h + 100} 70 ${-h + 170}M-70 ${-h + 160}C-20 ${-h + 230} 20 ${-h + 130} 66 ${-h + 205}M-26 ${-h + 190}c-14 40 30 46 24 6`, '#22262a', 4);
    } else if (mark === 'pointed') out += path(`M-11 ${-h}L0 ${-h - 46}L11 ${-h}z`, tone(CONCRETE, 0.1));
    // gestrichener Fuß
    const paint = { white: ['#f4f5f2', 130], blue: ['#2c6fc4', 150], dark: ['#23282c', 120], red: ['#c33a30', 130], yellow: ['#f2bd13', 140], concrete: ['#c9c8c0', 110], whiteblue: ['#2f73c9', 150] }[base];
    if (paint) {
      const [c, top] = paint;
      const one = (x, w) => path(`M${x - w} 0L${x - w * 0.93} ${-top}H${x + w * 0.93}L${x + w} 0z`, c) + (base === 'whiteblue' ? rect(x - w, -top * 0.62, w * 2, top * 0.28, '#fff') : '') + path(`M${x + w * 0.3} 0V${-top}H${x + w * 0.93}L${x + w} 0z`, 'rgba(15,20,25,.2)');
      out += code === 'double' && form !== 'A' ? one(-72, 17) + one(72, 17) : one(0, code === 'holed' ? 25 : code === 'wood' ? 18 : 20);
    }
    return out;
  }

  // ---------------------------------------------------------------- Schilder
  const bend = (c) => `<path d="M-7 26V8C-7 -6 -3 -10 6 -15" fill="none" stroke="${c}" stroke-width="9"/><path d="M1 -26L23 -23L10 -5z" fill="${c}"/>`;
  function warn(code) {
    if (!code || code === 'ghost') return '<path class="ghost" d="M0 -46L50 40H-50z"/>';
    if (code === 'dy') return `<rect x="-36" y="-36" width="72" height="72" rx="6" transform="rotate(45)" fill="${YELLOW}" stroke="#fff3c4" stroke-width="2"/><rect x="-32" y="-32" width="64" height="64" rx="4" transform="rotate(45)" fill="none" stroke="${BLACK}" stroke-width="2.4"/><g transform="translate(-3 1) scale(1.02)">${bend(BLACK)}</g>`;
    const tri = (r) => `M0 ${-46 * r}Q3 ${-46 * r} 5 ${-42 * r}L${50 * r} ${33 * r}Q${52 * r} ${38 * r} ${46 * r} ${39 * r}H${-46 * r}Q${-52 * r} ${38 * r} ${-50 * r} ${33 * r}L-5 ${-42 * r}Q-3 ${-46 * r} 0 ${-46 * r}z`;
    const [edge, inner] = { tw: [RED, WHITE], ty: [RED, '#fbd116'], cn: [BLACK, '#fbd116'] }[code] || [RED, WHITE];
    return path(tri(1), edge, `stroke="${code === 'ty' ? '#fbd116' : '#fff'}" stroke-width="2.4"`) + path('M0 -25L31 28H-31z', inner, `stroke="${inner}" stroke-width="5" stroke-linejoin="round"`) + `<g transform="translate(-2 13) scale(.62)">${bend(BLACK)}</g>`;
  }

  const PAINT = { w: '#f9faf8', r: '#d21f2b', k: '#15171a', y: '#f8c40d', b: '#1259ac' };
  function chevron(code) {
    if (!code || code === 'ghost') return '<rect class="ghost" x="-30" y="-38" width="60" height="76" rx="4"/><path class="ghost" d="M-12 -24L12 0L-12 24"/>';
    const [bg, ar] = [PAINT[code[0]], PAINT[code[1]]];
    const edge = code[0] === 'w' ? 'rgba(25,30,35,.55)' : 'rgba(255,255,255,.9)';
    const arrow = (x) => path(`M${x - 16} -27H${x + 2}L${x + 20} 0L${x + 2} 27H${x - 16}L${x + 2} 0z`, ar);
    return code.endsWith('#')
      ? rect(-84, -33, 168, 66, bg, 4, `stroke="${edge}" stroke-width="2"`) + [-55, -2, 51].map(arrow).join('')
      : rect(-31, -39, 62, 78, bg, 5, `stroke="${edge}" stroke-width="2"`) + arrow(-2);
  }

  function stop(text) {
    const t = String(text ?? '');
    if (!t) return '<path class="ghost" d="M-19 -46H19L46 -19V19L19 46H-19L-46 19V-19z"/>';
    if (t === '止まれ') return path('M-46 -38H46Q52 -38 49 -32L4 41Q0 46 -4 41L-49 -32Q-52 -38 -46 -38z', RED, 'stroke="#fff" stroke-width="3.4"') + `<text x="0" y="-11" text-anchor="middle" font-size="21" font-weight="700" fill="#fff">止まれ</text>`;
    const oct = path('M-19.5 -47H19.5L47 -19.5V19.5L19.5 47H-19.5L-47 19.5V-19.5z', '#fff', 'stroke="rgba(25,30,35,.35)" stroke-width="1"') + path('M-18 -43H18L43 -18V18L18 43H-18L-43 18V-18z', '#c8202b');
    if (t === '-') return oct;
    if (t === 'hand') return oct + '<path d="M-13 27C-20 16 -25 9 -26 4c-1 -5 4 -6 7 -2l6 7V-19c0 -6 7 -6 7 0V-3h2V-26c0 -6 7.400 -6 7.400 0V-3h2V-22c0 -6 7 -6 7 0V0h2V-13c0 -6 6.600 -6 6.600 0V12c0 8 -4 12 -7 17z" fill="#fff"/>';
    const lines = t.split('|');
    const size = (s) => { const n = [...s].length; const wide = /[\u0600-\u06ff\u0d80-\u19ff\uac00-\ud7af\u3040-\u9fff]/.test(s); return n <= 1 ? 40 : wide ? Math.min(26, 74 / (n * 0.62)) : Math.min(31, 78 / (n * 0.56)); };
    if (lines.length === 1) {
      const s = /^[A-ZÊ]{3,}$/.test(t) ? 33 : size(t);
      const fix = /^[A-ZÊА-Я]{3,}$/.test(t) ? `textLength="${Math.min(78, t.length * 18.5)}" lengthAdjust="spacingAndGlyphs"` : '';
      return oct + `<text x="0" y="${(s * 0.35).toFixed(1)}" text-anchor="middle" font-size="${s.toFixed(1)}" font-weight="700" fill="#fff" ${fix}>${esc(t)}</text>`;
    }
    return oct + lines.slice(0, 2).map((s, i) => { const z = Math.min(24, size(s)); return `<text x="0" y="${i ? 24 : -3}" text-anchor="middle" font-size="${z.toFixed(1)}" font-weight="700" fill="#fff">${esc(s)}</text>`; }).join('');
  }

  // Wegweiser: Farbe, Ziele „lokal|lateinisch; …“, Straßennummer
  const BOARDS = {
    green: ['#0f6b43', '#fff', '#fff'], blue: ['#0b56a8', '#fff', '#fff'], yellow: ['#f7c600', '#16181b', '#16181b'],
    white: ['#fbfbf9', '#16181b', '#16181b'], whitered: ['#fbfbf9', '#c4212c', '#c4212c'], none: ['#6d757c', '#fff', '#dfe4e8'],
  };
  function board(color, sign, road, id = '', hide = false) {
    const [bg, fg, edge] = BOARDS[color] || BOARDS.none;
    const rows = String(sign || '').split(';').map((s) => s.trim()).filter(Boolean).slice(0, 2).map((s) => s.split('|').slice(0, 3));
    if (!rows.length) return '<rect class="ghost" x="-125" y="-62" width="250" height="124" rx="8"/>';
    const rowH = rows.map((r) => [0, 42, 62, 86][r.length]);
    const H = rowH.reduce((a, b) => a + b, 0) + 26;
    const W = 250;
    let y = -H / 2 + 13;
    let out = rect(-W / 2, -H / 2, W, H, bg, 9) + rect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8, 'none', 6, `stroke="${edge}" stroke-width="3"`);
    const wide = (ch) => (/[\u0900-\u0dff\u3040-\u9fff\uac00-\ud7af]/.test(ch) ? 0.92 : /[iljI.,'’|:! ]/.test(ch) ? 0.29 : /[frt-]/.test(ch) ? 0.41 : /[mwMW]/.test(ch) ? 0.86 : /\p{Lu}/u.test(ch) ? 0.67 : 0.57);
    const fit = (s, size, max) => { const est = [...s].reduce((sum, ch) => sum + wide(ch), 0) * size; return est > max ? `textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ''; };
    // Übung: Ortsnamen in lateinischer Schrift als Balken, fremde Schriften bleiben lesbar
    const say = (s, x, y, size, more = '') => (hide && /^[\u0000-\u024f\u1e00-\u1eff\s'’.-]+$/.test(s) ? rect(x, y - size * 0.62, Math.min(150, [...s].length * size * 0.52), size * 0.55, fg, 5, 'opacity=".55"') : `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="${fg}" ${more} ${fit(s, size, W - 78)}>${esc(s)}</text>`);
    rows.forEach((r, i) => {
      const mid = y + rowH[i] / 2;
      out += i === 0
        ? path(`M${W / 2 - 34} ${mid - 17}l15 16h-9v18h-12v-18h-9z`, fg)
        : path(`M${W / 2 - 50} ${mid}l16 -15v9h16v12h-16v9z`, fg);
      if (r.length === 3) {
        out += r.map((s, k) => say(s, -W / 2 + 16, mid - 21 + k * 28, 24)).join('');
      } else if (r.length > 1) {
        const greek = id === 'gr' || id === 'cy';
        const irish = id === 'ie';
        const a = say(r[0], -W / 2 + 16, mid - 5, irish ? 21 : 25, irish ? 'font-style="italic"' : '');
        out += (greek && color === 'blue' ? a.replace(`fill="${fg}"`, 'fill="#f7d117"') : a) + say(r[1], -W / 2 + 16, mid + 23, 24);
      } else out += say(r[0], -W / 2 + 16, mid + 10, 29);
      y += rowH[i];
    });
    if (road) {
      const w = Math.max(44, [...road].length * 15 + 16);
      out = `<g transform="translate(${-W / 2 + w / 2 + 6} ${-H / 2 - 17})">${roadShield(road, w, color)}</g>` + out;
    }
    return out;
  }
  const roadShield = (road, w, color) => {
    const [bg, fg] = { yellow: ['#f7c600', '#16181b'], white: ['#fbfbf9', '#16181b'], whitered: ['#fbfbf9', '#c4212c'], blue: ['#0b56a8', '#fff'], green: ['#0f6b43', '#fff'] }[color] || ['#fbfbf9', '#16181b'];
    return rect(-w / 2, -16, w, 32, bg, 6) + rect(-w / 2 + 2.5, -13.5, w - 5, 27, 'none', 4, `stroke="${fg}" stroke-width="2"`) + `<text x="0" y="8.500" text-anchor="middle" font-size="22" font-weight="700" fill="${fg}">${esc(road)}</text>`;
  };

  // ---------------------------------------------------------------- Kennzeichen
  const PLATE_BG = { white: '#fbfbf8', yellow: '#f8c511', black: '#17181b', blue: '#1f55a5', red: '#c3222b', grey: '#cfd3d6' };
  const SIZES = { long: [208, 46], mid: [186, 66], short: [156, 80] };
  const crest = (x, y, s = 1, a = '#c5232d', b = '#e9b51d') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 -8H7V1C7 6 3 9 0 10C-3 9 -7 6 -7 1z" fill="${a}" stroke="rgba(20,20,20,.5)" stroke-width="1"/><path d="M-3 -4H3V3L0 6L-3 3z" fill="${b}"/></g>`;

  // side: 'f' vorn, 'r' hinten. Liefert ein vollständiges <svg>.
  function plate(c, side = 'r', { width = null, blank = false } = {}) {
    const P = c.plate;
    const [W, H] = SIZES[first(P.shape)] || SIZES.long;
    const color = first(P[side]) || 'white';
    if (color === 'none') return `<svg class="plate" viewBox="0 0 ${W} ${H}" ${width ? `width="${width}"` : ''} role="img" aria-label="vorn kein Kennzeichen"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="7" class="ghost"/><text x="${W / 2}" y="${H / 2 + 6}" text-anchor="middle" font-size="16" class="ghost-t">vorn keins</text></svg>`;
    const bg = PLATE_BG[color] || PLATE_BG.white;
    const strips = String(P.strip || 'none').split(' ').filter((s) => !s.endsWith('?'));
    const strip = strips[0] || 'none';
    const marks = String(P.mark || '').split(' ');
    const has = (m) => marks.includes(m);
    const fg = color === 'black' && !P.fg ? '#fff' : P.fg && !(color === 'yellow' && P.fg === '#fff') ? P.fg : '#16181b';
    const id = uid();
    let L = 8, R = W - 8, top = 0, bottom = H, extra = '';
    // Hintergrundbilder
    if (has('motif')) extra += path(`M0 ${H}V${H * 0.66}Q${W * 0.2} ${H * 0.4} ${W * 0.42} ${H * 0.64}T${W} ${H * 0.52}V${H}z`, '#d5e4f2') + path(`M0 0H${W}V${H * 0.22}Q${W / 2} ${H * 0.34} 0 ${H * 0.22}z`, '#e8eff7');
    if (has('scenery')) extra += path(`M0 ${H}V${H * 0.5}L${W * 0.22} ${H * 0.22}L${W * 0.4} ${H * 0.5}L${W * 0.62} ${H * 0.18}L${W} ${H * 0.6}V${H}z`, '#cfe3c6');
    if (has('halfyellow')) extra += rect(0, 0, W, H * 0.5, '#f8d047');
    if (has('greenmap')) extra += path(`M${W * 0.36} ${H * 0.3}Q${W * 0.5} ${H * 0.12} ${W * 0.66} ${H * 0.3}Q${W * 0.7} ${H * 0.62} ${W * 0.55} ${H * 0.7}Q${W * 0.48} ${H * 0.86} ${W * 0.4} ${H * 0.7}Q${W * 0.32} ${H * 0.52} ${W * 0.36} ${H * 0.3}z`, '#bfe0c2');
    if (has('houses')) extra += ['#e9a0a0', '#f0cf7a', '#9cc7e0', '#a9d3a4', '#e6b0d0'].map((f, i) => path(`M${10 + i * 28} ${H}V${H * 0.62}l12 -12l12 12V${H}z`, f)).join('');
    if (has('redlines')) { extra += rect(0, 5, W, 2.4, '#c5232d') + rect(0, H - 7.4, W, 2.4, '#c5232d'); }
    // Streifen
    const stars = (x) => Array.from({ length: 12 }, (_, i) => dot((x + Math.cos(i * 0.5236) * 6).toFixed(1), (14 + Math.sin(i * 0.5236) * 6).toFixed(1), 1, '#ffd83d')).join('');
    const side1 = { eu: ['#1b46a3', 1], blue: ['#1b46a3', 0], blue2: ['#1b46a3', 1], red: ['#c4222c', 0], maroon: ['#7d1735', 0] }[strip];
    if (side1) {
      const w = strip === 'maroon' ? 46 : 24;
      extra += rect(0, 0, w, H, side1[0]) + (side1[1] ? stars(12) : '') + `<text x="${w / 2}" y="${H - 8}" text-anchor="middle" font-size="${(P.code || '').length > 2 ? 9.500 : 13}" font-weight="700" fill="#fff">${esc(P.code || '')}</text>`;
      L = w + 6;
    }
    if (strip === 'blue2') { extra += rect(W - 24, 0, 24, H, '#1b46a3') + `<text x="${W - 12}" y="${H - 9}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${esc(P.right || '')}</text>`; R = W - 30; }
    if (strips.includes('yellowR')) { extra += rect(W - 22, 0, 22, H, '#f6c71b') + `<text x="${W - 11}" y="${H / 2 + 5}" text-anchor="middle" font-size="11" font-weight="700" fill="#16181b">${esc(P.right || '')}</text>`; R = W - 27; }
    if (strip === 'top') { extra += rect(0, 0, W, 16, '#1b46a3') + `<text x="${W / 2}" y="12.500" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${esc(P.code || '')}</text>`; top = 16; }
    // Region rechts (Russland, Kasachstan)
    if (P.right && (has('ruflag') || has('kzflag'))) {
      const x = W - 40;
      extra += line(`M${x} 0V${H}`, '#16181b', 1.6) + `<text x="${x + 20}" y="${has('ruflag') ? 26 : 31}" text-anchor="middle" font-size="${has('ruflag') ? 22 : 24}" font-weight="700" fill="#16181b">${esc(P.right)}</text>`;
      if (has('ruflag')) extra += `<text x="${x + 11}" y="40" text-anchor="middle" font-size="9" font-weight="700" fill="#16181b">RUS</text>` + rect(x + 21, 33, 13, 3, '#fff', 0, 'stroke="#aaa" stroke-width=".4"') + rect(x + 21, 36, 13, 3, '#2451a8') + rect(x + 21, 39, 13, 3, '#c4222c');
      R = x - 4;
    }
    if (has('kzflag')) { extra += rect(7, 9, 20, 13, '#2fb0c9', 1) + dot(17, 15.5, 3, '#f5d24a') + `<text x="17" y="37" text-anchor="middle" font-size="10" font-weight="700" fill="#16181b">KZ</text>`; L = 33; }
    if (has('ind')) { extra += dot(17, 14, 6, '#c9d5dd') + `<text x="17" y="38" text-anchor="middle" font-size="10" font-weight="700" fill="#2a63b8">IND</text>`; L = 32; }
    if (has('redsymbol')) { extra += rect(10, 9, 6, 28, '#c4222c', 1) + dot(13, 6, 3.4, '#c4222c'); L = 24; }
    if (has('crestL')) { extra += crest(18, H / 2, 1.25, c.id === 'sm' ? '#5aa3d6' : '#c5232d'); L = 34; }
    if (has('diamond')) { extra += `<g transform="translate(20 ${H / 2})"><path d="M-11 -14H11V4C11 11 5 15 0 17C-5 15 -11 11 -11 4z" fill="#fff" stroke="#c4222c" stroke-width="1.6"/>${[-6, 0, 6].map((x) => [-9, -2, 5].map((y) => path(`M${x} ${y - 3.5}l3 3.500l-3 3.500l-3 -3.500z`, '#c4222c')).join('')).join('')}</g>`; L = 38; }
    if (has('crest2') && side === 'r') { extra += `<g transform="translate(16 ${H / 2})"><path d="M-9 -10H9V2C9 8 4 11 0 13C-4 11 -9 8 -9 2z" fill="#d4212c"/><path d="M-2 -7H2V-2H6V2H2V7H-2V2H-6V-2H-2z" fill="#fff"/></g><g transform="translate(${W - 16} ${H / 2})"><path d="M-9 -10H9V2C9 8 4 11 0 13C-4 11 -9 8 -9 2z" fill="#fff" stroke="#16181b"/><path d="M-9 2C-9 8 -4 11 0 13C4 11 9 8 9 2z" fill="#2c8a4a"/></g>`; L = 30; R = W - 30; }
    if (has('ps')) { extra += `<text x="17" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="${fg}">ف</text><text x="17" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="${fg}">P</text>` + line(`M31 6V${H - 6}`, fg, 1.4); L = 36; }
    if (has('crflag')) extra += rect(W / 2 - 13, 5, 26, 3, '#2348a0') + rect(W / 2 - 13, 9, 26, 5, '#d4212c') + rect(W / 2 - 13, 15, 26, 3, '#2348a0');
    // kleine Texte oben und unten
    const small = (s, y, col) => `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="12.500" font-weight="600" fill="${col}" ${[...s].length > 19 ? `textLength="${W - 30}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(s)}</text>`;
    const subCol = c.id === 'kh' ? '#c4222c' : fg;
    if (P.top) { extra += small(P.top, top + 16, has('motif') ? '#b3202c' : fg); top += 17; }
    if (P.sub) { extra += small(P.sub, bottom - 6, subCol); bottom -= 15; }
    if (has('crflag')) top += 14;
    if (has('arab')) { extra += `<text x="${W / 2}" y="${top + 17}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${fg}">${esc(P.text.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/[A-Z]/g, '').trim())}</text>`; top += 14; }
    if (P.sub2) { extra += `<text x="16" y="${H / 2 + 24}" text-anchor="middle" font-size="20" font-weight="600" fill="${fg}">${esc(P.sub2)}</text>`; L = 30; }
    // Haupttext, Markierungen sitzen in der ersten Lücke
    const text = blank ? '' : P.text;
    const mid = (top + bottom) / 2;
    const size = Math.min(40, (bottom - top) * 0.88);
    const badge = has('dots') || has('crest') || has('checker') || has('redbox') || has('hat') || has('sticker') || (has('redlines') && has('crest'));
    const gapAt = text.search(/[ -]/);
    const est = (s) => [...s].reduce((n, ch) => n + (/[\u3040-\u9fff\uac00-\ud7af\u0980-\u09ff\u0900-\u097f]/.test(ch) ? 0.9 : /[MWШ]/.test(ch) ? 0.66 : /[ .,·-]/.test(ch) ? 0.24 : 0.46), 0);
    const put = (s, x, w) => `<text x="${x.toFixed(1)}" y="${(mid + size * 0.35).toFixed(1)}" text-anchor="middle" font-size="${size.toFixed(1)}" font-weight="600" fill="${fg}" class="plate-t" ${s ? `textLength="${Math.min(est(s) * size, w).toFixed(0)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(s).replace(/[\u0600-\u06ff]+/g, '\u2067$&\u2069')}</text>`;
    let main;
    if (badge && gapAt > 0) {
      const a = text.slice(0, gapAt), b = text.slice(gapAt + 1);
      const total = est(a) + est(b);
      const room = R - L - 24;
      const wa = Math.min(est(a) * size, (room * est(a)) / total), wb = Math.min(est(b) * size, (room * est(b)) / total);
      const start = L + (R - L - wa - wb - 24) / 2;
      const gx = start + wa + 12;
      main = put(a, start + wa / 2, wa + 0.5) + put(b, gx + 12 + wb / 2, wb + 0.5);
      if (has('dots')) main += dot(gx, mid - 9, 5.4, c.id === 'de' ? '#7fb7d9' : '#e8c24a') + dot(gx, mid + 8, 5.4, c.id === 'de' ? '#d9d2b8' : '#6cab72');
      else if (has('checker')) main += `<g transform="translate(${gx} ${mid})"><path d="M-8 -11H8V4C8 9 3 11 0 13C-3 11 -8 9 -8 4z" fill="#fff" stroke="#c4222c"/>${[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3].filter((q) => (q + r) % 2 === 0).map((q) => rect(-8 + q * 4, -11 + r * 4, 4, 4, '#d4212c')).join('')).join('')}</g>`;
      else if (has('redbox')) main += rect(gx - 8, mid - 9, 16, 18, '#c4222c', 2) + dot(gx, mid, 4, '#f7c531');
      else if (has('hat')) main += path(`M${gx - 11} ${mid + 7}Q${gx} ${mid - 2} ${gx} ${mid - 13}Q${gx} ${mid - 2} ${gx + 11} ${mid + 7}z`, fg);
      else if (has('sticker')) main += dot(gx, mid, 8, '#4d9a57') + dot(gx, mid, 4, '#fff');
      else main += crest(gx, mid, 1.05, c.id === 'si' ? '#2a6fb5' : '#c5232d');
    } else main = put(text, (L + R) / 2, R - L);
    const border = has('redborder') ? ['#c4222c', 3] : has('greenborder') ? ['#23864b', 4] : ['rgba(20,24,28,.55)', 1.6];
    return `<svg class="plate" viewBox="0 0 ${W} ${H}" ${width ? `width="${width}"` : ''} role="img" aria-label="Kennzeichen ${side === 'f' ? 'vorn' : 'hinten'}"><clipPath id="${id}"><rect width="${W}" height="${H}" rx="6"/></clipPath><g clip-path="url(#${id})">${rect(0, 0, W, H, bg)}${extra}${main}</g><rect x="${border[1] / 2}" y="${border[1] / 2}" width="${W - border[1]}" height="${H - border[1]}" rx="5.500" fill="none" stroke="${border[0]}" stroke-width="${border[1]}"/></svg>`;
  }

  // Freistehendes Teil als kleines Bild (Kacheln, Auswahlfelder)
  const tile = (inner, box, label, cls = '') => `<svg class="part ${cls}" viewBox="${box}" role="img" aria-label="${esc(label)}">${inner}</svg>`;

  window.Parts = {
    esc, first, uid, tone, path, rect, dot, line, tile,
    bollard, hasBack, pole, warn, chevron, stop, board, roadShield, plate,
    BOLLARDS, PAINT, BOARDS,
    colors: { WHITE, BLACK, RED, ORANGE, YELLOW, SILVER, GREY, GREEN, BLUE },
  };
}
