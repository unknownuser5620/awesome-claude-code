// Merkmale: deutsche Beschriftungen der Codes, Zuordnung zu Ländern, Suche und Schilder-Erkennung.
// Reine Logik ohne Seite, damit check.mjs sie auch in Node prüfen kann.
{
  const tokens = (v) => String(v ?? '').split(' ').filter(Boolean).map((t) => ({ v: t.replace(/\?$/, ''), maybe: t.endsWith('?') }));
  const first = (v) => tokens(v)[0]?.v || '';
  const uniq = (list) => { const m = new Map(); for (const t of list) if (!m.has(t.v) || (m.get(t.v).maybe && !t.maybe)) m.set(t.v, t); return [...m.values()]; };

  // ------------------------------------------------------------ Regionen und Schriften
  const REGIONS = { eu: 'Europa', af: 'Afrika', as: 'Asien', na: 'Nord- und Mittelamerika', sa: 'Südamerika', oc: 'Ozeanien' };
  const SCRIPTS = {
    latin: ['Lateinisch', 'A B C'], cyrillic: ['Kyrillisch', 'Ж Д Я'], greek: ['Griechisch', 'Ω Δ Λ'], arabic: ['Arabisch', 'ع ب م'], hebrew: ['Hebräisch', 'א ש ל'], georgian: ['Georgisch', 'ა ქ მ'],
    devanagari: ['Devanagari', 'क म ह'], bengali: ['Bengalisch', 'ক ম ঢ'], tamil: ['Tamil', 'அ க ம'], indic: ['Andere indische Schrift', 'ಕ ક ਕ'], sinhala: ['Singhalesisch', 'ක ම ශ'], tibetan: ['Tibetisch', 'ཀ མ ཐ'],
    thai: ['Thailändisch', 'ก ม ห'], lao: ['Laotisch', 'ກ ມ ຫ'], khmer: ['Khmer', 'ក ម ខ'], han: ['Chinesisch', '中 路 出'], japanese: ['Japanisch', 'あ カ 道'], hangul: ['Koreanisch', '한 국 도'],
  };
  const SCRIPT_OF = {
    rs: 'cyrillic latin', ba: 'latin cyrillic', me: 'latin cyrillic?', xk: 'latin cyrillic?', sg: 'latin han? tamil?', my: 'latin han? tamil?', cx: 'latin han?', pk: 'arabic latin', in: 'devanagari latin bengali tamil indic',
    lk: 'sinhala tamil latin', mo: 'han latin', hk: 'han latin', tn: 'arabic latin', lb: 'arabic latin', il: 'hebrew arabic latin', ps: 'arabic latin hebrew?', ge: 'georgian latin?',
  };
  const INDIC = ['gurmukhi', 'gujarati', 'telugu', 'kannada', 'malayalam'];
  const scripts = (c) => {
    if (SCRIPT_OF[c.id]) return tokens(SCRIPT_OF[c.id]);
    const found = [...new Set(tokens(c.lang).map((t) => window.LANGS[t.v]?.s).filter(Boolean))].map((s) => (INDIC.includes(s) ? 'indic' : s));
    const other = found.filter((s) => s !== 'latin');
    return tokens(other.length ? other.join(' ') + ' latin?' : 'latin');
  };

  // Farben vorn/hinten zu einem Wert zusammenziehen
  const PLATE = { white: 'ww', yellow: 'yy', black: 'kk', blue: 'bb', red: 'rr', grey: 'ww' };
  function plateColor(c) {
    const f = tokens(c.plate.f), r = tokens(c.plate.r);
    if (f[0]?.v === 'none') return [{ v: 'nofront', maybe: false }];
    const out = [];
    for (const a of f) for (const b of r) {
      if (a.v === b.v) { if (PLATE[a.v]) out.push({ v: PLATE[a.v], maybe: a.maybe || b.maybe }); } else if (a.v === 'white' && b.v === 'yellow' && !f.some((x) => x.v === 'yellow') && !a.maybe) out.push({ v: 'wy', maybe: b.maybe });
    }
    return uniq(out);
  }
  const STRIP = { eu: 'left', blue: 'left', blue2: 'both left?', red: 'red', maroon: 'red', top: 'top', yellowR: 'gold', none: 'none' };
  const strip = (c) => uniq(tokens(c.plate.strip).flatMap((t) => tokens(STRIP[t.v] || '').map((s) => ({ v: s.v, maybe: s.maybe || t.maybe }))));

  // Anteil des Jahres, in dem die Sonne mittags im Süden steht (0 bis 1)
  const south = (lat) => (lat >= 23.44 ? 1 : lat <= -23.44 ? 0 : 0.5 + Math.asin(lat / 23.44) / Math.PI);
  function sun(c) {
    const [a, b] = c.lat, out = [];
    const hi = south(b), lo = south(a);
    if (hi > 0) out.push({ v: 's', maybe: (hi + lo) / 2 < 0.5 });
    if (lo < 1) out.push({ v: 'n', maybe: (hi + lo) / 2 >= 0.5 });
    if (a < 23.44 && b > -23.44) out.push({ v: 'z', maybe: Math.min(Math.abs(a), Math.abs(b)) > 14 && a * b > 0 });
    return out;
  }
  const single = (v) => uniq(tokens(v).map((t) => ({ v: t.v.replace('#', ''), maybe: t.maybe })));
  const stopWords = (v) => uniq(String(v || '').split('|').flatMap((p, i) => tokens(p).map((t) => ({ v: t.v, maybe: t.maybe || (i > 0 && t.v !== 'STOP') }))));

  // ------------------------------------------------------------ Merkmale
  // o: Wert → [kurz, Beschreibung]; of: Werte eines Landes; kind: 'or' (Standard), 'and' (jede Auswahl zählt einzeln)
  // soft: schließt nie aus; strict: fehlende Angabe heißt „gibt es dort nicht“
  const CLUES = [
    { id: 'side', name: 'Fahrseite', q: 'Auf welcher Seite fahren die Autos?', of: (c) => tokens(c.side),
      o: { r: ['Rechts', 'Gegenverkehr kommt links entgegen'], l: ['Links', 'Gegenverkehr kommt rechts entgegen'] } },
    { id: 'script', name: 'Schrift', q: 'Welche Schrift steht auf den Schildern?', of: scripts,
      o: Object.fromEntries(Object.entries(SCRIPTS).map(([k, [n, s]]) => [k, [n, s]])) },
    { id: 'plate', name: 'Kennzeichenfarbe', q: 'Welche Farbe haben die Kennzeichen?', tip: 'Street View verpixelt die Schrift, die Farbe bleibt aber erkennbar.', of: plateColor,
      o: { ww: ['Vorn und hinten weiß', ''], wy: ['Vorn weiß, hinten gelb', ''], yy: ['Vorn und hinten gelb', ''], kk: ['Schwarz', 'helle Schrift auf Schwarz'], bb: ['Blau', 'helle Schrift auf Blau'], rr: ['Rot', 'helle Schrift auf Rot'], nofront: ['Vorn kein Kennzeichen', 'nur hinten eins'] } },
    { id: 'strip', name: 'Kennzeichenstreifen', q: 'Hat das Kennzeichen einen farbigen Streifen?', of: strip,
      o: { left: ['Blauer Streifen links', 'EU-Feld oder Landesfeld'], both: ['Blaue Streifen links und rechts', ''], none: ['Kein Streifen', ''], top: ['Blauer Balken oben', 'Mercosur-Kennzeichen'], red: ['Roter Streifen links', ''], gold: ['Gelber Streifen rechts', ''] } },
    { id: 'shape', name: 'Kennzeichenform', q: 'Wie sind die Kennzeichen geschnitten?', of: (c) => tokens(c.plate.shape),
      o: { long: ['Lang und schmal', 'wie in Europa'], mid: ['Dazwischen', 'etwa doppelt so breit wie hoch, größere Höhe'], short: ['Kurz und hoch', 'wie in Amerika'] } },
    { id: 'center', name: 'Mittellinie', q: 'Welche Farbe hat die Mittellinie?', of: (c) => tokens(c.line?.c),
      o: { white: ['Weiß', ''], yellow: ['Gelb', ''], green: ['Grüner Streifen', 'zwischen zwei weißen Linien'] } },
    { id: 'edge', name: 'Randlinie', q: 'Wie sieht die Linie am Fahrbahnrand aus?', of: (c) => tokens(c.line?.e),
      o: { white: ['Weiß, durchgezogen', ''], yellow: ['Gelb', ''], dashed: ['Weiß, gestrichelt', ''] } },
    { id: 'bollard', name: 'Leitpfosten', q: 'Welcher Leitpfosten steht am Rand?', tip: 'Mehrere ähnliche antippen, wenn du nicht sicher bist.', of: (c) => tokens(c.bollard),
      o: {
        de: ['Schräges schwarzes Band', 'heller Streifen vorn, zwei Punkte hinten'], es: ['Schwarzes Band, gelb', 'gelber Reflektor im schrägen Band'], pt: ['Schwarzes Band, orange', 'oranger Reflektor im schrägen Band'], se: ['Schwarzes Band, hell', 'schmaler heller Reflektor, oben abgeschrägt'], no: ['Sehr schmal', 'dünner Pfosten mit schwarzem Band'],
        baltic: ['Schwarzes Band, blass', 'blasser Reflektor vorn, zwei Punkte hinten'], lt: ['Band mit orangem Feld', 'schwarzes Band, oranger Reflektor'], cz: ['Zwei orange Felder', 'übereinander im schwarzen Band'], hr: ['Schwarzes Band, rot', 'roter Reflektor vorn, heller hinten'], ru: ['Schwarzes Band, dunkelrot', 'dunkelroter Reflektor, Band stark geneigt'], kr: ['Weißes Feld, gelber Punkt', 'im schwarzen Band'],
        at: ['Schwarze Kappe', 'schmaler dunkelroter Reflektor darin'], it: ['Schwarze Spitze', 'kleiner roter Reflektor, oben keilförmig'], gb: ['Rot in schwarzem Kopf', 'schwarzer Fuß, gerade Oberkante'], ch: ['Rund mit schwarzem Band', 'heller Reflektor darin'], pl: ['Schräges rotes Band', ''],
        nl: ['Rotes Feld oben', 'schlanker weißer Pfosten'], tr: ['Rotes Rechteck', 'weißer Pfosten ohne Band'], au: ['Rotes Rechteck ganz oben', 'schmaler weißer Pfosten'], co: ['Dünn, kleines rotes Feld', ''], nz: ['Rotes Band rundum', 'schmaler Pfosten, oben rund'], fr: ['Dick und rund, roter Ring', ''], mc: ['Zwei rote Ringe', 'schlanker, oben rund'], ec: ['Zwei schmale rote Ringe', 'dicker, oben rund'],
        qa: ['Dünn mit roter Spitze', ''], bd: ['Rot-weiß geringelt', ''], kh: ['Betonklotz, blassrot', 'verwitterte rote Kappe'], vn: ['Kleiner Stein, rote Spitze', ''], th: ['Rund mit schwarzem Fuß', 'kleiner roter Reflektor oben'], mx: ['Weiß mit schwarzem Fuß', 'heller Reflektor oben'],
        la: ['Kurz, schwarz-weiß geringelt', 'dicker Betonpfosten, oben weiß'], my: ['Dünn, schwarz-weiß geringelt', 'roter Reflektor im weißen Kopf'], ad: ['Grün-weiß geringelt', ''], bw: ['Weiße Pyramide', 'niedriger Betonstein'], uy: ['Flach mit gelbem Feld', ''], dk: ['Orange Kappe', 'gelber Reflektor darunter'], be: ['Kleines oranges Feld', 'schlichter weißer Pfosten'], is: ['Gelber Pfosten', 'heller Streifen oben'], fo: ['Kurz und gelb', 'rote Spitze'], jp: ['Orange Scheibe', 'auf dünner weißer Stange'],
      } },
    { id: 'pole', name: 'Strommast', q: 'Wie sehen die Strommasten aus?', of: (c) => uniq([...tokens(c.pole), ...tokens(c.polemark).map((t) => ({ ...t, v: 'm-' + t.v })), ...tokens(c.polebase).map((t) => ({ ...t, v: 'b-' + t.v }))]),
      o: {
        wood: ['Holzmast', ''], round: ['Runder Betonmast', ''], square: ['Eckiger Betonmast', ''], holed: ['Betonmast mit Löchern', ''], stepped: ['Betonmast mit Kerben', 'wie Leitersprossen'], octagonal: ['Achteckiger Betonmast', ''], metal: ['Metallmast', ''], lattice: ['Gittermast', ''], double: ['Doppel- oder A-Mast', ''], none: ['Kaum Freileitungen', 'Kabel liegen im Boden'],
        'm-stripes': ['Gelb-schwarz gestreift', 'unten am Mast'], 'm-yellow': ['Gelbe Markierung', 'auf Augenhöhe oder an der Seite'], 'm-transformer': ['Graue Tonnen am Mast', 'Transformatoren'], 'm-cables': ['Kabelgewirr', 'dicke Bündel an jedem Mast'], 'm-pointed': ['Spitz zulaufend', 'schmaler Betonmast'],
        'b-white': ['Fuß weiß gestrichen', ''], 'b-blue': ['Fuß blau gestrichen', ''], 'b-whiteblue': ['Fuß weiß-blau', ''], 'b-red': ['Fuß rot gestrichen', ''], 'b-yellow': ['Fuß gelb gestrichen', ''], 'b-dark': ['Fuß schwarz gestrichen', ''], 'b-concrete': ['Holzmast auf Betonfuß', ''],
      } },
    { id: 'warn', name: 'Warnschild', q: 'Welche Form haben die Warnschilder?', of: (c) => tokens(c.warn),
      o: { tw: ['Rotes Dreieck, innen weiß', ''], ty: ['Rotes Dreieck, innen gelb', ''], dy: ['Gelbe Raute', ''], cn: ['Gelbes Dreieck, schwarzer Rand', ''] } },
    { id: 'chev', name: 'Kurvenpfeil', q: 'Welche Farben haben die Pfeile in Kurven?', of: (c) => single(c.chev),
      o: { yk: ['Schwarz auf Gelb', ''], ky: ['Gelb auf Schwarz', ''], wr: ['Rot auf Weiß', ''], rw: ['Weiß auf Rot', ''], kw: ['Weiß auf Schwarz', ''], wk: ['Schwarz auf Weiß', ''], yr: ['Rot auf Gelb', ''], ry: ['Gelb auf Rot', ''], bw: ['Weiß auf Blau', ''], by: ['Gelb auf Blau', ''] } },
    { id: 'stop', name: 'Stoppschild', q: 'Was steht auf dem Stoppschild?', of: (c) => stopWords(c.stop),
      o: { STOP: ['STOP', ''], PARE: ['PARE', ''], ALTO: ['ALTO', ''], DUR: ['DUR', ''], 'ARRÊT': ['ARRÊT', ''], BERHENTI: ['BERHENTI', ''], 'ЗОГС': ['ЗОГС', ''], 'قف': ['قف', 'arabisch'], '停': ['停', 'chinesisch'], '止まれ': ['止まれ', 'rotes Dreieck mit Spitze unten'], '정지': ['정지', 'koreanisch'], 'หยุด': ['หยุด', 'thailändisch'], 'ຢຸດ': ['ຢຸດ', 'laotisch'], 'ឈប់': ['ឈប់', 'Khmer'], 'නවතින්න': ['නවතින්න', 'singhalesisch'], hand: ['Offene Hand', 'ohne Text'], '-': ['Leeres rotes Achteck', 'ohne Text'] } },
    { id: 'dir', name: 'Wegweiser', q: 'Welche Farbe haben die Wegweiser auf Landstraßen?', tip: 'Gemeint sind Hauptstraßen außerorts, nicht die Autobahn.', of: (c) => tokens(c.dir),
      o: { green: ['Grün', ''], blue: ['Blau', ''], yellow: ['Gelb', ''], white: ['Weiß', ''], whitered: ['Weiß mit roter Schrift', ''] } },
    { id: 'car', name: 'Google-Auto', q: 'Was siehst du vom Google-Auto?', strict: true, tip: 'Unten im Bild und beim Blick nach hinten nachsehen.', of: (c) => tokens(c.car),
      o: {
        'ant-s': ['Kurze Antenne', ''], 'ant-l': ['Lange Antenne', 'oft mit heller Spitze'], 'ant-m': ['Antenne in der Mitte', 'auf einem Pickup'], 'ant-r': ['Antenne vorn rechts', ''], rack: ['Dachträger', ''], tape: ['Schwarzes Klebeband', 'an Antenne oder Dachträger'], snorkel: ['Schnorchel', 'schwarzes Rohr vorn an der Seite'], bar: ['Schwarzer Bügel vorn', ''],
        white: ['Weißes Auto', ''], black: ['Schwarzes Auto', ''], red: ['Rotes Auto', ''], blue: ['Blaues Auto', ''], pickup: ['Pickup', 'Ladefläche oder kantige Haube'], tent: ['Zelte und Gepäck', 'auf dem Dach'], follow: ['Begleitfahrzeug', 'fährt voraus oder hinterher'],
        low: ['Niedrige Kamera', 'Mauern und Autos wirken höher'], smudge: ['Großer grauer Fleck', 'unter der Kamera'], blur: ['Breiter Unschärfestreifen', 'unter dem Auto'], rift: ['Riss im Himmel', 'versetzte Bildkanten am Himmel'], trekker: ['Schatten einer Person', 'zu Fuß aufgenommen'], atv: ['Lenker eines Quads', ''], boat: ['Vom Boot aus', ''],
      } },
    { id: 'gen', name: 'Kamera', q: 'Wie gut ist das Bild?', soft: true, of: (c) => tokens(c.gen),
      o: { 1: ['Generation 1', 'sehr unscharf, blasse Farben'], 2: ['Generation 2', 'unscharf, heller Ring um die Sonne'], 3: ['Generation 3', 'scharf, etwas blass'], 4: ['Generation 4', 'sehr scharf, kräftige Farben'], small: ['Kleine Kamera', 'neuere Bilder, Autodach meist ausgeblendet'], bad: ['Bad Cam', 'neu, aber unscharf und dunkel'], low: ['Niedrige Kamera', 'tiefer Blickwinkel'] } },
    { id: 'feat', name: 'Landschaft', q: 'Was prägt die Umgebung?', kind: 'and', soft: true, tip: 'Landschaft ist nur ein grober Hinweis. Sie sortiert die Liste, schließt aber kein Land aus.', of: (c) => tokens(c.feat),
      o: { flat: ['Flach', ''], hills: ['Hügel', ''], mountains: ['Berge', ''], coast: ['Küste', ''], forest: ['Dichter Wald', ''], treeless: ['Fast keine Bäume', ''], tropic: ['Tropisch grün', ''], palms: ['Viele Palmen', ''], med: ['Mittelmeer', 'Oliven, Zypressen, trockene Hänge'], savanna: ['Savanne', ''], steppe: ['Steppe', ''], desert: ['Wüste', ''], redsoil: ['Rote Erde', ''], rice: ['Reisfelder', ''], volcanic: ['Vulkane', ''], snow: ['Schnee', ''], city: ['Viel Stadt', 'dichte Bebauung'] } },
    { id: 'sun', name: 'Sonne', q: 'Wo steht die Sonne mittags?', tip: 'Kompass drehen: Zeigt er nach Süden, wenn du zur Sonne schaust, bist du auf der Nordhalbkugel.', of: sun,
      o: { s: ['Im Süden', 'Nordhalbkugel'], n: ['Im Norden', 'Südhalbkugel'], z: ['Fast senkrecht', 'nahe am Äquator'] } },
    { id: 'region', name: 'Region', q: 'Weißt du den Kontinent schon?', of: (c) => [{ v: c.region, maybe: false }], o: Object.fromEntries(Object.entries(REGIONS).map(([k, n]) => [k, [n, '']])) },
  ];
  const BY_ID = Object.fromEntries(CLUES.map((c) => [c.id, c]));
  const label = (id, v) => BY_ID[id]?.o[v]?.[0] || v;
  const desc = (id, v) => BY_ID[id]?.o[v]?.[1] || '';

  // ------------------------------------------------------------ Texte je Land
  const MARKS = {
    dots: 'zwei runde Plaketten in der Mitte', crest: 'kleines Wappen in der Mitte', crestL: 'Wappen links', crest2: 'zwei Wappen hinten', redborder: 'dünner roter Rand', greenborder: 'grüner Rand', redlines: 'dünne rote Linien oben und unten', arab: 'arabische Schrift und Ziffern', motif: 'buntes Motiv, Name oben', diamond: 'Rautenwappen links',
    sticker: 'runder Aufkleber', checker: 'rot-weißes Schachbrettwappen', redbox: 'kleines rotes Feld', ruflag: 'Region mit Flagge rechts', kzflag: 'Flagge links, Region rechts', hat: 'Umriss eines Strohhuts', scenery: 'blasses Landschaftsbild', greenmap: 'blasse grüne Landkarte', redsymbol: 'rotes Symbol links', ind: 'kleines IND links', ps: 'grüne Schrift', crflag: 'kleine Flagge', dubai: 'in Dubai mit Schriftzug „Dubai“', halfyellow: 'gelbes Feld', houses: 'bunte Häuserzeile',
  };
  // Adjektive am Anfang klein, Hauptwörter bleiben groß
  const NOUN = /^(Fuß|Holz|Beton|Metall|Gitter|Doppel|Kabel|Generation|Antenne|Dach|Schnorchel|Pickup|Zelte|Begleit|Riss|Schatten|Lenker|Bad Cam|Vulkane|Berge|Hügel|Küste|Savanne|Steppe|Wüste|Reis|Schnee|Mittelmeer)/;
  const low1 = (s) => (NOUN.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
  const join = (list, word = 'oder') => list.map((s, i) => (i && !/^[A-ZÄÖÜ]{3,}$/.test(s) ? low1(s) : s)).join(` ${word} `);
  function plateText(c) {
    const col = plateColor(c), out = [];
    const words = { ww: 'weiß', wy: 'vorn weiß, hinten gelb', yy: 'gelb', kk: 'schwarz mit heller Schrift', bb: 'blau mit heller Schrift', rr: 'rot mit heller Schrift', nofront: 'nur hinten' };
    const typical = col.filter((t) => !t.maybe).map((t) => words[t.v]), rare = col.filter((t) => t.maybe).map((t) => words[t.v]);
    out.push(typical.join(' oder ') + (rare.length ? `, teils ${rare.join(' oder ')}` : ''));
    const st = strip(c).filter((t) => !t.maybe && t.v !== 'none').map((t) => (c.plate.strip.includes('maroon') ? 'weinroter Streifen links' : low1(label('strip', t.v))));
    if (st.length) out.push(st.join(' und '));
    for (const m of (c.plate.mark || '').split(' ')) if (MARKS[m]) out.push(MARKS[m]);
    return out.join(', ');
  }
  // Kurztext eines Merkmals, z. B. „Holzmast oder Metallmast“
  function text(id, c) {
    if (id === 'plate') return plateText(c);
    const clue = BY_ID[id], list = clue.of(c).filter((t) => clue.o[t.v]);
    const yes = list.filter((t) => !t.maybe).map((t) => t.v), may = list.filter((t) => t.maybe).map((t) => t.v);
    const w = (v) => label(id, v);
    if (id === 'pole') {
      const base = yes.filter((v) => !/^[mb]-/.test(v) && v !== 'none').map(w), extra = yes.filter((v) => /^[mb]-/.test(v) || v === 'none').map((v) => low1(w(v)));
      return [join(base), ...extra].filter(Boolean).join(', ') + (may.length ? `, seltener ${may.map((v) => low1(w(v))).join(' oder ')}` : '');
    }
    if (id === 'car') return [...yes.map((v, i) => (i ? low1(w(v)) : w(v))), ...may.map((v) => `manchmal ${low1(w(v))}`)].join(', ');
    return join(yes.map(w), id === 'stop' && String(c.stop).includes('|') ? 'und' : 'oder') + (may.length ? `${yes.length ? ', ' : ''}teils ${may.map((v) => (id === 'stop' ? w(v) : low1(w(v)))).join(' oder ')}` : '');
  }

  // ------------------------------------------------------------ Suche im Finder
  // Bewertung eines Landes für ein Merkmal: 2 typisch, 1 möglich, 0.5 unbekannt, 0 passt nicht
  function match(clue, values, c) {
    const list = clue.of(c);
    if (!list.length) return clue.strict ? 0 : 0.5;
    let best = 0;
    for (const v of values) { const t = list.find((x) => x.v === v); if (t) best = Math.max(best, t.maybe ? 1 : 2); }
    return best;
  }
  // picks: { Merkmal: [Werte] }, words: Ergebnis von detect()
  function search(picks, words, list = window.COUNTRIES) {
    const asked = [];
    for (const clue of CLUES) {
      const v = picks[clue.id];
      if (!v?.length) continue;
      if (clue.kind === 'and') v.forEach((x) => asked.push({ clue, values: [x] })); else asked.push({ clue, values: v });
    }
    const hasWords = words && words.hits.length > 0;
    return list.map((c) => {
      let score = 0, max = 0;
      const off = [], maybe = [], unknown = [];
      for (const { clue, values } of asked) {
        const m = match(clue, values, c), k = clue.soft ? 0.4 : 1;
        score += m * k; max += 2 * k;
        if (m === 0 && !clue.soft) off.push(clue.id); else if (m === 1) maybe.push(clue.id); else if (m === 0.5) unknown.push(clue.id);
      }
      if (hasWords) { const m = words.score(c); score += m * 1.5; max += 3; if (m === 0) off.push('text'); }
      return { c, off, maybe, unknown, score: max ? score / max : 1 };
    }).sort((a, b) => a.off.length - b.off.length || b.score - a.score || a.c.name.localeCompare(b.c.name, 'de'));
  }
  // Welches offene Merkmal teilt die verbliebenen Länder am besten auf?
  function suggest(picks, rest) {
    if (rest.length < 3) return [];
    return CLUES.filter((k) => !picks[k.id]?.length && !['gen', 'feat', 'region', 'car', 'sun'].includes(k.id)).map((clue) => {
      const n = {}; let known = 0;
      for (const { c } of rest) { const t = clue.of(c)[0]; if (t) { n[t.v] = (n[t.v] || 0) + 1; known++; } }
      const h = Object.values(n).reduce((s, x) => s - (x / known) * Math.log2(x / known), 0);
      return { clue, gain: (h * known) / rest.length };
    }).filter((x) => x.gain > 0.15).sort((a, b) => b.gain - a.gain).slice(0, 3);
  }

  // ------------------------------------------------------------ Wörter und Buchstaben vom Schild
  const RANGES = [
    ['greek', /[\u0370-\u03ff\u1f00-\u1fff]/], ['cyrillic', /[\u0400-\u052f]/], ['hebrew', /[\u0590-\u05ff]/], ['arabic', /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/], ['devanagari', /[\u0900-\u097f]/], ['bengali', /[\u0980-\u09ff]/], ['gurmukhi', /[\u0a00-\u0a7f]/], ['gujarati', /[\u0a80-\u0aff]/],
    ['tamil', /[\u0b80-\u0bff]/], ['telugu', /[\u0c00-\u0c7f]/], ['kannada', /[\u0c80-\u0cff]/], ['malayalam', /[\u0d00-\u0d7f]/], ['sinhala', /[\u0d80-\u0dff]/], ['thai', /[\u0e00-\u0e7f]/], ['lao', /[\u0e80-\u0eff]/], ['tibetan', /[\u0f00-\u0fff]/], ['georgian', /[\u10a0-\u10ff\u1c90-\u1cbf]/], ['khmer', /[\u1780-\u17ff]/],
    ['hangul', /[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/], ['japanese', /[\u3040-\u30ff]/], ['han', /[\u3400-\u9fff]/],
  ];
  // Zeichen, die es nur in der vereinfachten oder nur in der traditionellen Schreibung gibt
  const SIMPLE = /[车门东马鸟长见贝风飞广龙这国学号线园区银医药乡镇码头书买卖]/, TRAD = /[車門東馬鳥長見貝風飛廣龍這國學號線園區銀醫藥鄉鎮碼頭書買賣]/;
  const NOT_JA = /[车门东马鸟长见贝风飞广龙这线园银药乡镇码头书买卖廣這國學號區醫藥鄉碼賣]/; // in Japan so nicht üblich
  const plain = (s) => s.normalize('NFC').toLowerCase();
  const scriptName = (k) => { const n = SCRIPTS[k]?.[0]; return !n ? 'indische Schrift' : /isch$/.test(n) ? `${n.toLowerCase()}e Schrift` : `${n}-Schrift`; };
  function detect(raw) {
    const s = plain(String(raw || '').trim());
    const res = { text: s, langs: [], hits: [], why: '', score: () => 0 };
    if (!s) return res;
    // Internet-Endung oder Vorwahl
    const tld = s.match(/(?:^|[\s\w])(\.[a-z]{2,3})(?=$|[\s/,;])/)?.[1], tel = s.match(/(?:\+|^00)\s?(\d[\d ]{0,6})/)?.[1]?.replace(/ /g, '');
    if (tld || tel) {
      const fits = (c) => (tld && c.tld.split(' ').includes(tld)) || (tel && c.tel.split(/[ /,]+/).some((t) => { const n = t.replace(/\D/g, ''); return n && (tel.startsWith(n) || (n.startsWith(tel) && tel.length > 1)); }));
      const hits = window.COUNTRIES.filter(fits);
      if (hits.length) return { ...res, hits: hits.map((c) => c.id), why: tld ? `Internet-Endung ${tld}` : `Vorwahl +${tel}`, score: (c) => (hits.includes(c) ? 2 : 0) };
    }
    const L = window.LANGS, found = new Map();
    const add = (id, pts, why) => { const f = found.get(id) || { id, pts: 0, why: new Set() }; f.pts += pts; f.why.add(why); found.set(id, f); };
    const used = RANGES.filter(([, re]) => re.test(s)).map(([k]) => k);
    let script = used.includes('japanese') ? 'japanese' : used.includes('hangul') ? 'hangul' : used[0] || 'latin';
    const of = (id) => (script === 'japanese' ? id === 'ja' : L[id].s === script);
    const letters = [...new Set([...s].filter((ch) => /\p{L}|\p{M}/u.test(ch) && !/[a-z]/.test(ch)))];
    const list = Object.keys(L).filter(of);
    // Wörter
    const words = s.split(/[^\p{L}\p{M}'’-]+/u).filter(Boolean);
    for (const id of list) for (const w of L[id].w.split(' ').filter(Boolean)) {
      const k = plain(w.replace(/^-|-$/g, ''));
      const hit = words.some((x) => (w.startsWith('-') ? x.endsWith(k) && x.length >= k.length : w.endsWith('-') ? x.startsWith(k) : x === k)) || (k.includes('·') && s.includes(k.replaceAll('·', ' '))) || (script !== 'latin' && script !== 'cyrillic' && script !== 'greek' && k.length > 1 && s.includes(k));
      if (hit) add(id, w.length > 5 ? 4 : 3, `„${w.replaceAll('·', ' ')}“`);
    }
    // Sonderzeichen: Eine Sprache bleibt im Rennen, wenn sie alle Zeichen kennt
    if (['latin', 'cyrillic', 'arabic'].includes(script) && letters.length) {
      const base = script === 'cyrillic' ? /[абвгдежзийклмнопрстуфхцчшщьюя]/ : script === 'arabic' ? /[ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىيًٌٍَُِّْ]/ : /[a-z]/;
      const special = letters.filter((ch) => !base.test(ch));
      if (special.length) {
        const all = list.filter((id) => special.every((ch) => plain(L[id].l).includes(ch)));
        if (all.length) all.forEach((id) => add(id, 2 + 2 / all.length, special.join(' ')));
        else if (!found.size) { let best = 0; const n = list.map((id) => [id, special.filter((ch) => plain(L[id].l).includes(ch)).length]); best = Math.max(...n.map((x) => x[1])); if (best) n.filter((x) => x[1] === best).forEach(([id]) => add(id, 1, special.filter((ch) => plain(L[id].l).includes(ch)).join(' '))); }
        // Wörter ohne passende Sonderzeichen sind schwächer
        for (const [id, f] of found) if (!special.every((ch) => plain(L[id].l).includes(ch))) f.pts -= 1.5;
      } else if (!found.size && script !== 'latin') list.forEach((id) => add(id, 1, scriptName(script)));
    } else if (!found.size && script !== 'latin') {
      let ids = list;
      if (script === 'han') { const a = SIMPLE.test(s), b = TRAD.test(s); if (a !== b) ids = list.filter((id) => id === (a ? 'zh-Hans' : 'zh-Hant')); if (!NOT_JA.test(s)) ids = [...ids, 'ja']; }
      ids.forEach((id) => add(id, 1, scriptName(script)));
    }
    let hits = [...found.values()].sort((a, b) => b.pts - a.pts);
    if (hits.length) { const top = hits[0].pts; hits = hits.filter((h) => h.pts >= top - 1.2); }
    if (!hits.length) return res;
    const set = new Set(hits.map((h) => h.id));
    const usedIn = (c) => tokens(c.lang).some((t) => set.has(t.v));
    return { ...res, langs: hits.map((h) => h.id), hits: window.COUNTRIES.filter(usedIn).map((c) => c.id), why: [...hits[0].why].join(', '), score: (c) => (usedIn(c) ? 2 : 0) };
  }

  window.Clues = { CLUES, BY_ID, REGIONS, SCRIPTS, MARKS, tokens, first, label, desc, text, low1, plateText, plateColor, strip, scripts, sun, south, match, search, suggest, detect };
}
