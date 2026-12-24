// Straßenszene: setzt aus den Angaben eines Landes ein typisches Street-View-Bild zusammen.
// Längen in Metern, Einzelteile (parts.js) in Zentimetern.
{
  const { esc, first, uid, tone, path, rect, dot, line, bollard, pole, warn, chevron, stop, board, plate } = window.Parts;
  const f1 = (n) => Math.round(n * 10) / 10;
  const random = (seed) => { let s = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  // ---------------------------------------------------------------- Pflanzen (Höhe etwa 100 Einheiten, werden skaliert)
  const PLANT = {
    round: (c) => path('M-4 0V-40H4V0z', '#6b5138') + dot(2, -62, 31, tone(c, -0.2)) + dot(21, -47, 20, tone(c, -0.2)) + dot(-18, -48, 20, tone(c, -0.08)) + dot(-5, -66, 25, c) + dot(-20, -53, 15, c) + dot(13, -54, 13, c),
    birch: (c) => path('M-3 0V-70H3V0z', '#e9e7df') + path('M-3 -20H1M-1 -38H3M-3 -52H0', 'none', 'stroke="#333" stroke-width="2"') + `<ellipse cx="0" cy="-68" rx="19" ry="32" fill="${c}"/><path d="M3 -100A19 32 0 0 1 3 -36z" fill="rgba(10,35,20,.18)"/>`,
    spruce: (c) => path('M-3 0V-14H3V0z', '#5b4633') + path('M0 -100L17 -62H9L23 -36H12L28 -10H-28L-12 -36H-23L-9 -62H-17z', c) + path('M0 -100L17 -62H9L23 -36H12L28 -10H4z', 'rgba(5,20,20,.24)'),
    pine: (c) => path('M-3 0L-2 -66H2L3 0z', '#9a6545') + `<ellipse cx="0" cy="-78" rx="24" ry="17" fill="${c}"/><ellipse cx="-13" cy="-62" rx="14" ry="9" fill="${c}"/><ellipse cx="14" cy="-60" rx="13" ry="8" fill="${tone(c, -0.2)}"/>`,
    stonepine: (c) => path('M-3 0C-2 -30 2 -40 0 -66H4C5 -40 2 -20 4 0z', '#86603f') + `<ellipse cx="1" cy="-74" rx="38" ry="15" fill="${c}"/><path d="M4 -89A38 15 0 0 1 39 -72A38 15 0 0 1 5 -59z" fill="rgba(10,30,20,.2)"/>`,
    cypress: (c) => path('M-3 0V-8H3V0z', '#5b4633') + path('M0 -100C11 -74 12 -30 7 -6H-7C-12 -30 -11 -74 0 -100z', c) + path('M0 -100C11 -74 12 -30 7 -6H1z', 'rgba(5,20,15,.25)'),
    poplar: (c) => path('M-2.500 0V-20H2.500V0z', '#6b5138') + path('M0 -100C13 -80 13 -34 5 -10H-5C-13 -34 -13 -80 0 -100z', c) + path('M0 -100C13 -80 13 -34 5 -10H1z', 'rgba(10,35,20,.2)'),
    olive: (c) => path('M-5 0C-3 -18 -10 -22 -8 -34H7C3 -22 6 -14 5 0z', '#7b6a55') + dot(-14, -44, 17, c) + dot(10, -48, 20, c) + dot(24, -36, 12, tone(c, -0.12)),
    palm: (c) => path('M-3 0C-1 -30 3 -50 8 -76L12 -75C8 -48 5 -30 4 0z', '#93795a') + ['M10 -76C-6 -96 -26 -90 -34 -70C-20 -82 -6 -80 10 -76z', 'M10 -76C0 -100 -14 -104 -24 -100C-10 -96 0 -90 10 -76z', 'M10 -76C24 -98 44 -92 52 -72C38 -84 24 -82 10 -76z', 'M10 -76C16 -100 32 -104 42 -98C28 -96 18 -90 10 -76z', 'M10 -76C-4 -78 -18 -66 -20 -50C-10 -64 0 -70 10 -76z', 'M10 -76C24 -78 38 -66 40 -50C30 -64 20 -70 10 -76z'].map((d, i) => path(d, i % 2 ? tone(c, -0.16) : c)).join(''),
    sugarpalm: (c) => path('M-3 0L-2 -80H2L3 0z', '#6f5b48') + Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283; return `<path d="M0 -84L${f1(Math.cos(a) * 21)} ${f1(-84 + Math.sin(a) * 17)}" stroke="${i % 2 ? c : tone(c, -0.2)}" stroke-width="7" stroke-linecap="round"/>`; }).join(''),
    banana: (c) => path('M-4 0L-2 -40H3L4 0z', '#8aa04f') + ['M0 -36C-20 -60 -38 -56 -44 -30C-30 -44 -14 -44 0 -36z', 'M0 -38C-14 -80 -30 -84 -36 -76C-22 -72 -10 -58 0 -38z', 'M0 -38C6 -84 22 -92 32 -82C20 -78 10 -62 0 -38z', 'M0 -36C18 -62 38 -56 44 -32C30 -46 14 -44 0 -36z'].map((d, i) => path(d, i % 2 ? tone(c, 0.1) : c)).join(''),
    acacia: (c) => path('M-3 0C-2 -22 -4 -34 -16 -56H-12C-2 -40 2 -40 14 -58H18C6 -36 4 -22 4 0z', '#6e5237') + `<path d="M-48 -56C-38 -78 -14 -82 4 -80C28 -80 46 -72 50 -56C30 -62 -30 -62 -48 -56z" fill="${c}"/><path d="M6 -80C28 -80 46 -72 50 -56C36 -60 22 -61 6 -61z" fill="rgba(20,30,10,.2)"/>`,
    baobab: (c) => path('M-15 0C-13 -26 -18 -40 -14 -54L-34 -74L-30 -77L-8 -60L-12 -88L-7 -89L0 -62L12 -90L16 -88L9 -58L34 -78L37 -74L15 -52C18 -38 13 -26 16 0z', '#8f7a66') + path('M4 0C3 -26 6 -44 9 -58L34 -78L37 -74L15 -52C18 -38 13 -26 16 0z', 'rgba(30,20,15,.22)') + [[-33, -77], [-11, -92], [15, -92], [36, -79]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="7" fill="${c}"/>`).join(''),
    cactus: (c) => path('M-5 0V-88C-5 -96 5 -96 5 -88V0z', c) + path('M-20 -30V-62C-20 -69 -12 -69 -12 -62V-38H-3V-28H-14C-18 -28 -20 -30 -20 -30zM20 -40V-74C20 -81 12 -81 12 -74V-48H3V-38H14C18 -38 20 -40 20 -40z', tone(c, -0.1)) + path('M1 0V-94C5 -94 5 -90 5 -88V0z', 'rgba(10,30,15,.24)'),
    agave: (c) => [-60, -36, -14, 14, 36, 60].map((a, i) => `<path d="M-4 0L0 -46L4 0z" transform="rotate(${a})" fill="${i % 2 ? c : tone(c, -0.18)}"/>`).join(''),
    eucalyptus: (c) => path('M-4 0C-2 -34 -8 -48 -18 -70L-14 -72C-4 -56 0 -52 2 -66L6 -84L10 -83L6 -50C6 -30 4 -14 5 0z', '#cfc3b2') + [[-20, -76, 19, 12], [8, -90, 22, 12], [24, -70, 15, 9], [-4, -64, 13, 8]].map(([x, y, a, b], i) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${i % 2 ? tone(c, -0.12) : c}"/>`).join(''),
    fern: (c) => path('M-4 0V-58H4V0z', '#5d4a3a') + ['M0 -58C-14 -78 -36 -74 -46 -54C-30 -64 -14 -64 0 -58z', 'M0 -58C-10 -88 -26 -92 -36 -86C-20 -82 -8 -72 0 -58z', 'M0 -58C14 -78 36 -74 46 -54C30 -64 14 -64 0 -58z', 'M0 -58C10 -88 26 -92 36 -86C20 -82 8 -72 0 -58z'].map((d, i) => path(d, i % 2 ? tone(c, -0.15) : c)).join(''),
    bush: (c) => dot(-15, -13, 15, c) + dot(6, -18, 19, c) + dot(24, -11, 12, tone(c, -0.15)) + rect(-30, -8, 66, 8, tone(c, -0.12), 4),
    grass: (c) => path('M-20 0C-17 -20 -23 -28 -28 -36C-15 -26 -13 -14 -12 0zM-8 0C-8 -26 -4 -36 0 -48C3 -32 0 -14 0 0zM8 0C8 -20 16 -32 25 -38C18 -22 18 -12 17 0z', c),
    rainforest: (c) => path('M-3 0L-2 -60H3L4 0z', '#77644c') + dot(-18, -66, 20, c) + dot(12, -76, 24, tone(c, 0.08)) + dot(30, -58, 16, tone(c, -0.14)) + dot(-2, -52, 16, tone(c, -0.1)),
  };

  // ---------------------------------------------------------------- Gebäude (in cm, Nullpunkt Mitte unten)
  const win = (x, y, w, h, c = '#4d6473', frame = '#fff') => rect(x, y, w, h, frame, 2) + rect(x + 5, y + 5, w - 10, h - 10, c, 1) + path(`M${x + 5} ${y + h - 5}L${x + w - 5} ${y + 5}V${y + h - 5}z`, 'rgba(255,255,255,.16)');
  const roofed = ({ w = 1000, h = 300, r = 300, wall = '#efe6d4', roof = '#a8462f', frame = '#fff', floors = 1, cols = 4, corner = '', chimney = 1, door = '#6b4a36', shutters = '' }) => {
    const a = w / 2;
    let s = rect(-a, -h, w, h, wall) + rect(a - w * 0.3, -h, w * 0.3, h, 'rgba(20,30,45,.13)');
    if (corner) s += rect(-a, -h, 22, h, corner) + rect(a - 22, -h, 22, h, corner);
    for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
      const x = -a + (w / cols) * (i + 0.5), y = -h + 60 + f * ((h - 40) / floors);
      if (f === floors - 1 && i === (cols > 2 ? 1 : 0)) s += rect(x - 48, -205, 96, 205, door, 2);
      else s += (shutters ? rect(x - 76, y, 32, 120, shutters) + rect(x + 44, y, 32, 120, shutters) : '') + win(x - 44, y, 88, 120, undefined, frame);
    }
    s += path(`M${-a - 45} ${-h}L${-a + r * 0.75} ${-h - r}H${a - r * 0.75}L${a + 45} ${-h}z`, roof) + path(`M${a - r * 0.75 - w * 0.22} ${-h - r}H${a - r * 0.75}L${a + 45} ${-h}H${a - w * 0.3}z`, 'rgba(15,20,35,.18)') + rect(-a - 45, -h - 5, w + 90, 14, 'rgba(20,20,30,.28)');
    if (chimney) s = rect(-a + w * 0.62, -h - r - 60, 60, 150, tone(roof, -0.25)) + s;
    return s;
  };
  const gable = ({ w = 760, h = 330, r = 330, wall = '#9c5a43', roof = '#7b3a2c', frame = '#fff', floors = 1, trim = '', door = '#e9e4da', deck = '' }) => {
    const a = w / 2;
    let s = path(`M${-a} 0V${-h}L0 ${-h - r}L${a} ${-h}V0z`, wall) + path(`M0 ${-h - r}L${a} ${-h}V0H${a * 0.35}V${-h - r * 0.62}z`, 'rgba(20,30,45,.1)');
    for (let f = 0; f < floors; f++) for (const x of [-a * 0.52, a * 0.52]) s += win(x - 48, -h + 50 + f * 270, 96, 125, undefined, frame);
    s += win(-42, -h - r * 0.45, 84, 100, undefined, frame) + rect(-46, -200, 92, 200, door, 2);
    s += path(`M${-a - 50} ${-h + 42}L0 ${-h - r - 26}L${a + 50} ${-h + 42}L${a + 24} ${-h + 58}L0 ${-h - r + 26}L${-a - 24} ${-h + 58}z`, roof);
    if (trim) s += path(`M${-a - 24} ${-h + 58}L0 ${-h - r + 26}L${a + 24} ${-h + 58}L${a} ${-h + 66}L0 ${-h - r + 52}L${-a} ${-h + 66}z`, trim);
    if (deck) s += rect(-a - 60, -56, w + 120, 18, deck) + [-a, -a / 2, 0, a / 2, a].map((x) => rect(x - 10, -40, 20, 40, deck)).join('');
    return s;
  };
  const flat = ({ w = 900, h = 640, wall = '#e6d3b0', floors = 2, cols = 3, tank = '', solar = 0, rods = 0, shop = '', frame = '#fff', glass = '#4d6473', balcony = '', parapet = 1 }) => {
    const a = w / 2;
    let s = rods ? [-a + 40, -a / 2, a / 2, a - 40].map((x) => line(`M${x} ${-h}v-95M${x + 14} ${-h}v-80`, '#7a6a60', 6)).join('') : '';
    if (tank) s += rect(-a * 0.55, -h - 150, 120, 130, tank, 16) + rect(-a * 0.55 + 74, -h - 150, 46, 130, 'rgba(15,20,30,.22)', 12) + rect(-a * 0.55 + 6, -h - 24, 10, 26, '#666') + rect(-a * 0.55 + 100, -h - 24, 10, 26, '#666');
    if (solar) s += path(`M${a * 0.2} ${-h}l50 -110h170l-20 110z`, '#23496f') + rect(a * 0.2 + 80, -h - 150, 130, 50, '#eef1f2', 20);
    s += rect(-a, -h, w, h, wall) + rect(a - w * 0.28, -h, w * 0.28, h, 'rgba(20,30,45,.14)');
    const fh = h / floors;
    for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
      const x = -a + (w / cols) * (i + 0.5), y = -h + f * fh + fh * 0.24, ww = Math.min(110, (w / cols) * 0.56);
      if (f === floors - 1 && shop) continue;
      s += win(x - ww / 2, y, ww, fh * 0.46, glass, frame) + (balcony ? rect(x - ww * 0.8, y + fh * 0.5, ww * 1.6, 12, balcony) + line(`M${x - ww * 0.8} ${y + fh * 0.24}h${ww * 1.6}`, balcony, 6) + Array.from({ length: 6 }, (_, k) => rect(x - ww * 0.8 + (k * ww * 1.55) / 5, y + fh * 0.24, 5, fh * 0.27, balcony)).join('') : '');
    }
    if (shop) s += rect(-a, -fh * 0.98, w, fh * 0.28, shop) + rect(-a + 30, -fh * 0.9, w * 0.5, fh * 0.1, 'rgba(255,255,255,.85)') + rect(-a + 40, -fh * 0.66, w * 0.4, fh * 0.66, '#39454d') + rect(a - w * 0.42, -fh * 0.66, w * 0.34, fh * 0.66, '#59666e');
    if (parapet) s += rect(-a - 14, -h - 26, w + 28, 28, tone(wall, 0.18));
    return s;
  };
  const tower = ({ w = 620, h = 2400, wall = '#c9cfd1', floors = 12, cols = 4, stripe = '' }) => {
    const a = w / 2;
    let s = rect(-a, -h, w, h, wall) + rect(a - w * 0.3, -h, w * 0.3, h, 'rgba(20,30,45,.16)');
    if (stripe) s += rect(-a, -h, w, 90, stripe) + rect(-a, -h, 60, h, stripe);
    for (let f = 0; f < floors; f++) s += rect(-a + 80, -h + 150 + f * ((h - 200) / floors), w - 140, 74, '#566b78', 4) + Array.from({ length: cols }, (_, i) => rect(-a + 80 + ((w - 140) / cols) * i, -h + 150 + f * ((h - 200) / floors), 14, 74, wall)).join('');
    return s;
  };
  const hut = (wall = '#c9a27a', roof = '#8f7447') => rect(-190, -210, 380, 210, wall, 30) + rect(60, -210, 130, 210, 'rgba(20,20,30,.15)', 30) + rect(-45, -170, 90, 170, '#4a382c', 4) + path('M-255 -195L0 -480L255 -195C120 -170 -120 -170 -255 -195z', roof) + path('M0 -480L255 -195C180 -182 100 -176 40 -174z', 'rgba(20,15,10,.2)');
  const yurt = () => path('M-290 0V-185C-200 -300 200 -300 290 -185V0z', '#f3f1ea') + path('M60 -276C180 -262 250 -230 290 -185V0H130z', 'rgba(30,40,55,.13)') + rect(-60, -165, 120, 165, '#d9702b', 4) + path('M-290 -185H290v14H-290zM-290 -96H290v10H-290z', '#b3322f') + rect(-40, -296, 80, 20, '#8a5a34', 6) + rect(12, -370, 16, 90, '#555');
  const stilt = ({ wall = '#a9784f', roof = '#8d4130', w = 700 }) => [-0.42, -0.14, 0.14, 0.42].map((k) => rect(w * k - 12, -200, 24, 200, '#6a5342')).join('') + rect(-w / 2, -430, w, 240, wall) + rect(w * 0.18, -430, w * 0.32, 240, 'rgba(20,20,30,.15)') + win(-w * 0.32, -380, 100, 120, '#3c3f3c', '#e9dcc0') + rect(-20, -390, 90, 200, '#5c4534') + path(`M${-w / 2 - 60} -420L${-w / 2 + 130} -650H${w / 2 - 130}L${w / 2 + 60} -420z`, roof) + path('M100 -190L190 0H165L75 -190z', '#7a5f49');
  const mosque = (c = '#efe9da', dome = '#6fa89c') => rect(-420, -420, 840, 420, c) + rect(180, -420, 240, 420, 'rgba(20,30,45,.13)') + [-280, 0, 280].map((x) => path(`M${x - 70} 0V-190A70 90 0 0 1 ${x + 70} -190V0z`, '#5c6b6e')).join('') + path('M-230 -420C-240 -640 -90 -700 0 -770C90 -700 240 -640 230 -420z', dome) + path('M30 -745C120 -690 240 -630 230 -420H120z', 'rgba(15,30,30,.2)') + rect(-6, -840, 12, 80, '#d9b23b') + rect(500, -1250, 96, 1250, c) + rect(560, -1250, 36, 1250, 'rgba(20,30,45,.2)') + rect(480, -950, 136, 34, tone(c, -0.15)) + path('M490 -1250L548 -1480L606 -1250z', dome);
  const church = (c = '#f2eee3', roof = '#a4452f', onion = '') => rect(-420, -340, 560, 340, c) + path('M-460 -340L-380 -560H100L180 -340z', roof) + rect(120, -820, 230, 820, c) + rect(270, -820, 80, 820, 'rgba(20,30,45,.15)') + win(195, -720, 80, 130, '#39484f', c) + (onion ? path('M130 -820C80 -900 180 -960 235 -1090C290 -960 390 -900 340 -820z', onion) : path('M100 -820L235 -1230L370 -820z', roof)) + rect(229, -1300, 12, 90, '#444') + rect(211, -1275, 48, 10, '#444') + [-300, -140, 20].map((x) => win(x - 35, -260, 70, 150, '#39484f', c)).join('');
  const temple = () => rect(-420, -260, 840, 260, '#f0e3c8') + [-330, -110, 110, 330].map((x) => rect(x - 22, -260, 44, 260, '#c2452d')).join('') + path('M-560 -250C-430 -290 -330 -420 -260 -470H260C330 -420 430 -290 560 -250z', '#c56a2b') + path('M-400 -460C-280 -500 -190 -620 0 -700C190 -620 280 -500 400 -460z', '#2f7d5b') + path('M-8 -700L0 -800L8 -700z', '#e2b53b');
  const japan = (roof = '#3f4a55') => rect(-420, -270, 840, 270, '#e7dfcd') + rect(150, -270, 270, 270, 'rgba(20,30,45,.13)') + rect(-360, -220, 230, 170, '#6f8390', 3) + line('M-245 -220V-50M-360 -135H-130', '#e7dfcd', 8) + rect(-60, -220, 110, 220, '#7b5a41', 3) + path('M-500 -260L-400 -390H400L500 -260z', roof) + rect(-280, -600, 560, 220, '#efe9db') + rect(100, -600, 180, 220, 'rgba(20,30,45,.13)') + win(-200, -555, 150, 110) + win(50, -555, 150, 110) + path('M-350 -590L-240 -720H240L350 -590z', roof);
  const barn = () => path('M-420 0V-420L-300 -640H300L420 -420V0z', '#a5322b') + path('M120 -640H300L420 -420V0H120z', 'rgba(20,10,20,.16)') + rect(-140, -330, 280, 330, '#fff', 3) + rect(-126, -316, 252, 316, '#8f2a24') + line('M-126 -316L126 0M126 -316L-126 0', '#fff', 12) + path('M-450 -400L-315 -660H315L450 -400L415 -400L295 -628H-295L-415 -400z', '#e9e9e6');
  const church2 = () => church('#f7f5ee', '#8f3b2c', '#c7963a');

  const HOUSE = {
    brick: () => gable({ wall: '#a5573f', roof: '#5b4a45', door: '#2f5a49' }), brickrow: () => roofed({ w: 1300, h: 560, r: 260, wall: '#a65a41', roof: '#6a4a40', floors: 2, cols: 6 }),
    half: () => roofed({ wall: '#f1e9d8', roof: '#a8492f', h: 560, floors: 2, cols: 4, w: 900 }), plaster: () => roofed({ wall: '#f0dfb6', roof: '#b04b32', h: 540, floors: 2, cols: 4, w: 940 }),
    chalet: () => gable({ w: 980, h: 520, r: 230, wall: '#f2eee4', roof: '#6b4731', floors: 2, trim: '#8a5a3a', door: '#6b4731' }), dutch: () => gable({ w: 620, h: 560, r: 300, wall: '#8f4a37', roof: '#d8d4ca', floors: 2 }),
    red: () => roofed({ wall: '#9d2f25', roof: '#5a5f62', corner: '#f5f3ee', frame: '#f5f3ee', door: '#f5f3ee', w: 900, r: 280 }), yellowwood: () => roofed({ wall: '#e8c35a', roof: '#4f565b', corner: '#fff', w: 820 }), whitewood: () => roofed({ wall: '#f3f3ee', roof: '#3f474c', w: 820, r: 260 }),
    ice: () => gable({ wall: '#f1f2ef', roof: '#b9352c', w: 700, h: 300, r: 240 }), sodroof: () => gable({ wall: '#1f2325', roof: '#5f8f3a', w: 680, h: 270, r: 230, door: '#c33a2d' }), greenland: (i) => gable({ wall: ['#c4342b', '#2f6fae', '#e2a927', '#3f8c5a'][i % 4], roof: '#444b50', w: 640, h: 300, r: 260 }),
    unplastered: () => roofed({ wall: '#b8674a', roof: '#b45035', h: 560, floors: 2, cols: 3, w: 820 }), block: () => tower({ w: 1500, h: 1500, wall: '#d3cec2', floors: 6, cols: 8, stripe: '#b9c4cb' }), stone: () => roofed({ wall: '#b9ac98', roof: '#6b6e70', h: 480, floors: 2, cols: 3, w: 800 }), cottage: () => roofed({ wall: '#f4f2ea', roof: '#4b5054', w: 940, h: 290, r: 250 }),
    med: () => roofed({ wall: '#ecd9b2', roof: '#c06a44', h: 540, r: 150, floors: 2, cols: 3, w: 820, shutters: '#5b7d62' }), medwhite: () => flat({ wall: '#f6f3ea', w: 800, h: 560 }), malta: () => flat({ wall: '#e2c993', w: 720, h: 660, balcony: '#3d7a63' }), turk: () => flat({ wall: '#e9c9a6', w: 860, h: 1100, floors: 4, cols: 3, solar: 1, balcony: '#8c98a0' }),
    church: () => church(), onion: () => church2(), whitechurch: () => church('#f7f6f1', '#8a9094'), mosque: () => mosque(), farm: () => gable({ wall: '#f4f3ee', roof: '#5a636a', w: 760, h: 520, r: 280, floors: 2 }), barn: () => barn(), ranch: () => roofed({ wall: '#d9cdb6', roof: '#6b625a', w: 1200, h: 260, r: 170, cols: 5 }), wellblech: () => roofed({ wall: '#efe3cb', roof: '#c9ced0', w: 1100, h: 270, r: 190, cols: 5, chimney: 0 }), kiwi: () => roofed({ wall: '#f1efe7', roof: '#8c3b32', w: 980, h: 280, r: 210, cols: 4 }),
    shop: () => flat({ wall: '#d9b98c', w: 1000, h: 640, shop: '#c23a2f', tank: '' }), shopblue: () => flat({ wall: '#e8e0cc', w: 1000, h: 640, shop: '#2468a8' }), mexico: () => flat({ wall: '#e58a4b', w: 900, h: 620, shop: '#2b7a69', tank: '#25282b', rods: 1 }), colonial: () => roofed({ wall: '#f3d35e', roof: '#b0563a', w: 1100, h: 330, r: 150, cols: 5, chimney: 0, shutters: '#3a7f86' }), adobe: () => flat({ wall: '#b97d54', w: 820, h: 420, floors: 1, cols: 3, parapet: 0 }), brickflat: () => flat({ wall: '#b4664a', w: 820, h: 900, floors: 3, rods: 1 }),
    levant: () => flat({ wall: '#e8dcc4', w: 900, h: 940, floors: 3, tank: '#f1f3f3', rods: 1 }), blacktank: () => flat({ wall: '#e6d9bf', w: 900, h: 940, floors: 3, tank: '#23272a' }), israel: () => flat({ wall: '#eee6d3', w: 900, h: 900, floors: 3, solar: 1, balcony: '#9aa6ac' }), villa: () => flat({ wall: '#f3eee2', w: 1150, h: 640, cols: 5 }), oman: () => flat({ wall: '#fbfaf5', w: 1050, h: 560, cols: 4 }) + Array.from({ length: 9 }, (_, i) => path(`M${-520 + i * 122} -580l30 -46l30 46z`, '#fbfaf5')).join(''), tunis: () => flat({ wall: '#fbfaf5', w: 820, h: 520, frame: '#2f7fc4', glass: '#2f6ea8' }), beirut: () => flat({ wall: '#e5dac6', w: 900, h: 1700, floors: 6, balcony: '#8f9aa0' }),
    hut: () => hut(), yurt: () => yurt(), stilt: () => stilt({}), temple: () => temple(), japan: () => japan(), korea: () => tower({ w: 1100, h: 3000, wall: '#e6e3da', floors: 15, cols: 8, stripe: '#9db3bf' }), hk: () => tower({ w: 620, h: 3900, wall: '#d9c8b8', floors: 20, cols: 5 }), hdb: () => tower({ w: 1500, h: 2300, wall: '#f1ece1', floors: 11, cols: 9, stripe: '#d96c4a' }), arcade: () => flat({ wall: '#cfc7ba', w: 800, h: 1150, floors: 4, shop: '#2c7f5f', balcony: '#8a9298' }), tube: () => flat({ wall: '#8fc0b2', w: 400, h: 1200, floors: 4, cols: 1, balcony: '#f0f0ea' }), tube2: () => flat({ wall: '#f0c66b', w: 380, h: 980, floors: 3, cols: 1, shop: '#c23a2f' }),
    tinred: () => roofed({ wall: '#c9b08a', roof: '#a9b0b2', w: 760, h: 260, r: 150, cols: 3, chimney: 0 }), bungalow: () => roofed({ wall: '#efe0bd', roof: '#b4533a', w: 900, h: 280, r: 200, cols: 4, chimney: 0 }), pastel: (i) => roofed({ wall: ['#f3b9b2', '#f7dd97', '#b5d8e6', '#c8e2b9'][i % 4], roof: '#fbfbf7', w: 860, h: 300, r: 190, cols: 4, chimney: 1 }), kura: (i) => gable({ wall: ['#e98a5b', '#4f9ec4', '#e9c04f'][i % 3], roof: '#b4553c', w: 760, h: 340, r: 230, trim: '#fff' }), carib: (i) => flat({ wall: ['#f2a65a', '#7cc3b5', '#f3d16b', '#e98b8b'][i % 4], w: 800, h: 340, floors: 1, cols: 3 }), bhutan: () => flat({ wall: '#f4eee0', w: 820, h: 620, frame: '#a4502c', glass: '#3f5c52' }) + path('M-520 -600H520L400 -700H-400z', '#8c4a3a'), fale: () => [-300, -150, 0, 150, 300].map((x) => rect(x - 14, -250, 28, 250, '#efe9dc')).join('') + path('M-420 -240C-300 -480 300 -480 420 -240z', '#9c3f34') + rect(-360, -36, 720, 36, '#c9c3b5'), tea: () => roofed({ wall: '#f2efe6', roof: '#9a4b34', w: 900, h: 270, r: 220, cols: 4, chimney: 0 }), station: () => roofed({ wall: '#ece9e0', roof: '#7a8387', w: 900, h: 280, r: 190, cols: 4 }),
  };

  // ---------------------------------------------------------------- Landschaften
  // sky oben/unten · far Fernrelief · g Boden nah/fern · t Bäume [Art, Farbe, Höhe m, Anzahl] · h Häuser · extra
  const LAND = {
    temperate: { sky: ['#6fa9d8', '#d9eaf2'], far: [['hills', '#a9c2b8', 0.1], ['hills', '#8fb07c', 0.05]], g: ['#7da552', '#a9c06a'], t: [['round', '#4f7f3a', 9, 7], ['round', '#69944a', 7, 4]], h: ['half', 'brick', 'church'] },
    hedges: { sky: ['#8fb2cd', '#dfe9ec'], far: [['hills', '#a3bfae', 0.12], ['hills', '#83ab6b', 0.07]], g: ['#6fa04a', '#92b863'], t: [['bush', '#4b7a38', 3, 12], ['round', '#53803d', 8, 4]], h: ['cottage', 'stone', 'brickrow'], wall: 1 },
    alpine: { sky: ['#5f9fd6', '#d6e8f3'], far: [['peaks', '#9db4c9', 0.36, 1], ['hills', '#6f9a72', 0.13]], g: ['#74a54c', '#98bd60'], t: [['spruce', '#2f5d45', 13, 9], ['round', '#5a8a3e', 7, 2]], h: ['chalet', 'whitechurch', 'chalet'] },
    polder: { sky: ['#74abd6', '#e3eef2'], far: [['line', '#8faa80', 0.02]], g: ['#73a94e', '#95be62'], t: [['poplar', '#4f8240', 11, 7]], h: ['dutch', 'brick'], extra: 'canal mill' },
    city: { sky: ['#6fb0dd', '#e2eff4'], far: [['peaks', '#b3b9b3', 0.26], ['skyline', '#cfc9bd', 0.17]], g: ['#a9a89c', '#c1bdae'], t: [['palm', '#3f7d4a', 8, 3], ['cypress', '#3c6645', 8, 3]], h: ['turk', 'med', 'turk'] },
    fjord: { sky: ['#7fa9c9', '#dde8ec'], far: [['peaks', '#8fa3b3', 0.4, 1], ['cliff', '#5f7f73', 0.24]], g: ['#6b9a50', '#8bb062'], t: [['birch', '#6d9a48', 8, 5], ['spruce', '#345f49', 11, 6]], h: ['red', 'yellowwood', 'whitewood'], extra: 'water' },
    nordic: { sky: ['#7fb0d8', '#e0ebf0'], far: [['treeline', '#6d8f80', 0.07], ['treeline', '#466f56', 0.05]], g: ['#7d9f55', '#9db068'], t: [['spruce', '#2f5a42', 14, 8], ['birch', '#7ba04b', 10, 5], ['pine', '#3f6b48', 14, 4]], h: ['red', 'red'], extra: 'lake' },
    lava: { sky: ['#8aa6ba', '#dde4e6'], far: [['peaks', '#8a97a1', 0.24, 1], ['hills', '#6f7d5e', 0.09]], g: ['#5d6b46', '#7d8756'], t: [['bush', '#56643f', 0.8, 9]], h: ['ice', 'whitechurch'], extra: 'lava sheep' },
    faroe: { sky: ['#8ea8b8', '#d5dee0'], far: [['cliff', '#7d9a86', 0.34], ['cliff', '#5f8f4c', 0.2]], g: ['#5f9a3f', '#7fae52'], t: [['grass', '#4c7d36', 0.7, 14]], h: ['sodroof', 'sodroof', 'whitechurch'], extra: 'water sheep' },
    baltic: { sky: ['#84b3d8', '#e3edf1'], far: [['treeline', '#7c9a86', 0.06], ['treeline', '#567a58', 0.045]], g: ['#86a457', '#aebb70'], t: [['birch', '#719a48', 11, 6], ['pine', '#3f6d47', 14, 6]], h: ['yellowwood', 'whitewood'] },
    balkan: { sky: ['#6fabd9', '#dfecf1'], far: [['peaks', '#a7b6bd', 0.2], ['hills', '#7fa06a', 0.12]], g: ['#86a451', '#aeb868'], t: [['round', '#557f3b', 8, 6], ['poplar', '#5c8a42', 12, 3]], h: ['unplastered', 'plaster', 'onion'] },
    med: { sky: ['#5aa5de', '#dfeef3'], far: [['hills', '#a9b3a6', 0.17], ['hills', '#a2a56c', 0.08]], g: ['#b3ab63', '#cdbf7c'], t: [['olive', '#7d9067', 5, 7], ['cypress', '#3d6343', 10, 4], ['stonepine', '#4b7444', 11, 2]], h: ['med', 'med', 'medwhite'] },
    arid: { sky: ['#62a8db', '#e7eee9'], far: [['hills', '#b9ab95', 0.17], ['hills', '#c4ab77', 0.08]], g: ['#c4a86c', '#d7c08a'], t: [['bush', '#8a8b52', 1.4, 8], ['poplar', '#6d8a49', 11, 3]], h: ['turk', 'tunis', 'mosque'] },
    steppe: { sky: ['#5ea3da', '#e3eef2'], far: [['hills', '#a9b28f', 0.05]], g: ['#b3ad5f', '#cfc27a'], t: [['grass', '#98924a', 0.8, 16]], h: ['whitewood'] },
    taiga: { sky: ['#77a9d2', '#e1ebef'], far: [['treeline', '#6b8c80', 0.09], ['treeline', '#3f6650', 0.06]], g: ['#87a058', '#abb26c'], t: [['spruce', '#2b543f', 15, 9], ['birch', '#7da04c', 12, 6]], h: ['whitewood', 'yellowwood'] },
    arctic: { sky: ['#89b0cd', '#e6edf0'], far: [['peaks', '#93a5b3', 0.34, 1], ['rock', '#8d9296', 0.12]], g: ['#8f9490', '#aeb1a8'], t: [['grass', '#8c9062', 0.4, 8]], h: ['greenland', 'greenland', 'greenland', 'greenland'], extra: 'water ice' },
    subarctic: { sky: ['#93b1c4', '#e2e9ea'], far: [['hills', '#93a596', 0.12], ['hills', '#7f9468', 0.07]], g: ['#7f9455', '#9ca765'], t: [['bush', '#5b7548', 1.2, 10]], h: ['greenland', 'greenland', 'greenland'], extra: 'water' },
    highveld: { sky: ['#4f9cdc', '#dcebf2'], far: [['mesa', '#b1a68d', 0.12], ['hills', '#c0b06a', 0.05]], g: ['#c3aa57', '#d9c376'], t: [['eucalyptus', '#6d8353', 12, 5], ['grass', '#b39a4c', 0.9, 12]], h: ['wellblech', 'bungalow'] },
    bush: { sky: ['#4fa0de', '#e1edf1'], far: [['line', '#a7a36a', 0.03]], g: ['#c1ab72', '#d3bd86'], t: [['acacia', '#6f8443', 6, 9], ['bush', '#7f8a49', 2, 10]], h: ['tinred'], extra: 'donkey' },
    desert: { sky: ['#4c9ce0', '#ecf0ea'], far: [['mesa', '#b88f6e', 0.17], ['dunes', '#d8a468', 0.07]], g: ['#d9ae74', '#e6c48f'], t: [['bush', '#99925b', 0.9, 8]], h: ['wellblech'] },
    highland: { sky: ['#569fdb', '#dfebf0'], far: [['mesa', '#93a08a', 0.27], ['hills', '#a3a660', 0.12]], g: ['#a3a457', '#bdb670'], t: [['grass', '#8b8d47', 0.8, 14]], h: ['hut', 'hut'] },
    savanna: { sky: ['#58a3da', '#e3eeef'], far: [['hills', '#8ba38c', 0.19], ['hills', '#93a35c', 0.09]], g: ['#a4a550', '#c0b568'], t: [['acacia', '#61803d', 8, 6], ['round', '#5b8340', 7, 3]], h: ['tinred', 'shop'] },
    redsoil: { sky: ['#63a6d6', '#e6eeee'], far: [['hills', '#93a988', 0.1], ['treeline', '#5e8a4b', 0.05]], g: ['#c0643a', '#c98350'], t: [['palm', '#4a8a45', 9, 3], ['banana', '#5a9a45', 4, 5], ['rainforest', '#4b7f3d', 11, 4]], h: ['shop', 'tinred', 'shopblue'] },
    terraces: { sky: ['#6ca9d5', '#e2ecee'], far: [['terrace', '#7fa36c', 0.27], ['terrace', '#6f9a4a', 0.15]], g: ['#a8763f', '#8fa653'], t: [['banana', '#5b9b46', 4, 6], ['eucalyptus', '#5f8552', 13, 4]], h: ['tinred', 'bungalow'] },
    sahel: { sky: ['#6eabd6', '#f0ecdc'], far: [['line', '#c4a672', 0.03]], g: ['#d6ab6c', '#e2c08a'], t: [['baobab', '#7f8d4d', 12, 3], ['acacia', '#7c8a49', 6, 4]], h: ['shop', 'adobe'] },
    island: { sky: ['#46a3df', '#d8eef4'], far: [['peaks', '#5f9079', 0.3], ['hills', '#4f8f52', 0.15]], g: ['#6ba34a', '#8ab85c'], t: [['palm', '#3f8b48', 9, 6], ['banana', '#57a04a', 4, 4], ['rainforest', '#3f8145', 10, 4]], h: ['carib', 'carib', 'carib'], extra: 'sea' },
    atoll: { sky: ['#43a6e2', '#dff2f5'], far: [['line', '#6aa27a', 0.02]], g: ['#e6d9b2', '#efe5c6'], t: [['palm', '#3f8b48', 11, 9]], h: ['wellblech'], extra: 'sea' },
    japan: { sky: ['#77add6', '#e1ecf0'], far: [['hills', '#7f9f8e', 0.22], ['hills', '#5f8a5a', 0.13]], g: ['#7c9f55', '#98b267'], t: [['round', '#4b7a43', 8, 4], ['pine', '#3f6e47', 9, 3]], h: ['japan', 'japan'] },
    bigcity: { sky: ['#77add2', '#e3ecee'], far: [['hills', '#6f9682', 0.27], ['skyline', '#b9c0c2', 0.24]], g: ['#9aa39a', '#b5bab0'], t: [['round', '#4a7d45', 8, 5], ['palm', '#4a8a4a', 9, 2]], h: ['hk', 'hk', 'hk'] },
    pamir: { sky: ['#4f9adb', '#dcebf2'], far: [['peaks', '#8ea3b8', 0.42, 1], ['hills', '#b0a675', 0.14]], g: ['#ae9f5c', '#c5b476'], t: [['poplar', '#6f9145', 14, 7]], h: ['whitewood', 'adobe'] },
    dryfield: { sky: ['#7fb0d2', '#ece9da'], far: [['treeline', '#8a9a72', 0.05]], g: ['#c09a63', '#cbb277'], t: [['round', '#5d8242', 8, 5], ['palm', '#5a8a48', 9, 2]], h: ['shop', 'brickflat', 'shopblue'] },
    rice: { sky: ['#6fb0d8', '#e6efee'], far: [['volcano', '#8aa3a6', 0.2], ['treeline', '#5c8f56', 0.05]], g: ['#7fb546', '#9cc65a'], t: [['palm', '#458b45', 10, 5], ['banana', '#5fa347', 4, 4]], h: ['stilt', 'bungalow'], extra: 'paddies' },
    tropic: { sky: ['#5aa9dc', '#e2eff1'], far: [['hills', '#7fa595', 0.17], ['treeline', '#4d8a50', 0.07]], g: ['#74a848', '#92bb5c'], t: [['palm', '#3f8b45', 10, 5], ['rainforest', '#43823f', 11, 5], ['banana', '#5ba247', 4, 4]], h: ['bungalow', 'shop'] },
    karst: { sky: ['#7fb0cf', '#e8ecea'], far: [['karst', '#7f9f97', 0.34], ['karst', '#5f8a64', 0.2]], g: ['#90a950', '#aeb966'], t: [['palm', '#4a8a47', 9, 3], ['rainforest', '#4b8344', 10, 5]], h: ['stilt', 'temple'] },
    himalaya: { sky: ['#4b98da', '#dbeaf2'], far: [['peaks', '#8fa8c2', 0.5, 1], ['terrace', '#6f9a62', 0.2]], g: ['#8fa055', '#a8ae6a'], t: [['pine', '#3f6b48', 12, 5], ['round', '#5a8242', 7, 3]], h: ['brickflat', 'brickflat'], extra: 'flags' },
    levant: { sky: ['#5aa3da', '#eaeee6'], far: [['hills', '#c2b08e', 0.2], ['hills', '#cdb988', 0.1]], g: ['#cbb37c', '#dac793'], t: [['olive', '#82926a', 5, 5], ['cypress', '#466a48', 9, 3]], h: ['levant', 'levant'] },
    gulf: { sky: ['#62abdf', '#f1ede0'], far: [['skyline', '#c3c4bf', 0.09], ['line', '#d8bf92', 0.02]], g: ['#dcbd87', '#e8d0a2'], t: [['palm', '#5f8f52', 9, 6]], h: ['villa', 'mosque'] },
    rockdesert: { sky: ['#569fdb', '#efeade'], far: [['rock', '#a08570', 0.34], ['rock', '#8a6d58', 0.17]], g: ['#cba87a', '#d9bb8f'], t: [['palm', '#648f50', 9, 3], ['bush', '#8b8a58', 1.2, 6]], h: ['oman', 'mosque'] },
    prairie: { sky: ['#529fdd', '#e0edf2'], far: [['line', '#a9b48a', 0.02]], g: ['#b0ae59', '#d1c26f'], t: [['round', '#55823f', 9, 4], ['grass', '#a39d4e', 0.9, 12]], h: ['farm', 'barn'] },
    dryhills: { sky: ['#559fd9', '#ebeee6'], far: [['peaks', '#ab9a8c', 0.19], ['hills', '#b7a06a', 0.09]], g: ['#c49a62', '#d4b47c'], t: [['cactus', '#5c8a52', 4, 6], ['agave', '#6f9a80', 1.6, 6], ['bush', '#8b9054', 1.6, 6]], h: ['mexico', 'colonial'] },
    cactus: { sky: ['#4ba4df', '#e3f0f2'], far: [['hills', '#93a184', 0.11]], g: ['#c6a66d', '#d5bb85'], t: [['cactus', '#5a8a50', 5, 10], ['bush', '#7c8a4c', 1.8, 8]], h: ['kura', 'kura'], extra: 'sea' },
    cerrado: { sky: ['#57a2da', '#e5eeef'], far: [['hills', '#93a877', 0.11], ['hills', '#87a24f', 0.05]], g: ['#bb5a34', '#9fae55'], t: [['round', '#4f8240', 8, 4], ['palm', '#4a8a47', 10, 3], ['bush', '#5f8b42', 2, 7]], h: ['bungalow', 'colonial'] },
    snow: { sky: ['#8fb4d2', '#eef4f7'], far: [['peaks', '#a9bccb', 0.3, 1], ['treeline', '#5d7f78', 0.06]], g: ['#e4ebee', '#f6f9fa'], t: [['spruce', '#3b6157', 12, 7]], h: [] },
    pampa: { sky: ['#5aa2da', '#e6eff1'], far: [['line', '#9aad72', 0.02]], g: ['#93ac54', '#b8bf6d'], t: [['eucalyptus', '#5f8050', 13, 4], ['grass', '#8f9a4b', 1, 14]], h: ['bungalow'], extra: 'cows' },
    andes: { sky: ['#6aa8d6', '#e2ecee'], far: [['volcano', '#8197a2', 0.36, 1], ['hills', '#6f9857', 0.2]], g: ['#84a34c', '#a2b262'], t: [['eucalyptus', '#557f50', 12, 5], ['agave', '#6f9a7c', 1.8, 5]], h: ['brickflat', 'colonial'] },
    dryandes: { sky: ['#4f9ddd', '#e4edf0'], far: [['peaks', '#a4a3ae', 0.42, 1], ['hills', '#b89f78', 0.15]], g: ['#c0a266', '#d2ba82'], t: [['bush', '#8a8d52', 1.4, 9], ['poplar', '#6f8f47', 12, 3]], h: ['wellblech'] },
    altiplano: { sky: ['#3f93dc', '#dbeaf2'], far: [['peaks', '#94a4b8', 0.3, 1], ['hills', '#b59b68', 0.08]], g: ['#c0a35f', '#d3bb79'], t: [['grass', '#a89146', 0.9, 16]], h: ['adobe', 'brickflat'] },
    outback: { sky: ['#3f9ae2', '#e3edf0'], far: [['mesa', '#b77e5e', 0.08], ['line', '#a9a062', 0.03]], g: ['#c4683c', '#cfa25d'], t: [['eucalyptus', '#7a9068', 11, 8], ['grass', '#c4a559', 0.8, 12]], h: ['wellblech'] },
    kiwi: { sky: ['#6aa9d8', '#e0ebee'], far: [['peaks', '#93a9b8', 0.24, 1], ['lumps', '#74a84a', 0.15]], g: ['#6ea744', '#8cbc58'], t: [['fern', '#4a8245', 4, 5], ['poplar', '#5a8a45', 13, 4]], h: ['kiwi'], extra: 'sheep' },
  };
  // Einzelne Länder weichen bei Häusern oder Bäumen vom Landschaftstyp ab
  const LOOK = {
    be: { h: ['brickrow', 'brickrow'] }, dk: { h: ['brick', 'whitechurch'], far: [['line', '#9db08a', 0.02]] }, pl: { h: ['plaster', 'church'], far: [['treeline', '#7f9c7a', 0.05]] }, hu: { h: ['plaster', 'church'], far: [['line', '#a3b27c', 0.02]] }, cz: { h: ['plaster', 'onion'] }, lu: { h: ['half', 'stone'] }, fr: { h: ['stone', 'church'] },
    im: { h: ['cottage', 'stone'], extra: 'sea' }, je: { h: ['stone', 'cottage'], extra: 'sea' }, mc: { h: ['turk', 'beirut', 'turk'], extra: 'sea' }, gi: { h: ['turk', 'med'], far: [['rock', '#b9b7ad', 0.5], ['skyline', '#cfc9bd', 0.1]], extra: 'sea' },
    ax: { extra: 'water', h: ['red', 'yellowwood'] }, gr: { h: ['medwhite', 'med'] }, cy: { h: ['medwhite', 'levant'] }, mt: { h: ['malta', 'malta', 'malta'], t: [['agave', '#6f9a80', 1.6, 6]] }, hr: { extra: 'sea' }, tr: { h: ['turk', 'mosque', 'turk'] }, tn: { h: ['tunis', 'tunis'], t: [['olive', '#7d9067', 5, 8]] }, ba: { h: ['unplastered', 'mosque'] }, al: { h: ['unplastered', 'brickflat'], extra: 'bunker' }, xk: { h: ['unplastered', 'mosque'] }, bg: { h: ['unplastered', 'block'] }, ro: { h: ['plaster', 'onion'] }, ge: { h: ['unplastered', 'stone'], extra: 'pipes cows' }, me: { far: [['peaks', '#a3a8a6', 0.38], ['hills', '#8a9a72', 0.14]] },
    ua: { h: ['whitewood', 'onion'], far: [['line', '#a9b276', 0.02]], g: ['#c3b14d', '#dcc65f'] }, mn: { h: ['yurt', 'yurt', 'yurt'], far: [['hills', '#a3b083', 0.12]] }, kz: { h: ['whitewood'] }, ru: { h: ['whitewood', 'block'] }, ca: { h: ['farm'] }, sj: { h: ['greenland', 'greenland', 'greenland'] },
    ng: { h: ['shopblue', 'brickflat', 'shop'] }, mg: { h: ['brickflat', 'tinred'] }, st: { h: ['stilt', 'stilt'] }, re: { h: ['tinred', 'colonial'] }, bm: { h: ['pastel', 'pastel', 'pastel'], far: [['hills', '#7fa88a', 0.08]] }, gu: { h: ['carib', 'wellblech'], far: [['hills', '#6f9f77', 0.13]] }, as: { h: ['fale', 'carib'] }, cx: { h: ['wellblech'], extra: 'crab' }, mp: { h: ['wellblech', 'carib'], far: [['hills', '#6f9f77', 0.12]] },
    kr: { h: ['korea', 'korea', 'korea'] }, tw: { h: ['arcade', 'arcade', 'arcade'] }, sg: { h: ['hdb', 'hdb'], far: [['treeline', '#5c8f56', 0.08], ['skyline', '#c3c9ca', 0.2]], t: [['rainforest', '#43823f', 13, 7]] }, mo: { h: ['turk', 'hk', 'turk'], far: [['skyline', '#c4bfb4', 0.28]] }, cn: { h: ['korea', 'temple'] },
    kh: { h: ['stilt', 'stilt'], t: [['sugarpalm', '#4c8245', 12, 7], ['banana', '#5fa347', 4, 3]], far: [['line', '#7fa56a', 0.02]] }, vn: { h: ['tube', 'tube2', 'tube'], far: [['karst', '#8aa79c', 0.16]] }, bd: { h: ['tinred', 'brickflat'], far: [['treeline', '#5c8f56', 0.05]] }, id: { h: ['bungalow', 'mosque'] }, th: { h: ['temple', 'shop'] }, lk: { h: ['tea', 'shop'] }, ph: { h: ['tinred', 'carib'] }, my: { h: ['bungalow', 'mosque'], t: [['palm', '#3f7d3c', 8, 12]] }, bt: { h: ['bhutan', 'bhutan'], far: [['peaks', '#93a9b9', 0.38, 1], ['treeline', '#4b7a55', 0.2]] },
    il: { h: ['israel', 'israel'], extra: 'sea' }, ps: { h: ['blacktank', 'blacktank'] }, lb: { h: ['beirut', 'beirut', 'levant'], far: [['hills', '#a9b08d', 0.3], ['skyline', '#d3cab8', 0.14]], extra: 'sea' }, jo: { h: ['levant', 'adobe'] },
    cr: { h: ['tinred', 'carib'] }, pa: { h: ['carib', 'shop'] }, do: { h: ['carib', 'shopblue', 'carib'] }, pr: { h: ['carib', 'carib'] }, pe: { h: ['brickflat', 'adobe'], far: [['peaks', '#a99f97', 0.34], ['hills', '#c0a470', 0.15]], g: ['#c3a266', '#d3b981'], t: [['agave', '#7f9a78', 1.8, 5], ['bush', '#8f8f58', 1.4, 7]] }, co: { h: ['colonial', 'brickflat'], far: [['peaks', '#7f9c93', 0.33], ['hills', '#5f9150', 0.2]] }, gt: { h: ['colonial', 'mexico'] }, cl: { h: ['wellblech', 'bungalow'] }, sz: { h: ['wellblech', 'hut'] }, uy: { extra: 'cows' }, us: { h: ['farm', 'barn'] }, nz: { h: ['kiwi'] }, jp: { extra: 'paddies' },
  };

  // Fernrelief als Pfad über die ganze Breite
  function relief(kind, color, height, W, H, h0, rnd, snow) {
    const top = height * H;
    const pts = [];
    let extra = '';
    if (kind === 'line') return rect(0, f1(h0 - top), W, f1(top + 4), color);
    if (kind === 'treeline') {
      let d = `M0 ${h0 + 3}V${f1(h0 - top * 0.6)}`;
      for (let x = 0; x <= W; x += 11) d += `L${x} ${f1(h0 - top * (0.45 + rnd() * 0.55))}L${x + 5.5} ${f1(h0 - top * (0.3 + rnd() * 0.3))}`;
      return path(d + `V${h0 + 3}z`, color);
    }
    if (kind === 'skyline') {
      let d = `M0 ${h0 + 3}`;
      for (let x = 0; x < W;) { const w = 16 + rnd() * 34; const t = h0 - top * (0.35 + rnd() * 0.65); d += `V${f1(t)}H${f1(x + w)}`; x += w; }
      return path(d + `V${h0 + 3}z`, color);
    }
    if (kind === 'karst') {
      let out = '';
      for (let x = -40; x < W + 40; x += 70 + rnd() * 90) { const w = 60 + rnd() * 70, t = top * (0.45 + rnd() * 0.55); const y = h0 - t; out += path(`M${f1(x - w / 2)} ${h0 + 3}C${f1(x - w / 2)} ${f1(y + t * 0.3)} ${f1(x - w * 0.34)} ${f1(y)} ${f1(x)} ${f1(y)}S${f1(x + w / 2)} ${f1(y + t * 0.35)} ${f1(x + w / 2)} ${h0 + 3}z`, color) + path(`M${f1(x)} ${f1(y)}C${f1(x + w * 0.34)} ${f1(y)} ${f1(x + w / 2)} ${f1(y + t * 0.35)} ${f1(x + w / 2)} ${h0 + 3}H${f1(x + w * 0.08)}z`, 'rgba(15,40,45,.14)'); }
      return out;
    }
    if (kind === 'volcano') {
      const x = W * (0.2 + rnd() * 0.12), w = top * 2.6, y = h0 - top;
      extra = path(`M${f1(x - w)} ${h0 + 3}C${f1(x - w * 0.4)} ${f1(h0 - top * 0.25)} ${f1(x - w * 0.16)} ${f1(y + top * 0.25)} ${f1(x - w * 0.09)} ${f1(y)}Q${f1(x)} ${f1(y + 7)} ${f1(x + w * 0.09)} ${f1(y)}C${f1(x + w * 0.16)} ${f1(y + top * 0.25)} ${f1(x + w * 0.4)} ${f1(h0 - top * 0.25)} ${f1(x + w)} ${h0 + 3}z`, color)
        + path(`M${f1(x + w * 0.02)} ${f1(y + 6)}L${f1(x + w * 0.09)} ${f1(y)}C${f1(x + w * 0.16)} ${f1(y + top * 0.25)} ${f1(x + w * 0.4)} ${f1(h0 - top * 0.25)} ${f1(x + w)} ${h0 + 3}H${f1(x + w * 0.2)}z`, 'rgba(20,35,60,.13)')
        + (snow ? path(`M${f1(x - w * 0.09)} ${f1(y)}Q${f1(x)} ${f1(y + 7)} ${f1(x + w * 0.09)} ${f1(y)}L${f1(x + w * 0.15)} ${f1(y + top * 0.22)}L${f1(x + w * 0.08)} ${f1(y + top * 0.15)}L${f1(x + w * 0.02)} ${f1(y + top * 0.25)}L${f1(x - w * 0.06)} ${f1(y + top * 0.15)}L${f1(x - w * 0.15)} ${f1(y + top * 0.22)}z`, '#f6f9fb') : '');
      return relief('hills', tone(color, 0.14), height * 0.35, W, H, h0, rnd) + extra;
    }
    if (kind === 'mesa') {
      let d = `M0 ${h0 + 3}V${f1(h0 - top * 0.25)}`, x = 0;
      while (x < W) { const w = 90 + rnd() * 150, t = top * (0.6 + rnd() * 0.4), g = 40 + rnd() * 90; d += `L${f1(x + 26)} ${f1(h0 - t)}H${f1(x + w)}L${f1(x + w + 30)} ${f1(h0 - top * 0.25)}h${f1(g)}`; extra += path(`M${f1(x + w)} ${f1(h0 - t)}L${f1(x + w + 30)} ${f1(h0 - top * 0.25)}V${h0 + 3}H${f1(x + w * 0.8)}z`, 'rgba(60,20,20,.13)'); x += w + 30 + g; }
      return path(d + `V${h0 + 3}z`, color) + extra;
    }
    const peaky = kind === 'peaks' || kind === 'rock' || kind === 'cliff';
    const step = kind === 'hills' ? 190 : kind === 'dunes' ? 230 : kind === 'lumps' ? 120 : kind === 'terrace' ? 210 : kind === 'cliff' ? 250 : 105;
    for (let x = -step; x <= W + step || pts.at(-1)[0] < W + 4; x += step * (0.65 + rnd() * 0.7)) pts.push([x, h0 - top * (0.42 + rnd() * 0.58)]); // bis über den rechten Rand
    if (peaky) {
      let d = `M${f1(pts[0][0])} ${h0 + 3}`, shade = '', caps = '';
      pts.forEach(([x, y], i) => {
        const n = pts[i + 1];
        d += `L${f1(x)} ${f1(y)}`;
        if (!n) return;
        const vx = x + (n[0] - x) * (0.4 + rnd() * 0.2), vy = Math.max(y, n[1]) + (h0 - Math.max(y, n[1])) * (kind === 'cliff' ? 0.75 : 0.45);
        d += `L${f1(vx)} ${f1(vy)}`;
        shade += `M${f1(x)} ${f1(y)}L${f1(vx)} ${f1(vy)}L${f1(vx - 4)} ${h0 + 3}H${f1(x + 8)}L${f1(x + (vx - x) * 0.12)} ${f1(y + (h0 - y) * 0.4)}z`;
        if (snow && h0 - y > top * 0.55) { const q = 0.34; const p = pts[i - 1] || [x - step, h0]; const lx = x - (x - p[0]) * 0.5, ly = Math.max(y, p[1]) + (h0 - Math.max(y, p[1])) * 0.45; caps += `M${f1(x)} ${f1(y)}L${f1(x + (vx - x) * q)} ${f1(y + (vy - y) * q)}L${f1(x + (vx - x) * 0.12)} ${f1(y + (vy - y) * q * 0.72)}L${f1(x)} ${f1(y + (vy - y) * q * 1.15)}L${f1(x + (lx - x) * 0.14)} ${f1(y + (ly - y) * q * 0.7)}L${f1(x + (lx - x) * q)} ${f1(y + (ly - y) * q)}z`; }
      });
      return path(d + `V${h0 + 3}z`, color) + path(shade, 'rgba(25,35,70,.12)') + (caps ? path(caps, '#f7fafc') : '');
    }
    let d = `M${f1(pts[0][0])} ${h0 + 3}L${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; const m = (a[0] + b[0]) / 2; d += `C${f1(m)} ${f1(a[1])} ${f1(m)} ${f1(b[1])} ${f1(b[0])} ${f1(b[1])}`; }
    const body = path(d + `V${h0 + 3}z`, color);
    if (kind !== 'terrace') return body;
    const id = uid();
    return `<clipPath id="${id}"><path d="${d}V${h0 + 3}z"/></clipPath>${body}<g clip-path="url(#${id})">${Array.from({ length: 9 }, (_, i) => line(`M0 ${f1(h0 - top + i * top * 0.12)}Q${W * 0.3} ${f1(h0 - top + i * top * 0.12 + 16)} ${W * 0.6} ${f1(h0 - top + i * top * 0.12 + 2)}T${W} ${f1(h0 - top + i * top * 0.12 + 10)}`, i % 2 ? tone(color, 0.2) : tone(color, -0.16), 2.4)).join('')}</g>`;
  }

  // ---------------------------------------------------------------- Fahrzeuge (in cm)
  const CARS = ['#b7332c', '#e9ecee', '#2f5e93', '#9aa3a8', '#2c3135', '#d8d3c4'];
  function car(c, rear, color, { ghost = false, blank = false } = {}) {
    const dark = '#20262b';
    const P = ghost ? '' : plate(c, rear ? 'r' : 'f', { blank }).replace('<svg class="plate"', '<svg class="plate" x="-30" y="-62" width="60" height="26" preserveAspectRatio="xMidYMid meet"');
    const glass = '#2f3f4b';
    return `<ellipse cx="0" cy="2" rx="104" ry="9" fill="rgba(10,15,20,.35)"/>` + rect(-84, -34, 30, 36, dark, 6) + rect(54, -34, 30, 36, dark, 6)
      + path('M-92 -26V-74C-92 -88 -84 -92 -76 -94L-60 -136C-56 -146 -48 -150 -38 -150H38C48 -150 56 -146 60 -136L76 -94C84 -92 92 -88 92 -74V-26C92 -22 90 -20 86 -20H-86C-90 -20 -92 -22 -92 -26z', color)
      + path('M-54 -134C-52 -140 -46 -142 -40 -142H40C46 -142 52 -140 54 -134L68 -96H-68z', glass) + path('M-54 -134C-52 -140 -46 -142 -40 -142H-8L-34 -96H-68z', 'rgba(255,255,255,.16)')
      + path('M30 -150H38C48 -150 56 -146 60 -136L76 -94C84 -92 92 -88 92 -74V-26C92 -22 90 -20 86 -20H52z', 'rgba(15,20,35,.14)')
      + (rear ? rect(-90, -84, 26, 16, '#c22a28', 4) + rect(64, -84, 26, 16, '#c22a28', 4) : rect(-88, -84, 30, 15, '#f6f3df', 6) + rect(58, -84, 30, 15, '#f6f3df', 6) + rect(-46, -84, 92, 13, dark, 5))
      + rect(-88, -34, 176, 8, 'rgba(15,20,25,.45)', 3) + P;
  }
  const vehicle = {
    tuktuk: (color) => `<ellipse cx="0" cy="2" rx="74" ry="8" fill="rgba(10,15,20,.35)"/>` + rect(-8, -34, 16, 36, '#20262b', 5) + rect(-62, -30, 14, 32, '#20262b', 5) + rect(48, -30, 14, 32, '#20262b', 5) + path('M-66 -20V-150C-66 -168 -50 -174 0 -174S66 -168 66 -150V-20z', color) + rect(-54, -156, 108, 62, '#2f3f4b', 10) + dot(0, -72, 11, '#f6f3df') + path('M0 -174C50 -174 66 -168 66 -150V-20H30z', 'rgba(15,20,35,.14)'),
    van: (color, band) => `<ellipse cx="0" cy="2" rx="98" ry="9" fill="rgba(10,15,20,.35)"/>` + rect(-80, -34, 28, 36, '#20262b', 6) + rect(52, -34, 28, 36, '#20262b', 6) + path('M-88 -20V-180C-88 -200 -76 -208 -60 -208H60C76 -208 88 -200 88 -180V-20z', color) + rect(-72, -192, 144, 74, '#2f3f4b', 10) + (band ? rect(-88, -104, 176, 16, band) : '') + rect(-82, -82, 28, 18, '#f6f3df', 6) + rect(54, -82, 28, 18, '#f6f3df', 6) + rect(-40, -80, 80, 14, '#20262b', 5) + path('M40 -208H60C76 -208 88 -200 88 -180V-20H52z', 'rgba(15,20,35,.14)'),
    scooter: (color) => `<ellipse cx="0" cy="2" rx="30" ry="5" fill="rgba(10,15,20,.35)"/>` + rect(-7, -44, 14, 46, '#20262b', 6) + path('M-20 -34C-22 -80 -14 -96 0 -96S22 -80 20 -34z', color) + dot(0, -88, 8, '#f6f3df') + rect(-34, -108, 68, 7, '#20262b', 3) + path('M-24 -104C-28 -150 -14 -162 0 -162S28 -150 24 -104z', '#3d5d84') + dot(0, -178, 16, '#d6452f') + rect(-12, -182, 24, 10, '#20262b', 4),
  };
  const TRAFFIC = { in: ['tuktuk', '#e8b92a'], bd: ['tuktuk', '#3f8f4f'], lk: ['tuktuk', '#c33a2f'], th: ['tuktuk', '#2f6fb0'], ng: ['tuktuk', '#f0bf2d'], ke: ['van', '#f4f4ee', '#f2bd13'], za: ['van', '#f4f4ee'], ug: ['van', '#f4f4ee', '#2f6fb0'], gh: ['van', '#e9e4d6'], bo: ['van', '#f4f4ee', '#c33a2f'], pe: ['tuktuk', '#c33a2f'], tw: ['scooter', '#f0f0ea'], vn: ['scooter', '#2f6fb0'], id: ['scooter', '#24282b'], kh: ['scooter', '#24282b'], la: ['scooter', '#c33a2f'], rw: ['scooter', '#c33a2f'] };

  // ---------------------------------------------------------------- Google-Auto am unteren Bildrand
  function carView(codes, W, H, { cx = W * 0.5, side = 'r', ghost = false } = {}) {
    const has = (...k) => k.some((x) => codes.includes(x));
    const u = Math.max(0.62, H / 560);
    const X = (n) => f1(cx + n * u), Y = (n) => f1(H - n * u);
    const body = has('black') ? '#191c1f' : has('red') ? '#b3231f' : has('blue') ? '#1d4f97' : has('white') ? '#f1f3f4' : '#596169';
    const light = body === '#f1f3f4';
    let s = '';
    const base = uid();
    if (has('trekker')) return path(`M${X(-34)} ${H}C${X(-52)} ${Y(66)} ${X(-40)} ${Y(104)} ${X(-24)} ${Y(112)}V${Y(140)}A${f1(24 * u)} ${f1(24 * u)} 0 1 1 ${X(24)} ${Y(140)}V${Y(112)}C${X(40)} ${Y(104)} ${X(52)} ${Y(66)} ${X(34)} ${H}z`, 'rgba(12,16,20,.5)') + path(`M${X(-10)} ${Y(158)}V${Y(196)}H${X(10)}V${Y(158)}z`, 'rgba(12,16,20,.5)') + dot(X(0), Y(204), f1(19 * u), 'rgba(12,16,20,.5)');
    if (has('atv')) return path(`M${X(-170)} ${H}C${X(-150)} ${Y(46)} ${X(-80)} ${Y(62)} ${X(0)} ${Y(62)}S${X(150)} ${Y(46)} ${X(170)} ${H}z`, '#2b3034') + line(`M${X(-150)} ${Y(92)}Q${X(-70)} ${Y(66)} ${X(0)} ${Y(74)}T${X(150)} ${Y(92)}`, '#15181b', 11 * u, 'stroke-linecap="round"') + line(`M${X(-178)} ${Y(98)}L${X(-138)} ${Y(88)}M${X(178)} ${Y(98)}L${X(138)} ${Y(88)}`, '#c33a2f', 15 * u, 'stroke-linecap="round"') + rect(X(-34), Y(96), f1(68 * u), f1(34 * u), '#3b4247', 7);
    if (ghost) return `<path class="ghost" d="M${X(-250)} ${H}C${X(-230)} ${Y(52)} ${X(-130)} ${Y(74)} ${cx} ${Y(76)}S${X(230)} ${Y(52)} ${X(250)} ${H}"/>`;
    // weicher Unschärfefleck unter dem Auto
    const wide = has('blur', 'low') ? 1.5 : 1;
    s += `<radialGradient id="${base}"><stop offset="0" stop-color="#5b6166" stop-opacity=".62"/><stop offset=".7" stop-color="#5b6166" stop-opacity=".34"/><stop offset="1" stop-color="#5b6166" stop-opacity="0"/></radialGradient><ellipse cx="${f1(cx)}" cy="${f1(H + 6)}" rx="${f1(300 * u * wide)}" ry="${f1(62 * u * wide)}" fill="url(#${base})"/>`;
    if (has('smudge')) { const g = uid(); s += `<radialGradient id="${g}"><stop offset="0" stop-color="#8d8f8c" stop-opacity=".96"/><stop offset=".78" stop-color="#8d8f8c" stop-opacity=".86"/><stop offset="1" stop-color="#8d8f8c" stop-opacity="0"/></radialGradient><ellipse cx="${f1(cx)}" cy="${Y(14)}" rx="${f1(168 * u)}" ry="${f1(74 * u)}" fill="url(#${g})"/>`; }
    const pickup = has('pickup');
    if (pickup) {
      s += path(`M${X(-290)} ${H}L${X(-196)} ${Y(66)}H${X(196)}L${X(290)} ${H}z`, body) + path(`M${X(-236)} ${H}L${X(-168)} ${Y(50)}H${X(168)}L${X(236)} ${H}z`, light ? '#b9c0c4' : tone(body, 0.12)) + path(`M${X(-216)} ${H}L${X(-160)} ${Y(42)}H${X(160)}L${X(216)} ${H}z`, light ? '#8d969b' : '#0f1113')
        + line(`M${X(-290)} ${H}L${X(-196)} ${Y(66)}H${X(196)}L${X(290)} ${H}`, light ? '#fff' : tone(body, 0.35), 2.5 * u);
    } else if (has('black', 'white', 'red', 'blue')) {
      s += path(`M${X(-285)} ${H}C${X(-262)} ${Y(52)} ${X(-150)} ${Y(78)} ${f1(cx)} ${Y(80)}S${X(262)} ${Y(52)} ${X(285)} ${H}z`, body)
        + path(`M${X(-200)} ${H}C${X(-180)} ${Y(52)} ${X(-110)} ${Y(66)} ${f1(cx)} ${Y(67)}S${X(180)} ${Y(52)} ${X(200)} ${H}z`, light ? '#dfe4e7' : tone(body, 0.1)) + line(`M${X(-272)} ${Y(20)}C${X(-240)} ${Y(56)} ${X(-140)} ${Y(76)} ${f1(cx)} ${Y(78)}`, light ? '#fff' : tone(body, 0.45), 2.6 * u);
    }
    if (has('bar')) s += line(`M${X(-210)} ${H}V${Y(44)}Q${X(-210)} ${Y(76)} ${X(-170)} ${Y(76)}H${X(170)}Q${X(210)} ${Y(76)} ${X(210)} ${Y(44)}V${H}M${X(-80)} ${H}V${Y(76)}M${X(80)} ${H}V${Y(76)}`, '#101214', 15 * u) + line(`M${X(-206)} ${Y(50)}Q${X(-204)} ${Y(80)} ${X(-170)} ${Y(80)}H${X(170)}`, 'rgba(255,255,255,.35)', 2.4 * u);
    if (has('rack', 'tape', 'tent') && !(has('tape') && has('ant-l', 'ant-s') && !has('rack'))) {
      s += line(`M${X(-300)} ${Y(26)}H${X(300)}`, '#15181b', 13 * u, 'stroke-linecap="round"') + line(`M${X(-262)} ${Y(52)}H${X(262)}`, '#15181b', 9 * u, 'stroke-linecap="round"') + line(`M${X(-296)} ${Y(30)}H${X(296)}`, 'rgba(255,255,255,.32)', 2 * u) + line(`M${X(-240)} ${Y(52)}L${X(-272)} ${H}M${X(240)} ${Y(52)}L${X(272)} ${H}`, '#15181b', 9 * u);
    }
    if (has('tent')) s += [[-210, 120, '#d9692b'], [-80, 130, '#3e7a4f'], [62, 150, '#2f5f95']].map(([x, w, c]) => rect(X(x), Y(92), f1(w * u), f1(46 * u), c, 20) + rect(X(x + w * 0.24), Y(92), f1(7 * u), f1(46 * u), 'rgba(10,15,20,.5)') + rect(X(x + w * 0.7), Y(92), f1(7 * u), f1(46 * u), 'rgba(10,15,20,.5)')).join('');
    const near = side === 'l' ? -1 : 1;
    if (has('tape')) {
      const x = has('rack') ? 150 * near : 30 * near;
      if (has('rack')) s += rect(X(x - 34), Y(40), f1(68 * u), f1(28 * u), '#0a0b0c', 5) + line(`M${X(x - 30)} ${Y(36)}l${f1(14 * u)} ${f1(20 * u)}M${X(x - 8)} ${Y(37)}l${f1(14 * u)} ${f1(21 * u)}M${X(x + 12)} ${Y(37)}l${f1(14 * u)} ${f1(21 * u)}M${X(x + 30)} ${Y(38)}l${f1(20 * u)} ${f1(16 * u)}`, 'rgba(255,255,255,.4)', 2.200 * u);
    }
    if (has('snorkel')) s += path(`M${X(178 * near)} ${H}V${Y(92)}Q${X(178 * near)} ${Y(112)} ${X(196 * near)} ${Y(112)}`, 'none', `stroke="#0f1113" stroke-width="${f1(21 * u)}" stroke-linecap="butt"`) + rect(X(near > 0 ? 180 : -230), Y(134), f1(50 * u), f1(40 * u), '#0f1113', 7) + rect(X(near > 0 ? 187 : -223), Y(127), f1(36 * u), f1(5 * u), 'rgba(255,255,255,.35)', 2) + rect(X(near > 0 ? 187 : -223), Y(116), f1(36 * u), f1(5 * u), 'rgba(255,255,255,.35)', 2);
    const ant = has('ant-l') ? 215 : has('ant-s', 'ant-r', 'ant-m') ? 96 : has('tape') && !has('rack') ? 120 : 0;
    if (ant) {
      const x = has('ant-m') ? 0 : has('ant-r') ? 150 : 34 * near;
      const from = pickup ? 62 : 6;
      s += line(`M${X(x)} ${Y(from)}L${X(x + 9)} ${Y(from + ant)}`, '#101214', 4.500 * u, 'stroke-linecap="round"') + rect(X(x - 9), Y(from + 8), f1(18 * u), f1(12 * u), '#101214', 4) + (has('ant-l') ? dot(X(x + 9), Y(from + ant), f1(4.600 * u), '#e9ecee') : dot(X(x + 9), Y(from + ant), f1(4 * u), '#101214'));
      if (has('tape') && !has('rack')) s += rect(X(x - 2), Y(from + ant * 0.62), f1(13 * u), f1(26 * u), '#0a0b0c', 3) + line(`M${X(x)} ${Y(from + ant * 0.58)}h${f1(10 * u)}M${X(x)} ${Y(from + ant * 0.5)}h${f1(10 * u)}`, 'rgba(255,255,255,.4)', 1.800 * u);
    }
    return s;
  }

  // ---------------------------------------------------------------- Szene
  // c: Land oder Phantombild; opts: { W, H, ghost, plain } → { svg, spots }
  const theme = (c) => ({ ...(LAND[c?.land] || LAND.temperate), ...(LOOK[c?.id] || {}) });
  function scene(c, opts = {}) {
    const W = Math.round(opts.W || 1240), H = Math.round(opts.H || 540);
    const ghost = Boolean(opts.ghost);
    const narrow = W < 700;
    const left = first(c.side) === 'l';
    const m = left ? -1 : 1;
    const codes = String(c.car || '').split(' ').filter((s) => s && (ghost || !s.endsWith('?')));
    const low = codes.includes('low');
    const rnd = random(c.id || 'x');
    const L = theme(c);
    const extra = String(L.extra || '').split(' ');
    const h0 = Math.round(H * (narrow ? 0.44 : 0.45));
    const f = Math.min(H * 0.98, W * 0.9);
    const cam = low ? 1.75 : 2.45;
    const cx = W * 0.5 - m * (narrow ? W * 0.02 : Math.min(60, W * 0.03));
    const bendAt = (z) => (z > 16 ? -m * ((z - 16) ** 2) * 0.0105 : 0);
    const P = (x, z, y = 0) => [cx + (f * (x * m + bendAt(z))) / z, h0 + (f * (cam - y)) / z];
    const at = (x, z, inner, k = 1, o = '') => { const [px, py] = P(x, z); return `<g transform="translate(${f1(px)} ${f1(py)}) scale(${((f / z / 100) * k).toFixed(4)})" ${o}>${inner}</g>`; };
    const zs = [2, 2.6, 3.4, 4, 5, 6.5, 8, 10, 13, 16, 20, 25, 31, 38, 47, 58, 72];
    const strip = (x1, x2, a = 0, b = zs.length - 1, fill = '#fff', o = '') => {
      const s = zs.slice(a, b + 1);
      return path('M' + s.map((z) => P(x1, z).map(f1).join(' ')).join('L') + 'L' + s.reverse().map((z) => P(x2, z).map(f1).join(' ')).join('L') + 'z', fill, o);
    };
    const dash = (x, z1, z2, w, fill) => path('M' + [[x - w, z1], [x - w, z2], [x + w, z2], [x + w, z1]].map(([a, z]) => P(a, z).map(f1).join(' ')).join('L') + 'z', fill);

    const sky = uid(), ground = uid(), road = uid(), haze = uid();
    let s = `<defs><linearGradient id="${sky}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.sky[0]}"/><stop offset="1" stop-color="${L.sky[1]}"/></linearGradient>`
      + `<linearGradient id="${ground}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.g[1]}"/><stop offset=".5" stop-color="${L.g[0]}"/><stop offset="1" stop-color="${tone(L.g[0], -0.1)}"/></linearGradient>`
      + `<linearGradient id="${road}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d9294"/><stop offset="1" stop-color="#5d6265"/></linearGradient>`
      + `<linearGradient id="${haze}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.sky[1]}" stop-opacity="0"/><stop offset="1" stop-color="${L.sky[1]}" stop-opacity=".55"/></linearGradient></defs>`;
    s += rect(0, 0, W, H, `url(#${sky})`);
    // Wolken
    for (let i = 0; i < (narrow ? 2 : 4); i++) { const x = W * (0.1 + 0.27 * i + rnd() * 0.12), y = h0 * (0.14 + rnd() * 0.34), k = 0.6 + rnd() * 0.7; s += `<path transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(2)})" d="M-70 12C-84 12 -86 -6 -68 -8C-64 -26 -36 -30 -26 -16C-12 -34 22 -30 26 -8C44 -14 60 -2 52 12z" fill="#fff" opacity=".62"/>`; }
    if (codes.includes('rift')) {
      const x = W * (left ? 0.2 : 0.72), w = narrow ? 0.7 : 1;
      s += `<g transform="translate(${f1(x)} 0) scale(${w} ${(h0 / 240).toFixed(2)})">` + path('M-14 0L-30 34L-8 62L-34 104L-16 140L-24 178L6 178L16 138L-4 106L22 64L2 34L18 0z', tone(L.sky[0], -0.2)) + path('M-14 0L-30 34L-8 62L-34 104L-16 140L-24 178L-14 178L-6 140L-22 104L4 62L-16 34L0 0z', tone(L.sky[1], 0.4)) + '</g>';
    }
    L.far.forEach(([kind, color, height, snow]) => { s += relief(kind, color, height, W, H, h0, rnd, snow); });
    s += rect(0, f1(h0 - H * 0.12), W, f1(H * 0.12 + 4), `url(#${haze})`);
    s += rect(0, h0, W, H - h0, `url(#${ground})`);
    const seaSide = left ? 1 : 0; // Wasser liegt auf der Seite des Gegenverkehrs
    if (extra.includes('sea') || extra.includes('water')) { const x0 = seaSide ? W * 0.6 : 0; const c1 = extra.includes('sea') ? '#2f9cc0' : '#5f8fa6'; s += path(`M${seaSide ? W : 0} ${h0 - 1}H${seaSide ? W * 0.56 : W * 0.44}Q${seaSide ? W * 0.7 : W * 0.3} ${f1(h0 + H * 0.055)} ${seaSide ? W : 0} ${f1(h0 + H * 0.11)}z`, c1) + line(`M${f1(x0 + 20)} ${f1(h0 + H * 0.02)}h${f1(W * 0.12)}M${f1(x0 + W * 0.16)} ${f1(h0 + H * 0.034)}h${f1(W * 0.09)}`, 'rgba(255,255,255,.55)', 1.6); }
    if (extra.includes('lake')) s += `<ellipse cx="${f1(seaSide ? W * 0.82 : W * 0.18)}" cy="${f1(h0 + H * 0.045)}" rx="${f1(W * 0.17)}" ry="${f1(H * 0.024)}" fill="#7fa9c4"/>`;
    if (extra.includes('ice')) s += [0.06, 0.2, 0.31].map((k, i) => path(`M${f1(W * (seaSide ? 1 - k : k) - 26 + i * 6)} ${f1(h0 + 12)}l12 -${22 - i * 5}l14 6l10 -10l16 26z`, '#eef6fa')).join('');
    if (extra.includes('paddies')) for (let i = 0; i < 4; i++) { const y = h0 + H * (0.035 + i * i * 0.03); s += path(`M${seaSide ? W : 0} ${f1(y)}H${f1(seaSide ? W * 0.62 : W * 0.38)}l${seaSide ? '' : '-'}${f1(20 + i * 26)} ${f1(H * (0.018 + i * 0.013))}H${seaSide ? W : 0}z`, i % 2 ? '#a9cf6a' : '#bcd9d2', 'opacity=".75"'); }
    if (extra.includes('canal')) s += path(`M${seaSide ? W : 0} ${f1(h0 + H * 0.16)}L${f1(cx + (seaSide ? 60 : -60))} ${h0 + 6}h${seaSide ? 26 : -26}L${seaSide ? W : 0} ${f1(h0 + H * 0.29)}z`, '#6fa3bd');
    // Straßenkörper
    const asphalt = c.id === 'ax' ? '#a9736a' : ['ph', 'be'].includes(c.id) ? '#b3b2aa' : `url(#${road})`;
    s += strip(-7.4, 3.5, 0, zs.length - 1, tone(L.g[0], c.land === 'arctic' ? -0.08 : 0.13)) + strip(-5.35, 1.95, 0, zs.length - 1, asphalt);
    if (['ph', 'be'].includes(c.id)) for (const z of [4.4, 5.6, 7.2, 9.4, 12.5, 17, 24]) { const [x1, y1] = P(-5.35, z), [x2, y2] = P(1.95, z); s += line(`M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`, 'rgba(60,60,55,.5)', Math.max(0.8, 9 / z)); }
    // Linien
    const COL = { white: '#f6f7f4', yellow: '#f6bd1b', green: '#3da35d' };
    const centre = first(c.line?.c), edge = first(c.line?.e);
    const both = /yellow(?!\?)/.test(c.line?.c || '') && /white(?!\?)/.test(c.line?.c || '');
    if (centre && COL[centre]) {
      if (['us', 'ca', 'pr', 'vi', 'gu', 'mp', 'as'].includes(c.id)) s += strip(-1.86, -1.74, 0, zs.length - 1, COL.yellow) + strip(-1.62, -1.5, 0, zs.length - 1, COL.yellow);
      else for (let z = low ? 2.4 : 3.4; z < 64; z += z < 14 ? 4.5 : z < 30 ? 7 : 12) s += dash(-1.7, z, z + (z < 14 ? 2.3 : z < 30 ? 3.6 : 6), 0.075, COL[centre]);
      if (both) s += strip(-1.42, -1.29, 0, zs.length - 1, COL.yellow);
    } else if (ghost) s += `<path class="ghost" d="M${[4, 6, 9, 14, 22, 40].map((z) => P(-1.7, z).map(f1).join(' ')).join('L')}"/>`;
    if (edge && (COL[edge] || edge === 'dashed')) {
      const one = (x, col) => (edge === 'dashed' ? zs.slice(0, -1).map((z) => dash(x, z, z * 1.12, 0.065, col)).join('') : strip(x - 0.065, x + 0.065, 0, zs.length - 1, col));
      s += one(1.72, COL[edge] || COL.white) + one(-5.12, COL[edge] || COL.white);
    } else if (ghost) s += `<path class="ghost" d="M${[4, 6, 9, 14, 22, 40].map((z) => P(1.72, z).map(f1).join(' ')).join('L')}"/>`;

    // Hintergrundobjekte von hinten nach vorn
    const items = [];
    const put = (x, z, inner, k, o) => items.push([z, at(x, z, inner, k, o)]);
    L.h.forEach((name, i) => { const z = 27 + i * 9 + rnd() * 5; const tall = ['hk', 'korea', 'hdb', 'block', 'beirut'].includes(name); const h = HOUSE[name]; if (!h) return; put(i % 3 === 2 ? 14 + i * 2.2 : -12.500 - i * 7.5 - rnd() * 2, tall ? z + 26 : z, h(i), 1.05); });
    L.t.forEach(([kind, color, height, count], j) => {
      const n = Math.round(count * (narrow ? 0.7 : 1));
      for (let i = 0; i < n; i++) {
        const small = height < 3;
        const right = i % 3 === 1;
        const z = small ? 7 + rnd() * 26 : 22 + rnd() * 44;
        const x = right ? (small ? 4.6 : 11) + rnd() * (small ? 9 : 26) : -(small ? 8.3 : 11) - rnd() * (small ? 12 : 34);
        put(x, z, PLANT[kind](z > 45 ? tone(color, 0.16) : color), height * (0.82 + rnd() * 0.36), j === 0 && z > 50 ? 'opacity=".9"' : '');
      }
    });
    if (extra.includes('mill')) put(-19, 48, path('M-120 0L-80 -560H80L120 0z', '#8c5a41') + path('M-90 -560Q0 -680 90 -560z', '#4a4f52') + [20, 110, 200, 290].map((a) => `<path transform="translate(0 -580) rotate(${a})" d="M-8 0V-420H50V-60H8V0z" fill="#ece6d6" stroke="#6d5a4a" stroke-width="8"/>`).join(''), 1.7);
    const animal = { sheep: path('M-46 -34Q-50 -70 -10 -70T42 -44Q44 -28 24 -26H-34z', '#f3f1ea') + path('M38 -62q20 -4 22 14q-10 10 -22 0z', '#2d2f31') + [-30, -18, 16, 28].map((x) => rect(x, -28, 6, 28, '#2d2f31')).join(''), cows: path('M-80 -50V-110Q-70 -124 -20 -122T70 -118L88 -132L108 -116L98 -90H84L74 -50z', '#8a5133') + path('M-50 -122Q-20 -100 10 -121z', '#f1ebe0') + [-72, -54, 48, 64].map((x) => rect(x, -54, 12, 54, '#6d3f29')).join(''), donkey: path('M-66 -56V-104Q-20 -116 46 -104L62 -140L70 -160L78 -138L98 -112L90 -100L70 -104L58 -56z', '#8b8179') + [-60, -46, 38, 50].map((x) => rect(x, -60, 9, 60, '#726960')).join(''), crab: `<ellipse cx="0" cy="-18" rx="26" ry="15" fill="#c8351f"/>` + line('M-24 -20l-18 -14M24 -20l18 -14M-22 -12l-20 8M22 -12l20 8M-18 -8l-14 12M18 -8l14 12', '#c8351f', 6) };
    for (const k of ['sheep', 'cows', 'donkey']) if (extra.includes(k)) [[-9.5, 13], [-11.6, 16], [-9.9, 20], [7.6, 21]].slice(0, k === 'donkey' ? 2 : 4).forEach(([x, z]) => put(x, z, animal[k], 1));
    if (extra.includes('crab')) [[2.9, 6.6], [2.4, 8.3], [-6.1, 9.5]].forEach(([x, z]) => put(x, z, animal.crab, 1.2));
    if (extra.includes('bunker')) put(-10.4, 18, path('M-190 0V-60C-190 -190 190 -190 190 -60V0z', '#a5a69e') + rect(-90, -84, 180, 26, '#2c3033', 8) + path('M60 -146C140 -130 190 -100 190 -60V0H90z', 'rgba(20,25,30,.16)'), 1.1);
    if (extra.includes('pipes')) { const a = P(-8.2, 9, 1.6), b = P(-8.2, 34, 1.6); s += ''; items.push([33, line(`M${f1(P(-8.2, 7, 1.6)[0])} ${f1(P(-8.2, 7, 1.6)[1])}L${a.map(f1).join(' ')}L${b.map(f1).join(' ')}`, '#d9a92b', 5) + [9, 13, 19, 28].map((z) => { const p = P(-8.2, z), q = P(-8.2, z, 1.6); return line(`M${p.map(f1).join(' ')}L${q.map(f1).join(' ')}`, '#8f989e', Math.max(1.4, 34 / z)); }).join('')]); }
    if (extra.includes('flags')) { const a = P(-11, 14, 6.4), b = P(-7.4, 40, 7.5); const n = 12; items.push([15, line(`M${a.map(f1).join(' ')}Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + 26)} ${b.map(f1).join(' ')}`, '#6b6b6b', 1) + Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, q = 1 - t; const x = q * q * a[0] + 2 * q * t * (a[0] + b[0]) / 2 + t * t * b[0], y = q * q * a[1] + 2 * q * t * ((a[1] + b[1]) / 2 + 26) + t * t * b[1]; const k = 15 * (1 - t * 0.7); return rect(f1(x - k / 2), f1(y), f1(k), f1(k), ['#2f74c0', '#fbfbf8', '#cf3b32', '#3d9a55', '#f2c12e'][i % 5]); }).join('')]); }
    if (L.wall) { const pts = [2, 3, 5, 7, 10, 15, 24, 40]; items.push([25.9, path('M' + pts.map((z) => P(3.75, z).map(f1).join(' ')).join('L') + 'L' + pts.slice().reverse().map((z) => P(3.75, z, 1).map(f1).join(' ')).join('L') + 'z', ['im', 'je'].includes(c.id) ? '#a49b8c' : '#5d8a45') + path('M' + pts.map((z) => P(3.75, z, 1).map(f1).join(' ')).join('L') + 'L' + pts.slice().reverse().map((z) => P(4.5, z, 1.06).map(f1).join(' ')).join('L') + 'z', ['im', 'je'].includes(c.id) ? '#bdb5a5' : '#74a356')]); }

    // Masten mit Leitungen auf der linken (Gegenverkehrs-)Seite
    const poleCode = first(c.pole);
    const poleOpts = { mark: c.polemark || '', base: c.polebase || '', h: 760, form: ['is', 'kz'].includes(c.id) ? 'H' : c.id === 'ar' ? 'C' : 'A' };
    const poleX = narrow ? -6.5 : -7.2;
    const poleZ = narrow ? [14.5, 24, 40] : [10.5, 19, 33, 54];
    if (poleCode && poleCode !== 'none') {
      const wires = [-0.68, 0, 0.68].map((o) => poleZ.map((z) => P(poleX + o, z, 7.45)));
      const start = [-0.68, 0, 0.68].map((o) => P(poleX + o, narrow ? 9 : 6.4, 7.45));
      items.push([poleZ[0] + 0.1, wires.map((w, i) => { let d = `M${start[i].map(f1).join(' ')}`; let prev = start[i]; for (const p of w) { d += `Q${f1((prev[0] + p[0]) / 2)} ${f1((prev[1] + p[1]) / 2 + Math.abs(prev[0] - p[0]) * 0.07 + 3)} ${p.map(f1).join(' ')}`; prev = p; } return line(d, 'rgba(25,30,36,.62)', 1.2); }).join('')]);
      poleZ.forEach((z) => put(poleX, z, pole(poleCode, poleOpts), 1));
    } else if (ghost && !poleCode) put(poleX, poleZ[0], pole('ghost', { h: 760 }), 1);

    // Kurve mit Pfeiltafeln an der Außenseite
    const chev = first(c.chev);
    const chevZ = narrow ? [15, 20] : [17, 22, 29];
    if (chev || ghost) chevZ.slice(0, chev?.endsWith('#') ? 1 : 3).forEach((z, i) => { const inner = `<rect x="-3" y="-80" width="6" height="80" fill="#8f989e"/><g transform="translate(0 -122) scale(${m === 1 ? -1 : 1} 1)">${chevron(chev || 'ghost')}</g>`; if (chev || i === 0) put(3.5 + i * 0.25, z, inner, narrow ? 1.5 : 1.55); });

    // Schilder auf der eigenen Straßenseite
    const W1 = narrow ? { x: 3.15, z: 7.6, k: 1.02 } : { x: 5.0, z: 9, k: 1.4 };
    const warnCode = first(c.warn);
    const stopText = first(c.stop);
    const post = (h) => `<rect x="-3.500" y="${-h}" width="7" height="${h}" fill="#8f989e"/><rect x="1" y="${-h}" width="2.500" height="${h}" fill="rgba(20,25,30,.25)"/>`;
    const striped = ['lk', 'my', 'jo', 'pe', 'ae', 'la'].includes(c.id) ? 'bw' : c.id === 'vn' ? 'rw' : '';
    const postS = (h) => (striped ? Array.from({ length: Math.ceil(h / 24) }, (_, i) => rect(-4, -h + i * 24, 8, Math.min(24, h - i * 24), i % 2 ? '#f6f6f2' : striped === 'bw' ? '#17191c' : '#cf2f2a')).join('') : post(h) + (['ru', 'kz', 'th'].includes(c.id) ? rect(-4, -34, 8, 34, '#17191c') : ''));
    if (warnCode || ghost) put(W1.x, W1.z, postS(196) + `<g transform="translate(0 -206) scale(${m === 1 ? -1 : 1} 1)">${warn(warnCode || 'ghost')}</g>`, W1.k);
    if (!narrow && (c.sign || ghost)) {
      const w = { x: 9.3, z: 12.5, k: 1.12 };
      put(w.x, w.z, rect(-88, -250, 9, 250, '#8f989e') + rect(80, -250, 9, 250, '#8f989e') + `<g transform="translate(0 -285)">${!c.sign ? '<rect class="ghost" x="-125" y="-62" width="250" height="124" rx="8"/>' : board(first(c.dir) || 'none', c.sign, c.road, c.id, opts.hide)}</g>`, w.k);
    }
    if (!narrow && W > 1060 && (stopText || ghost)) put(15.6, 15.5, postS(200) + `<g transform="translate(0 -232)">${stop(stopText)}</g>`, 1.5);

    // Leitpfosten: vorne groß, dahinter die Reihe
    const bol = first(c.bollard);
    const B = narrow ? { x: 2.35, z: 5.5, k: 1.5 } : { x: 2.55, z: 5.7, k: 1.62 };
    if (bol) { [[2.75, 10.5, 1.45], [2.85, 17, 1.4]].forEach(([x, z, k]) => put(x, z, bollard(bol), k)); put(B.x, B.z, `<ellipse cx="9" cy="1" rx="20" ry="3.500" fill="rgba(15,25,20,.3)"/>` + bollard(bol), B.k); } else if (ghost) put(B.x, B.z, bollard('ghost'), B.k);

    // Verkehr
    const oncoming = narrow ? { x: -3.35, z: 11.5, k: 1.2 } : { x: -3.45, z: 11.5, k: 1.28 };
    const paint = CARS[Math.floor(rnd() * CARS.length)];
    if (c.plate || ghost) put(oncoming.x, oncoming.z, car(c, false, ghost ? '#9aa3a8' : paint, { ghost: !c.plate, blank: opts.hide }), oncoming.k);
    const T = TRAFFIC[c.id];
    if (T) put(T[0] === 'scooter' ? -4.4 : -3.5, T[0] === 'scooter' ? 16 : 22, vehicle[T[0]](T[1], T[2]), 1.25);
    if (codes.includes('follow')) put(0.1, 15, car(c, true, '#23282c', { ghost: !c.plate, blank: opts.hide }) + rect(-30, -166, 60, 12, '#e8a52b', 5), 1.12);
    items.sort((a, b) => b[0] - a[0]);
    s += items.map((i) => i[1]).join('');
    if (codes.length || ghost) s += carView(codes, W, H, { cx: narrow ? W * 0.42 : cx, side: left ? 'l' : 'r', ghost: ghost && !codes.length });
    // Ankerpunkte und Umrisse der Teile für Beschriftungen: [x, y, links, oben, rechts, unten]
    const spots = {};
    const spot = (name, on, x, z, k, up, [l, t, r, b]) => {
      if (!on) return;
      const q = (f / z / 100) * k, [px, py] = P(x, z);
      spots[name] = [px, py - up * q, px + Math.min(l * m, r * m) * q, py - t * q, px + Math.max(l * m, r * m) * q, py - b * q].map(Math.round);
    };
    spot('bollard', bol || ghost, B.x, B.z, B.k, 78, [-14, 104, 14, 0]);
    if (poleCode === 'none') spot('pole', true, poleX, poleZ[0], 1, 300, [-20, 320, 20, 280]);
    else { const wide = poleOpts.form === 'H' || poleOpts.form === 'C' || poleCode === 'double'; const o = wide && poleCode ? 62 : 0; spot('pole', poleCode || ghost, poleX, poleZ[0], 1, poleCode === 'double' ? 320 : 500, [-28 - o, narrow ? 780 : 640, 28 + o, 0]); if (spots.pole && o) spots.pole[0] += Math.round((f / poleZ[0]) * 0.62); if (spots.pole && (poleCode !== 'double' || poleOpts.form !== 'A')) spots.pole.push(1); } // 1: senkrecht, Punkt darf am Mast wandern
    spot('warn', warnCode || ghost, W1.x, W1.z, W1.k, 206, [-54, 258, 54, 150]);
    const strip3 = chev.endsWith('#');
    spot('chev', chev || ghost, 3.5, chevZ[0], narrow ? 1.5 : 1.55, 122, strip3 ? [-86, 158, 86, 84] : [-34, 164, 34, 80]);
    if (!narrow) spot('dir', c.sign || ghost, 9.3, 12.5, 1.12, 285, [-126, 372, 126, 215]);
    if (!narrow && W > 1060) spot('stop', stopText || ghost, 15.6, 15.5, 1.5, 232, [-48, 280, 48, 184]);
    spot('plate', c.plate || ghost, oncoming.x, oncoming.z, oncoming.k, 49, [-94, 152, 94, 0]);
    const ground2 = (name, on, x, z) => { if (!on) return; const [px, py] = P(x, z).map(Math.round); spots[name] = [px, py, px - 14, py - 8, px + 14, py + 8]; };
    ground2('line', centre || ghost, -1.7, low ? 4.2 : 5.6);
    ground2('edge', edge && (edge !== centre || ghost), 1.72, low ? 3.9 : 5.3);
    if (codes.length || ghost) {
      const u = Math.max(0.62, H / 560), mid = narrow ? W * 0.42 : cx, side = left ? -1 : 1;
      const hood = codes.some((k) => /^(black|white|red|blue|pickup)$/.test(k));
      const off = codes.includes('snorkel') ? [178 * side, 100] : codes.includes('trekker') ? [0, 150] : codes.includes('ant-l') && !hood ? [41 * side, 170] : (codes.includes('ant-s') || codes.includes('ant-r') || codes.includes('ant-m')) && !hood && !codes.includes('rack') ? [(codes.includes('ant-r') ? 156 : codes.includes('ant-m') ? 5 : 39 * side), 74] : [0, 34];
      if (codes[0] === 'follow') spot('car', true, 0.1, 15, 1.12, 100, [-94, 170, 94, 0]);
      else { const x = Math.max(16, Math.min(W - 16, Math.round(mid + off[0] * u))), y = Math.round(H - off[1] * u); spots.car = [x, y, x - 22, y - 8, x + 22, H]; }
    }
    if (codes.includes('rift')) { const x = Math.round(W * (left ? 0.2 : 0.72)), y = Math.round(h0 * 0.42); spots.rift = [x, y, x - 24, 0, x + 24, Math.round(h0 * 0.74)]; }
    return { svg: `<svg class="scene" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${s}</svg>`, spots, W, H, h0, cx };
  }

  window.Scene = { scene, theme, car, carView, PLANT, HOUSE, LAND };
}
