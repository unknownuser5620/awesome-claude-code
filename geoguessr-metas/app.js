// Gerüst der App: Zustand, Bereiche, Auswahlfenster und die Länderansicht mit ihren Fotos.
{
  const { REGIONS, SCRIPTS, tokens, first, desc, text, low1, south, scripts } = window.Clues;
  const { esc, typical, flag, map, fotos } = window.Art, Art = window.Art;
  const COUNTRIES = window.COUNTRIES, SPECIALS = window.SPECIALS.map((s) => ({ ...s, special: true }));
  const LANDS = [...COUNTRIES, ...SPECIALS], BY = Object.fromEntries(LANDS.map((c) => [c.id, c]));
  const byName = (a, b) => a.name.localeCompare(b.name, 'de');
  const SORTED = [...COUNTRIES].sort(byName);
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const list = (items, word = 'und') => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`);

  // ------------------------------------------------------------ Zustand: im Browser gemerkt, beim Neuladen der Seite übernommen
  const KEY = 'geo-metas-1';
  const state = { view: 'laender', id: 'no', foto: 0, marks: true, worldRegion: '', picks: { side: ['l'], plate: ['wy'], center: ['white'] }, text: '', clue: 'side', example: true, compare: ['de', 'at'], sheet: 'bollard', sheetRegion: '', quiz: { mode: 'szene', region: '', q: null, right: 0, total: 0, streak: 0, best: 0 }, ort: { region: '', spiel: null, rekord: {}, zuletzt: [] }, progress: {}, cleared: 0 };
  // Nur Werte der passenden Art übernehmen. Training und Quiz halten ihren Teil des Zustands fest, dort zählt deshalb jedes Feld einzeln
  const fits = (a, b) => b !== undefined && b !== null && (a === null ? typeof b === 'object' : typeof b === typeof a && Array.isArray(b) === Array.isArray(a));
  const merge = (data, into = state) => { for (const k of Object.keys(into)) if (data && fits(into[k], data[k])) { if (into === state && (k === 'quiz' || k === 'ort')) merge(data[k], state[k]); else into[k] = data[k]; } };
  let timer = 0;
  const App = window.App = {
    state, LANDS, COUNTRIES, SORTED, BY, REGIONS, views: {}, $, $$, esc, list, byName,
    save() { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ohne Speicher geht es auch */ } }, 200); App.sync?.(); },
  };

  // ------------------------------------------------------------ Vergleichbarkeit: Wie selten ist ein Merkmal?
  const SAME = {
    plate: (c) => [first(c.plate.f), first(c.plate.r), first(c.plate.strip).replace('eu', 'blue'), first(c.plate.shape), c.plate.mark || ''].join(),
    bollard: (c) => typical(c.bollard)[0] || '', pole: (c) => (typical(c.pole)[0] ? [typical(c.pole)[0], c.polemark || '', c.polebase || ''].join() : ''),
    line: (c) => (first(c.line?.c) || first(c.line?.e) ? [first(c.line.c), first(c.line.e), ['us', 'ca', 'pr', 'vi', 'gu', 'mp', 'as'].includes(c.id), c.id === 'ar'].join() : ''),
    warn: (c) => typical(c.warn)[0] || '', chev: (c) => (typical(c.chev)[0] || '').replace('#', ''), stop: (c) => String(c.stop || '').replace(/\S+\?/g, '').trim(), dir: (c) => typical(c.dir)[0] || '', car: (c) => typical(c.car).sort().join(' '),
  };
  const PARTS = [['plate', 'Kennzeichen'], ['bollard', 'Leitpfosten'], ['pole', 'Strommast'], ['line', 'Fahrbahnlinien'], ['dir', 'Wegweiser'], ['chev', 'Kurvenpfeil'], ['warn', 'Warnschild'], ['stop', 'Stoppschild'], ['car', 'Google-Auto']];
  App.PARTS = PARTS; App.SAME = SAME;
  App.twins = (part, c) => { const k = SAME[part](c); return k ? SORTED.filter((o) => o !== c && SAME[part](o) === k) : []; };
  App.partText = (part, c) => {
    if (part === 'line') {
      const m = text('center', c), e = text('edge', c);
      if (!m && !e) return '';
      return m === e ? `Mitte und Rand ${low1(m).replace(', durchgezogen', '')}` : [m && `Mitte ${low1(m)}`, e && `Rand ${low1(e).replace(', durchgezogen', '')}`].filter(Boolean).join(', ');
    }
    if (part === 'dir') {
      const s = scripts(c).filter((t) => !t.maybe && t.v !== 'latin').map((t) => SCRIPTS[t.v][0]);
      const color = text('dir', c);
      return [color || 'Farbe nicht gesichert', s.length ? `mit ${list(s.map((x) => (/isch$/.test(x) ? low1(x) + 'er' : x)))}${s.some((x) => /isch$/.test(x)) ? ' Schrift' : '-Schrift'}` : ''].filter(Boolean).join(', ');
    }
    const t = text(part, c);
    const d = part === 'bollard' ? desc('bollard', typical(c.bollard)[0]) : '';
    return t + (d ? `: ${d}` : '');
  };
  // Name mit Artikel, wo er im Satz nötig ist: „Es war die Schweiz“
  const ARTIKEL = { ch: 'die', nl: 'die', sk: 'die', tr: 'die', ua: 'die', mn: 'die', us: 'die', ph: 'die', do: 'die', im: 'die', fo: 'die', cx: 'die', cc: 'die', lb: 'der', gb: 'das Vereinigte Königreich', ae: 'die Vereinigten Arabischen Emirate', vi: 'die Amerikanischen Jungferninseln', mp: 'die Nördlichen Marianen' };
  App.mit = (c) => { const a = ARTIKEL[c.id]; return !a ? c.name : a.includes(' ') ? a : `${a} ${c.name}`; };
  App.es = (c) => `Es ${['nl', 'us', 'ph', 'fo', 'ae', 'vi', 'mp', 'cc'].includes(c.id) ? 'waren' : 'war'} ${App.mit(c)}`;
  // So unterscheiden sich zwei Länder: zuerst die Hinweise aus den Profilen, dann sichtbare Unterschiede an Schildern und Straße
  App.versus = (c, o) => [c.mix?.[o.id], o.mix?.[c.id], ...(o.special ? [] : PARTS.filter(([k]) => SAME[k](c) && SAME[k](o) && SAME[k](c) !== SAME[k](o)).slice(0, 3).map(([k, n]) => `${n}: ${c.name} (${low1(App.partText(k, c).split(':')[0])}), ${o.name} (${low1(App.partText(k, o).split(':')[0])}).`))].filter(Boolean);

  // ------------------------------------------------------------ Fotos im Betrachter
  // Zeigt Foto i eines Landes in einem Element; der vorige Betrachter wird abgeräumt und seine Zeichenfläche wiederverwendet
  const open = new Map();
  App.look = (host, c, i, { keep = [], height = 0, marks = true, jump = false, toggle = true, alt = `Straßenfoto aus ${c.name}` } = {}) => {
    open.get(host)?.end(); open.delete(host);
    for (const [el, b] of open) if (!el.isConnected) { b.end(); open.delete(el); }
    const f = fotos(c.id)[i];
    if (!f) { host.innerHTML = ''; return null; }
    const tags = marks ? f.marken.map((m) => ({ ...Art.stelle(c, m), ...(jump ? {} : { href: '' }) })) : [];
    const b = window.Blick(host, { foto: f, src: Art.datei(f), alt, tags, keep, height, labels: state.marks, onlabels: marks && toggle ? (on) => { state.marks = on; App.save(); } : null });
    open.set(host, b);
    return b;
  };
  App.credit = (f) => { const sv = Art.streetview(f); return `${Art.nachweis(f)}${sv ? `. <a href="${sv}" title="Öffnet die nächste Aufnahme, falls es dort eine gibt">Hier in Google Street View</a>` : ''}`; };

  // ------------------------------------------------------------ Auswahlfenster
  const dlg = $('#picker'), box = $('#picker-text'), out = $('#picker-list');
  let onPick = null, pickRegion = '', pickAll = true, pickSkip = [];
  const chips = (el, cur, all = 'Alle') => { el.innerHTML = [['', all], ...Object.entries(REGIONS)].map(([k, n]) => `<button type="button" class="chip" data-region="${k}" aria-pressed="${k === cur}">${n}</button>`).join(''); };
  App.chips = chips;
  const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  App.find = (q, pool = LANDS) => {
    const s = plain(q.trim());
    if (!s) return pool;
    const score = (c) => {
      const names = [c.name, c.alt || ''].map(plain);
      if (names.some((n) => n.startsWith(s))) return 0;
      if (names.some((n) => n.split(/[\s-]+/).some((w) => w.startsWith(s)))) return 1;
      if (c.id === s || (c.tld || '').split(' ').includes(s.startsWith('.') ? s : '.' + s)) return 1;
      if (/^\+?\d+$/.test(s) && (c.tel || '').replace(/[^\d ]/g, '').split(' ').some((t) => t && t.startsWith(s.replace('+', '')))) return 1;
      return names.some((n) => n.includes(s)) ? 2 : 9;
    };
    return pool.map((c) => [score(c), c]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || byName(a[1], b[1])).map((x) => x[1]);
  };
  function drawPicker() {
    const pool = (pickAll ? [...LANDS].sort(byName) : SORTED).filter((c) => (!pickRegion || c.region === pickRegion) && !pickSkip.includes(c.id));
    const hits = App.find(box.value, pool);
    out.innerHTML = hits.length ? hits.map((c) => `<button type="button" data-id="${c.id}">${flag(c.id)}<span>${esc(c.name)}${c.special ? ' <small>selten</small>' : ''}</span></button>`).join('') : '<p class="note">Kein Land gefunden. Prüfe die Schreibweise oder wähle „Alle“.</p>';
  }
  App.pick = ({ title = 'Land wählen', all = true, skip = [], then } = {}) => {
    onPick = then || ((id) => { location.hash = `land-${id}`; });
    pickAll = all; pickSkip = skip; pickRegion = ''; box.value = '';
    $('#picker-title').textContent = title;
    chips($('#picker-region'), ''); drawPicker();
    dlg.showModal(); out.scrollTop = 0;
    if (matchMedia('(hover:hover)').matches) box.focus();
  };
  box.addEventListener('input', drawPicker);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('button', out)?.click(); } });
  $('#picker-region').addEventListener('click', (e) => { const b = e.target.closest('[data-region]'); if (b) { pickRegion = b.dataset.region; chips($('#picker-region'), pickRegion); drawPicker(); } });
  out.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { dlg.close(); onPick(b.dataset.id); } });
  $('#picker-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('#seek').addEventListener('click', () => App.pick());

  // ------------------------------------------------------------ Länderansicht
  const SUNS = App.sun = (c) => { const m = (south(c.lat[0]) + south(c.lat[1])) / 2; return m === 1 ? 'im Süden' : m === 0 ? 'im Norden' : Math.abs(m - 0.5) < 0.14 ? 'fast senkrecht, mal im Norden, mal im Süden' : m > 0.5 ? 'meist im Süden' : 'meist im Norden'; };
  const camera = App.camera = (c) => {
    const t = tokens(c.gen).filter((x) => !x.maybe).map((x) => x.v), g = t.filter((v) => /\d/.test(v)).sort();
    return [g.length && `Generation ${list(g)}`, t.includes('small') && 'kleine Kamera', t.includes('bad') && 'teils unscharfe Bad Cam', t.includes('low') && 'niedrige Kamera'].filter(Boolean).join(', ') || 'nur vereinzelte Aufnahmen';
  };
  function facts(c) {
    const L = window.LANGS, langs = tokens(c.lang).map((t) => L[t.v]);
    const abc = [...new Set(langs.filter((l) => l.s === 'latin' || l.s === 'cyrillic').flatMap((l) => [...l.l]))].filter((ch) => /\p{L}/u.test(ch));
    const rows = [
      ['Fahrseite', first(c.side) === 'l' ? 'links' : 'rechts'],
      ['Sprachen', langs.map((l) => l.n).slice(0, 7).join(', ') + (langs.length > 7 ? ` und ${langs.length - 7} weitere` : '')],
      ['Buchstaben', abc.length ? `<span class="abc">${esc(abc.slice(0, 18).join(' '))}</span>` : ''],
      ['Schrift', scripts(c).filter((t) => !t.maybe).map((t) => SCRIPTS[t.v][0]).join(', ')],
      ['Endung', c.tld.split(' ').join(', ')], ['Vorwahl', c.tel], ['Sonne mittags', SUNS(c)], ['Landschaft', text('feat', c).replace(/ oder /g, ', ')], ['Kamera', camera(c)],
    ];
    return `<dl class="facts">${rows.filter((r) => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v.startsWith('<') ? v : esc(v)}</dd></div>`).join('')}</dl>`;
  }
  const also = (part, c) => {
    const t = App.twins(part, c);
    if (!t.length) return '<div class="also"><b>So nur hier</b></div>';
    if (t.length <= 4) return `<div class="also">Auch in ${t.map((o) => `<a href="#land-${o.id}">${flag(o.id)}${esc(o.name)}</a>`).join(', ')}</div>`;
    return `<div class="also">Genauso in ${t.length} weiteren Ländern</div>`;
  };
  // Welche Bildausschnitte zeigen welches Merkmal?
  const KEYS = { plate: ['plate'], bollard: ['bollard'], pole: ['pole', 'polemark'], line: ['line', 'edge'], dir: ['dir'], chev: ['chev'], warn: ['warn'], stop: ['stop'], car: [] };
  // Nummer des besten Ausschnitts, typische Fälle zuerst; plain: nur Ausschnitte ohne eigenen Text, also nur typische Fälle
  App.crop = (part, id, plain) => {
    const keys = part === 'line' && first(BY[id].line?.e) === 'yellow' ? ['edge', 'line'] : KEYS[part]; // Gelbe Randlinien sind das Besondere
    const all = keys.flatMap((k) => Art.nummern(id, k)), usual = all.filter((i) => !window.KACHELN[id][i][3]);
    return (plain ? usual : [...usual, ...all])[0] ?? -1;
  };
  // Zeigt ein Ausschnitt nicht den typischen Fall, steht dabei, was im Bild zu sehen ist
  App.cropNote = (id, i) => {
    const [key, , , own] = i >= 0 ? window.KACHELN[id][i] : [], what = { line: 'Mittellinie ', edge: 'Randlinie ' }[key] || '';
    const txt = (own || '').replace(/^Hier /, '').replace(/: /, ', ');
    return own ? `Im Bild: ${what ? what + low1(txt) : txt}` : '';
  };
  // Ausschnitte, auf denen man das Typische kaum sieht: verpixelte weiße Kennzeichen, Masten ohne Besonderheit. Sie stehen hinten und sind keine Quizfrage
  const DULL = { plate: 'sm kr bm bo au gu cc id', pole: 'si hu pl ec as pa co bg id do', warn: 'pa', line: 'jo' };
  App.dull = (part, id) => Boolean(DULL[part]?.split(' ').includes(id));
  let mini = null, world = null, shown = '', view = null;
  const roomy = matchMedia('(min-width:901px)'), over = () => roomy.matches && fotos(state.id).length > 0, now = () => state.id + over();
  function tile({ id = '', name, txt = '', note = '', extra = '', land, i }) {
    const [, foto, spot] = window.KACHELN[land][i], here = foto >= 0;
    return `<article class="tile" ${id ? `id="teil-${id}"` : ''}>${Art.kachel(land, i, here ? { tag: 'button', name: `${name} im Foto zeigen`, more: `type="button" data-spot="${foto} ${spot}"` } : { name })}
      <h3>${esc(name)}</h3>${txt ? `<p>${esc(txt)}</p>` : ''}${note ? `<p class="note">${esc(note)}</p>` : ''}${extra}${here ? '' : `<p class="cred">Foto: ${Art.quelle(spot)}</p>`}</article>`;
  }
  function drawStage() {
    const c = BY[state.id], some = fotos(c.id).length > 0;
    if (!fotos(c.id)[state.foto]) state.foto = 0;
    $('#land-stage').classList.toggle('plain', !some);
    $('#land-spot').hidden = !over();
    view = App.look($('#land-view'), c, state.foto, { jump: true, keep: [$('#land-sign'), $('#land-spot')] });
    drawReel();
  }
  function drawReel() {
    const c = BY[state.id], F = fotos(c.id), f = F[state.foto], el = $('#land-reel');
    el.hidden = !f;
    if (!f) return;
    const marks = f.marken.map((m) => Art.stelle(c, m));
    el.innerHTML = `${F.length > 1 ? `<div class="thumbs" role="group" aria-label="Fotos aus ${esc(c.name)}">${F.map((x, i) => Art.vorschau(c.id, i, { tag: 'button', name: `Foto ${i + 1}${x.art === 'pano' ? ', Rundblick' : ''}`, more: `type="button" data-shot="${i}" aria-pressed="${i === state.foto}"`, inner: x.art === 'pano' ? '<b>360°</b>' : '' })).join('')}</div>` : ''}
      <div class="seen">${marks.length ? `<div class="chips slide" role="group" aria-label="Im Bild zeigen">${marks.map((m, i) => `<button type="button" class="chip" data-mark="${i}">${esc(m.t)}</button>`).join('')}</div>` : ''}<p class="cred">${f.art === 'pano' ? 'Rundblick, zum Umsehen ziehen. ' : ''}${App.credit(f)}</p></div>`;
    mini?.pins(F.filter((x) => x.lat !== undefined).map((x) => [x.lat, x.lng, x === f]));
  }
  // Foto und Stelle ansteuern, aus einer Kachel heraus mit Sprung nach oben
  function goto(foto, spot, up) {
    if (foto !== state.foto) { state.foto = foto; App.save(); drawStage(); }
    if (up) $('#land-stage').scrollIntoView({ block: 'start' });
    if (spot >= 0) view?.turn(spot);
  }
  function drawLand() {
    const c = BY[state.id];
    $('#land-name').textContent = c.name;
    $('#land-name').style.setProperty('--len', Math.max(...c.name.split(/[\s-]/).map((w) => w.length)));
    $('#land-flag').outerHTML = flag(c.id).replace('<i ', '<i id="land-flag" ');
    $('#land-sub').textContent = [REGIONS[c.region], c.special || c.cov === 'uncommon' ? 'nur wenige Aufnahmen' : ''].filter(Boolean).join(', ');
    const tips = c.tips.map((t) => `<li><span>${esc(t.replace(/^!/, ''))}</span></li>`).join('');
    let main;
    if (c.special) main = `<h2>Das ist bekannt</h2><ul class="tips">${tips}</ul><p class="note" style="margin-top:18px">In normalen Runden kommt dieses Gebiet praktisch nicht vor. Deshalb fehlt es im Finder und im Training.</p>`;
    else {
      const parts = PARTS.map(([k, n]) => ({ id: k, name: n, land: c.id, i: App.crop(k, c.id), txt: App.partText(k, c), rare: App.twins(k, c).length, extra: SAME[k](c) ? also(k, c) : '' })).map((p) => ({ ...p, txt: p.txt || (p.i >= 0 && window.KACHELN[c.id][p.i][3]) || '', note: p.txt ? App.cropNote(c.id, p.i) : '' })).filter((p) => p.txt).sort((a, b) => a.rare - b.rare);
      const seen = parts.filter((p) => p.i >= 0), rest = parts.filter((p) => p.i < 0);
      const more = (window.KACHELN[c.id] || []).map((k, i) => ({ land: c.id, i, name: k[0] === 'script' ? 'Schrift' : k[3], txt: k[0] === 'script' ? k[3] || list(scripts(c).filter((t) => !t.maybe).map((t) => SCRIPTS[t.v][0])) : '', key: k[0] })).filter((k, i, all) => (k.key === 'x' || k.key === 'script') && all.findIndex((o) => o.key === k.key && o.name === k.name) === i);
      main = `<h2>Daran erkennst du das Land</h2><ul class="tips">${tips}</ul>
        ${seen.length + more.length ? `<h2>Auf den Fotos</h2><div class="tiles">${[...seen.filter((p) => !App.dull(p.id, c.id)), ...more, ...seen.filter((p) => App.dull(p.id, c.id))].map(tile).join('')}</div>` : ''}
        ${rest.length ? `<h2>${seen.length + more.length ? 'Außerdem typisch' : 'Am Straßenrand'}</h2><div class="also-list">${rest.map((p) => `<div id="teil-${p.id}"><h3>${p.name}</h3><div><p>${esc(p.txt)}</p>${p.extra}</div></div>`).join('')}</div>` : ''}
        ${c.zone ? `<h2>Wo genau im Land?</h2><p class="lead" style="margin-top:14px">${esc(c.zone)}</p>` : ''}`;
    }
    $('#land-body').innerHTML = `<div class="profile"><div>${main}</div><div class="side"><div class="minimap" id="land-map"></div>${c.special ? '' : facts(c)}</div></div>`;
    // Auf breiten Schirmen liegt die Karte wie im Spiel unten rechts im Foto, sonst neben den Fakten
    const mapped = window.WORLD.boxes[c.id] || window.WORLD.points[c.id]; // Die Antarktis liegt außerhalb der Karte
    $('#land-map').hidden = over() || !mapped; $('#land-spot').innerHTML = '';
    mini = map(over() ? $('#land-spot') : $('#land-map'));
    mini.paint((id) => (id === c.id ? 'sel' : BY[id] ? 'cover' : ''));
    if (mapped) mini.country(c.id, 1.42);
    const mix = Object.entries(c.mix || {});
    $('#land-mix').hidden = !mix.length;
    $('#land-mix').innerHTML = mix.length ? `<div class="wide"><h2>Leicht zu verwechseln</h2><div class="mixes">${mix.map(([id, t]) => `<div>${Art.karte(id)}<a class="cland" href="#land-${id}">${flag(id)}<span>${esc(BY[id].name)}</span></a><p>${esc(t.replace(new RegExp(`^${BY[id].name}: `), '').replace(/^./, (x) => x.toUpperCase()))}</p><button type="button" class="ghostbtn" style="padding-inline:0" data-pair="${c.id} ${id}">Beide vergleichen</button></div>`).join('')}</div></div>` : '';
    shown = now();
  }
  function drawWorld() {
    if (!world) {
      world = map($('#world-map'), { pick: true });
      $('#world-map').classList.add('pickable');
      $('#world-map').addEventListener('click', (e) => { const id = e.target.dataset?.id; if (id && BY[id]) location.hash = `land-${id}`; });
      $('#world-region').addEventListener('click', (e) => { const b = e.target.closest('[data-region]'); if (b) { state.worldRegion = b.dataset.region; App.save(); drawWorld(); } });
    }
    chips($('#world-region'), state.worldRegion, 'Welt');
    world.paint((id) => (id === state.id ? 'sel' : !BY[id] ? 'rest' : BY[id].special ? 'rare' : 'cover'));
    world.region(state.worldRegion);
    const card = (c) => `<a class="card" href="#land-${c.id}">${Art.karte(c.id)}<span class="cland">${flag(c.id)}<span>${esc(c.name)}</span></span></a>`;
    const plain = (c) => `<a href="#land-${c.id}">${flag(c.id)}<span>${esc(c.name)}${c.special ? ' <small>selten</small>' : ''}</span></a>`;
    $('#world-list').innerHTML = Object.entries(REGIONS).filter(([k]) => !state.worldRegion || k === state.worldRegion).map(([k, n]) => {
      const all = LANDS.filter((c) => c.region === k).sort(byName), some = all.filter((c) => fotos(c.id).length), none = all.filter((c) => !fotos(c.id).length);
      return `<section><h3 class="group">${n}</h3><div class="lands">${some.map(card).join('')}</div>${none.length ? `<div class="flags">${none.map(plain).join('')}</div>` : ''}</section>`;
    }).join('');
  }
  const step = (n) => { const i = SORTED.findIndex((c) => c.id === state.id); location.hash = `land-${SORTED[(i + n + SORTED.length) % SORTED.length].id}`; };
  $('#land-prev').addEventListener('click', () => step(-1));
  $('#land-next').addEventListener('click', () => step(1));
  $('#land-pick').addEventListener('click', () => App.pick());
  $('[data-view=laender]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-shot],[data-mark],[data-spot]');
    if (!b) return;
    if (b.dataset.shot) { goto(+b.dataset.shot, -1); $(`[data-shot="${state.foto}"]`)?.focus({ preventScroll: true }); } else if (b.dataset.mark) goto(state.foto, +b.dataset.mark); else goto(...b.dataset.spot.split(' ').map(Number), true);
  });
  // Bereiche melden sich hier an: show beim Öffnen, size bei neuer Breite, key für Tasten
  App.views.laender = {
    show() { if (shown !== now()) drawLand(); drawStage(); drawWorld(); },
    size() { if (shown !== now()) { drawLand(); drawStage(); } else view?.size(); },
    key(e) { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); },
  };

  // ------------------------------------------------------------ Bereiche und Adressen
  function route(keepScroll) {
    const h = location.hash.slice(1);
    if (h.startsWith('teil-')) return; // Sprung zu einer Kachel
    const land = h.match(/^land-([a-z]{2})$/)?.[1];
    const view = land && BY[land] ? 'laender' : App.views[h] ? h : 'laender';
    if (land && BY[land]) { if (state.id !== land) state.foto = 0; state.id = land; }
    state.view = view;
    for (const s of $$('.view')) s.hidden = s.dataset.view !== view;
    for (const a of $$('.tabs a')) { if (a.getAttribute('href') === `#${view}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    App.views[view].show();
    App.save();
    if (keepScroll !== true) scrollTo({ top: 0, behavior: 'instant' });
  }
  document.addEventListener('click', (e) => {
    const pair = e.target.closest('[data-pair]');
    if (pair) { state.compare = pair.dataset.pair.split(' '); location.hash = 'vergleich'; return; }
    // Sprungmarken innerhalb der Seite, ohne die Adresse zu ändern
    const a = e.target.closest('a[href^="#teil-"],a[href="#find-out"]');
    if (a) { e.preventDefault(); $(a.getAttribute('href'))?.scrollIntoView({ block: 'start' }); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || dlg.open || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    if (e.key === '/') { e.preventDefault(); App.pick(); } else App.views[state.view].key?.(e);
  });

  App.boot = () => {
    try { merge(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* defekter oder gesperrter Speicher */ }
    const start = (data) => {
      merge(data);
      if (!BY[state.id]) state.id = 'no';
      window.claude?.hot?.snapshot(() => state);
      addEventListener('hashchange', route);
      if (!location.hash && state.view !== 'laender' && App.views[state.view] && data?.view) location.hash = state.view; else route(true);
      let width = innerWidth, wait = 0;
      const ro = new ResizeObserver(() => { if (innerWidth === width) return; width = innerWidth; clearTimeout(wait); wait = setTimeout(() => App.views[state.view].size?.(), 90); });
      ro.observe(document.body);
      document.fonts?.ready.then(() => App.views[state.view].size?.());
      App.ready?.();
    };
    if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
  };
}
