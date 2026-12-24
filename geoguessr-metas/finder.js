// Finder: Hinweise antippen, passende Länder sehen. Die Szene ist das „Phantombild“ der Straße.
{
  const { App, Clues, Art } = window;
  const { $, esc, state, BY } = App;
  const { CLUES, BY_ID, label, low1, detect, search, suggest } = Clues;
  let words = detect(''), all = [], fit = [], open = [], world = null, more = false;
  // Welches Merkmal gehört zu welchem Teil der Szene?
  const SPOT = { pole: 'pole', plate: 'plate', bollard: 'bollard', line: 'center', edge: 'edge', warn: 'warn', chev: 'chev', dir: 'dir', stop: 'stop', car: 'car' };
  const SIGN = { cyrillic: 'Улица|Ulitsa', greek: 'Οδός|Odos', arabic: 'شارع|Sharia', hebrew: 'רחוב|Rehov', georgian: 'ქუჩა|Kucha', devanagari: 'मार्ग|Marg', bengali: 'সড়ক|Sarak', tamil: 'சாலை|Salai', indic: 'ರಸ್ತೆ|Raste', sinhala: 'පාර|Para', tibetan: 'ལམ|Lam', thai: 'ถนน|Thanon', lao: 'ຖະໜົນ|Thanon', khmer: 'ផ្លូវ|Phlov', han: '道路|Daolu', japanese: 'みち|Michi', hangul: '도로|Doro', latin: 'Nordstadt; Altdorf' };
  const LAND = { flat: 'steppe', hills: 'temperate', mountains: 'alpine', coast: 'med', forest: 'taiga', treeless: 'faroe', tropic: 'tropic', palms: 'atoll', med: 'med', savanna: 'bush', steppe: 'steppe', desert: 'desert', redsoil: 'redsoil', rice: 'rice', volcanic: 'andes', snow: 'snow', city: 'bigcity' };
  const one = (id) => state.picks[id]?.[0] || '';

  function phantom() {
    const col = one('plate'), strip = { left: 'blue', both: 'blue2', none: 'none', top: 'top', red: 'red', gold: 'yellowR' }[one('strip')] || 'none';
    const [f, r] = { ww: ['white', 'white'], wy: ['white', 'yellow'], yy: ['yellow', 'yellow'], kk: ['black', 'black'], bb: ['blue', 'blue'], rr: ['red', 'red'], nofront: ['none', 'white'] }[col] || ['white', 'white'];
    const poles = state.picks.pole || [];
    return {
      id: 'phantom', side: one('side') || 'r', land: LAND[(state.picks.feat || []).at(-1)] || 'temperate',
      plate: col || one('strip') || one('shape') ? { f, r, strip, shape: one('shape') || 'long', text: '' } : null,
      line: { c: one('center'), e: one('edge') }, bollard: one('bollard'), pole: poles.find((v) => !/^[mb]-/.test(v)) || (poles.length ? 'round' : ''),
      polemark: poles.filter((v) => v.startsWith('m-')).map((v) => v.slice(2)).join(' '), polebase: poles.filter((v) => v.startsWith('b-')).map((v) => v.slice(2))[0] || '',
      warn: one('warn'), chev: one('chev'), stop: one('stop'), dir: one('dir'), sign: one('script') || one('dir') ? SIGN[one('script') || 'latin'] : '', car: (state.picks.car || []).join(' '),
    };
  }
  function drawScene() {
    const el = $('#find-scene'), w = el.clientWidth;
    const tags = Object.entries(SPOT).map(([key, id]) => {
      const v = state.picks[id] || [];
      return { key, act: `clue:${id}`, t: v.length ? (id === 'center' ? `Mittellinie ${low1(label(id, v[0]))}` : id === 'edge' ? `Randlinie ${low1(label(id, v[0]))}` : v.length > 1 ? `${BY_ID[id].name}: ${v.length} gewählt` : label(id, v[0])) : `${{ plate: 'Kennzeichen', chev: 'Kurvenpfeil', dir: 'Wegweiser' }[id] || BY_ID[id].name}?`, cls: v.length ? 'done' : 'open' };
    });
    App.stage(el, phantom(), { ghost: true, tags, keep: $('#find-stage .gantry'), height: w < 700 ? 320 : Math.round(Math.min(420, Math.max(360, w * 0.28))) });
  }

  function run() {
    words = detect(state.text);
    all = search(state.picks, words);
    [fit, open] = split(all);
  }
  // Sichere Treffer und Länder, bei denen zu einem Hinweis die Angabe fehlt
  const split = (list) => { const ok = list.filter((r) => !r.off.length), sure = ok.filter((r) => !r.unknown.length); return sure.length ? [sure, ok.filter((r) => r.unknown.length)] : [ok, []]; };
  const chosen = () => Object.values(state.picks).some((v) => v?.length) || words.hits.length > 0;
  function drawClues() {
    $('#find-clues').innerHTML = CLUES.map((c) => { const v = state.picks[c.id] || []; return `<button type="button" class="clue ${v.length ? 'set' : ''}" data-clue="${c.id}" aria-pressed="${state.clue === c.id}">${c.name}<small>${v.length ? esc(v.map((x) => label(c.id, x)).slice(0, 2).join(', ') + (v.length > 2 ? ` und ${v.length - 2} mehr` : '')) : 'offen'}</small></button>`; }).join('');
    const cur = $(`[data-clue="${state.clue}"]`), row = $('#find-clues');
    if (row.scrollWidth > row.clientWidth) row.scrollLeft = cur.offsetLeft - row.offsetLeft - 60;
  }
  function drawOptions() {
    const clue = BY_ID[state.clue], v = state.picks[clue.id] || [];
    // Wie viele Länder blieben bei jeder Antwort übrig?
    const base = split(search({ ...state.picks, [clue.id]: [] }, words))[0];
    const count = (x) => base.filter((r) => clue.of(r.c).some((t) => t.v === x)).length;
    const opts = Object.entries(clue.o).map(([x, [t, d]]) => ({ x, t, d, n: count(x) }));
    const slim = clue.id === 'bollard';
    $('#find-options').innerHTML = `<div class="qhead"><h2>${clue.q}</h2>${v.length ? `<button type="button" class="ghostbtn" style="padding-inline:0" data-act="clear:${clue.id}">Auswahl aufheben</button>` : ''}</div>${clue.tip ? `<p class="note">${clue.tip}</p>` : ''}
      <div class="options ${slim ? 'slim' : ''}">${opts.map((o) => { const pic = clue.id === 'region' ? '' : Art.option(clue.id, o.x); return `<button type="button" class="opt ${o.n ? '' : 'none'} ${pic ? '' : 'chip'}" data-opt="${esc(o.x)}" aria-pressed="${v.includes(o.x)}">${pic}<span class="t">${esc(o.t)}${o.d && clue.id !== 'script' ? `<small>${esc(o.d)}</small>` : ''} <em>${o.n === 1 ? '1 Land' : `${o.n} Länder`}</em></span></button>`; }).join('')}</div>`;
  }
  const why = (r) => {
    const bits = [];
    if (r.off.length) bits.push(`passt nicht: ${r.off.map((k) => (k === 'text' ? 'Schild' : BY_ID[k].name)).join(', ')}`);
    if (r.maybe.length) bits.push(`seltener: ${[...new Set(r.maybe)].map((k) => BY_ID[k].name).join(', ')}`);
    if (r.unknown.length) bits.push(`keine Angabe: ${[...new Set(r.unknown)].map((k) => BY_ID[k].name).join(', ')}`);
    return bits.join('; ');
  };
  const hit = (r) => `<a class="hit" href="#land-${r.c.id}">${Art.flag(r.c.id)}<span>${esc(r.c.name)}${why(r) ? `<small>${esc(why(r))}</small>` : ''}</span><span class="bar" title="Übereinstimmung"><i style="width:${Math.round(r.score * 100)}%"></i></span></a>`;
  function drawOut() {
    const el = $('#find-out'), any = chosen(), near = any && Object.values(state.picks).filter((v) => v?.length).length + (words.hits.length ? 1 : 0) >= 3 ? all.filter((r) => r.off.length === 1).slice(0, 6) : [];
    const max = more ? fit.length : 14, next = suggest(state.picks, fit);
    if (!$('#find-map')) {
      el.innerHTML = '<div class="minimap" id="find-map"></div><div id="find-list"></div>';
      world = Art.map($('#find-map'), { pick: true }); $('#find-map').classList.add('pickable');
    }
    const ok = new Set(fit.map((r) => r.c.id)), may = new Set(open.map((r) => r.c.id));
    world.paint((id) => (!BY[id] || BY[id].special ? 'rest' : !any ? 'cover' : ok.has(id) ? 'sel' : may.has(id) ? 'half' : 'dim'));
    const regions = [...new Set(fit.map((r) => r.c.region))];
    world.region(regions.length === 1 ? regions[0] : '');
    $('#find-list').innerHTML = `${next.length && any ? `<p style="font-weight:700;margin-bottom:8px">Am meisten bringt jetzt</p><div class="chips" style="margin-bottom:20px">${next.map((n) => `<button type="button" class="chip" data-act="clue:${n.clue.id}">${n.clue.name}</button>`).join('')}</div>` : ''}
      <div class="qhead" style="margin:0"><h2>${any ? (fit.length === 1 ? 'Ein Land passt' : fit.length ? `${fit.length} Länder passen` : 'Kein Land passt genau') : 'Noch ist alles offen'}</h2>${any ? '<button type="button" class="ghostbtn" style="padding-inline:0" data-act="reset">Neu anfangen</button>' : ''}</div>
      ${any ? '' : '<p class="note" style="margin-top:6px">Tippe an, was du auf dem Bild siehst. Die Liste wird mit jedem Hinweis kürzer.</p>'}
      ${any && fit.length > 1 && fit.length < 4 ? `<button type="button" class="btn" style="margin:12px 0 4px" data-pair="${fit.map((r) => r.c.id).join(' ')}">Unterschiede ansehen</button>` : ''}
      <div class="hits" style="margin-top:8px">${any ? fit.slice(0, max).map(hit).join('') : ''}</div>
      ${any && fit.length > max ? `<button type="button" class="ghostbtn" data-act="more">Alle ${fit.length} zeigen</button>` : ''}
      ${any && open.length ? `<details style="margin-top:8px"><summary>${open.length} weitere sind nicht ausgeschlossen</summary><p class="note" style="margin-bottom:6px">Zu mindestens einem deiner Hinweise fehlt hier eine Angabe.</p><div class="flags">${open.map((r) => `<a href="#land-${r.c.id}">${Art.flag(r.c.id)}<span>${esc(r.c.name)}</span></a>`).join('')}</div></details>` : ''}
      ${near.length && fit.length < 8 ? `<h3 style="margin:22px 0 4px">Nur ein Hinweis spricht dagegen</h3><div class="hits">${near.map(hit).join('')}</div>` : ''}`;
  }
  function drawText() {
    const d = words, box = $('#find-hit');
    $('#find-wipe').hidden = !state.text;
    box.textContent = !state.text ? '' : !d.hits.length ? 'Nichts erkannt. Am besten helfen Sonderzeichen oder Straßenwörter wie „calle“ oder „ulica“.' : `${d.langs.length ? d.langs.slice(0, 4).map((l) => window.LANGS[l].n).join(', ') + (d.langs.length > 4 ? ' und andere' : '') : `${d.hits.length} ${d.hits.length === 1 ? 'Land' : 'Länder'}`} wegen ${d.why}`;
  }
  function drawHead() {
    const any = chosen();
    $('.jump').hidden = !any;
    $('#find-jump').textContent = any ? (fit.length === 1 ? `${fit[0].c.name} passt` : `${fit.length} Länder ansehen`) : 'Ergebnis ansehen';
    $('#find-count').innerHTML = `${any ? `<b>${fit.length}</b> von 125 Ländern ${fit.length === 1 ? 'passt' : 'passen'}` : 'Tippe an, was du siehst'}`;
    const s = $('#find-sample');
    if (state.example && !s) $('.finder').insertAdjacentHTML('beforebegin', '<div class="sample" id="find-sample"><span><b>Beispiel:</b> Linksverkehr, Kennzeichen vorn weiß und hinten gelb, weiße Mittellinie.</span><button type="button" class="ghostbtn" data-act="reset">Leeren und selbst starten</button></div>');
    else if (!state.example && s) s.remove();
  }
  function update(parts = 'scotn') {
    run();
    if (parts.includes('s')) drawScene();
    drawHead(); drawClues(); drawOptions(); drawOut(); drawText();
    App.save();
  }
  const act = (a) => {
    const [k, v] = a.split(':');
    if (k === 'clue') { state.clue = v; drawClues(); drawOptions(); App.save(); const box = $('#find-options'), y = box.getBoundingClientRect(); if (y.top > innerHeight * 0.7 || y.top < 60) box.scrollIntoView({ block: 'start' }); }
    if (k === 'clear') { state.picks[v] = []; state.example = false; update(); }
    if (k === 'reset') { state.picks = {}; state.text = ''; $('#find-text').value = ''; state.example = false; more = false; update(); }
    if (k === 'more') { more = true; drawOut(); }
  };
  const root = $('[data-view=finder]');
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'), c = e.target.closest('[data-clue]'), o = e.target.closest('[data-opt]');
    if (a) act(a.dataset.act);
    else if (c) { state.clue = c.dataset.clue; drawClues(); drawOptions(); App.save(); }
    else if (o) {
      const id = state.clue, v = state.picks[id] || [], x = o.dataset.opt;
      state.picks[id] = v.includes(x) ? v.filter((y) => y !== x) : [...v, x];
      state.example = false; more = false; update();
      $(`[data-opt="${CSS.escape(x)}"]`)?.focus({ preventScroll: true });
    } else if (e.target.dataset?.id && BY[e.target.dataset.id]) location.hash = `land-${e.target.dataset.id}`;
  });
  let wait = 0;
  $('#find-text').addEventListener('input', (e) => { state.text = e.target.value; state.example = false; clearTimeout(wait); wait = setTimeout(() => update('n'), 120); });
  $('#find-form').addEventListener('submit', (e) => { e.preventDefault(); update('n'); });
  $('#find-wipe').addEventListener('click', () => { state.text = ''; $('#find-text').value = ''; update('n'); $('#find-text').focus(); });
  App.views.finder = { show() { $('#find-text').value = state.text; if (!BY_ID[state.clue]) state.clue = 'side'; update(); }, size() { drawScene(); drawClues(); } };
}
