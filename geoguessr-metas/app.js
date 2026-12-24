// Gerüst der App: Zustand, Bereiche, Auswahlfenster, beschriftete Szene und die Länderansicht.
{
  const { esc, first } = window.Parts;
  const { REGIONS, SCRIPTS, tokens, label, desc, text, low1, south, scripts } = window.Clues;
  const { flag, map, country, typical } = window.Art;
  const COUNTRIES = window.COUNTRIES, SPECIALS = window.SPECIALS.map((s) => ({ ...s, special: true }));
  const LANDS = [...COUNTRIES, ...SPECIALS], BY = Object.fromEntries(LANDS.map((c) => [c.id, c]));
  const byName = (a, b) => a.name.localeCompare(b.name, 'de');
  const SORTED = [...COUNTRIES].sort(byName);
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const link = (id, more = '') => `<a href="#land-${id}">${flag(id)}<span>${esc(BY[id].name)}${more}</span></a>`;
  const list = (items, word = 'und') => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`);

  // ------------------------------------------------------------ Zustand: im Browser gemerkt, beim Neuladen der Seite übernommen
  const KEY = 'geo-metas-1';
  const state = { view: 'laender', id: 'no', worldRegion: '', picks: { side: ['l'], plate: ['wy'], center: ['white'] }, text: '', clue: 'side', example: true, compare: ['de', 'at'], sheet: 'bollard', sheetRegion: '', quiz: { mode: 'szene', region: '', q: null, right: 0, total: 0, streak: 0, best: 0 }, progress: {}, cleared: 0 };
  const merge = (data) => { for (const k of Object.keys(state)) if (data && data[k] !== undefined && data[k] !== null && typeof data[k] === typeof state[k]) state[k] = data[k]; };
  let timer = 0;
  const App = window.App = {
    state, LANDS, COUNTRIES, SORTED, BY, REGIONS, views: {}, $, $$, esc, link, list, byName,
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

  // ------------------------------------------------------------ Szene mit Beschriftungen, die sich nicht überdecken
  // tags: [{ key, t, d, cls, href, act }]; keep: Element, das frei bleiben muss
  App.stage = (el, c, { tags = [], keep = null, height = 0, ghost = false, hide = false } = {}) => {
    const W = el.clientWidth;
    if (!W) return null;
    const H = height || (W < 700 ? Math.round(Math.min(420, Math.max(330, W * 0.98))) : Math.round(Math.min(610, Math.max(440, W * 0.41))));
    const r = window.Scene.scene(c, { W, H, ghost, hide });
    el.style.height = `${H}px`;
    el.classList.toggle('short', W < 860);
    const use = tags.filter((t) => r.spots[t.key]);
    el.innerHTML = r.svg + (use.length ? `<svg class="leads" aria-hidden="true"></svg><div class="tags">${use.map((t) => `<${t.act ? 'button type="button"' : t.href ? 'a' : 'div'} class="tag ${t.cls || ''}" ${t.href ? `href="${t.href}"` : ''} ${t.act ? `data-act="${t.act}"` : ''}>${esc(t.t)}${t.d ? `<small>${esc(t.d)}</small>` : ''}</${t.act ? 'button' : t.href ? 'a' : 'div'}>`).join('')}</div>` : '');
    if (use.length) layout(el, use, r, keep);
    return r;
  };
  function layout(el, use, r, keep) {
    const fixed = [], base = el.getBoundingClientRect(), k = keep?.getBoundingClientRect();
    if (keep && getComputedStyle(keep).position === 'absolute') fixed.push([k.left - base.left - 8, k.top - base.top - 20, k.right - base.left + 8, k.bottom - base.top + 8]);
    $('.leads', el).innerHTML = window.Labels.place($$('.tag', el), use.map((t) => t.key), r.spots, { W: r.W, H: r.H, fixed });
  }
  // Beschriftungen für ein Land
  App.tagsOf = (c, href = true) => {
    const out = [], add = (key, t, d, part) => out.push({ key, t, d: d === t ? '' : d, href: href && part ? `#teil-${part}` : '' });
    const mark = [tokens(c.polemark).map((t) => low1(label('pole', 'm-' + t.v)))[0], tokens(c.polebase).map((t) => low1(label('pole', 'b-' + t.v)))[0]].filter(Boolean).join(', ');
    const p = typical(c.pole)[0];
    if (p) add('pole', label('pole', p), mark, 'pole');
    add('plate', 'Kennzeichen', text('plate', c), 'plate');
    const b = typical(c.bollard)[0];
    if (b) add('bollard', 'Leitpfosten', low1(label('bollard', b)), 'bollard');
    const m = first(c.line?.c), e = first(c.line?.e);
    if (m) add('line', m === e ? `Linien ${low1(label('center', m))}` : `Mittellinie ${typical(c.line.c).map((v) => low1(label('center', v))).join(' und ')}`, '', 'line');
    if (e && e !== m) add('edge', `Randlinie ${e === 'dashed' ? 'gestrichelt' : low1(label('edge', e)).replace(', durchgezogen', '')}`, '', 'line');
    const w = typical(c.warn)[0];
    if (w) add('warn', 'Warnschild', low1(label('warn', w)), 'warn');
    const v = typical(c.chev)[0];
    if (v) add('chev', 'Kurvenpfeil', label('chev', v.replace('#', '')), 'chev');
    const sc = scripts(c).filter((t) => !t.maybe && t.v !== 'latin').map((t) => SCRIPTS[t.v][0]);
    const d = typical(c.dir)[0];
    if (d || sc.length) add('dir', 'Wegweiser', [d && low1(label('dir', d)), sc.length && `Schrift: ${list(sc.slice(0, 2))}`].filter(Boolean).join(', '), 'dir');
    if (c.stop && first(c.stop) !== 'STOP') add('stop', 'Stoppschild', c.stop === '-' ? 'ohne Text' : c.stop === 'hand' ? 'offene Hand' : '', 'stop');
    const g = tokens(c.car).filter((t) => !t.maybe && t.v !== 'rift');
    if (g.length) add('car', 'Google-Auto', list(g.map((t) => low1(label('car', t.v)))), 'car');
    if (tokens(c.car).some((t) => t.v === 'rift' && !t.maybe)) add('rift', 'Riss im Himmel', 'Sky Rift', 'car');
    return out;
  };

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
  let mini = null, world = null, shown = '';
  function drawStage() {
    const c = BY[state.id];
    if (c.special) { $('#land-scene').innerHTML = ''; $('#land-scene').style.height = 0; } else App.stage($('#land-scene'), c, { tags: App.tagsOf(c), keep: $('#land-sign') });
    $('#land-stage').classList.toggle('plain', Boolean(c.special));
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
      const parts = PARTS.map(([k, n]) => ({ k, n, pic: country(k, c), txt: App.partText(k, c), rare: App.twins(k, c).length })).filter((p) => p.pic && p.txt).sort((a, b) => a.rare - b.rare);
      main = `<h2>Daran erkennst du das Land</h2><ul class="tips">${tips}</ul>
        <h2>Am Straßenrand</h2><div class="tiles">${parts.map((p) => `<article class="tile ${p.k === 'pole' ? 'tall' : ''}" id="teil-${p.k}">${p.pic}<h3>${p.n}</h3><p>${esc(p.txt)}</p>${also(p.k, c)}</article>`).join('')}</div>
        ${c.zone ? `<h2>Wo genau im Land?</h2><p class="lead" style="margin-top:14px">${esc(c.zone)}</p>` : ''}`;
    }
    $('#land-body').innerHTML = `<div class="profile"><div>${main}</div><div class="side"><div class="minimap" id="land-map"></div>${c.special ? '' : facts(c)}</div></div>`;
    mini = map($('#land-map'));
    mini.paint((id) => (id === c.id ? 'sel' : BY[id] ? 'cover' : ''));
    mini.country(c.id, 1.42);
    const mix = Object.entries(c.mix || {});
    $('#land-mix').hidden = !mix.length;
    $('#land-mix').innerHTML = mix.length ? `<div class="wide"><h2>Leicht zu verwechseln</h2><div class="mixes">${mix.map(([id, t]) => `<div><a class="cland" href="#land-${id}">${flag(id)}<span>${esc(BY[id].name)}</span></a><p>${esc(t.replace(new RegExp(`^${BY[id].name}: `), '').replace(/^./, (x) => x.toUpperCase()))}</p><button type="button" class="ghostbtn" style="padding-inline:0" data-pair="${c.id} ${id}">Beide vergleichen</button></div>`).join('')}</div></div>` : '';
    shown = c.id;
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
    $('#world-list').innerHTML = Object.entries(REGIONS).filter(([k]) => !state.worldRegion || k === state.worldRegion).map(([k, n]) => `<h3 class="group">${n}</h3><div class="lands">${LANDS.filter((c) => c.region === k).sort(byName).map((c) => `<a class="cland" href="#land-${c.id}">${flag(c.id)}<span>${esc(c.name)}${c.special ? ' <small>selten</small>' : ''}</span></a>`).join('')}</div>`).join('');
  }
  const step = (n) => { const i = SORTED.findIndex((c) => c.id === state.id); location.hash = `land-${SORTED[(i + n + SORTED.length) % SORTED.length].id}`; };
  $('#land-prev').addEventListener('click', () => step(-1));
  $('#land-next').addEventListener('click', () => step(1));
  $('#land-pick').addEventListener('click', () => App.pick());
  App.views.laender = {
    show() { if (shown !== state.id) drawLand(); drawStage(); drawWorld(); },
    size: drawStage,
    key(e) { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); },
  };

  // ------------------------------------------------------------ Bereiche und Adressen
  function route(keepScroll) {
    const h = location.hash.slice(1);
    if (h.startsWith('teil-')) return; // Sprung zu einer Kachel
    const land = h.match(/^land-([a-z]{2})$/)?.[1];
    const view = land && BY[land] ? 'laender' : App.views[h] ? h : 'laender';
    if (land && BY[land]) state.id = land;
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
