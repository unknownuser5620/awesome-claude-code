// Vergleich zweier oder dreier Länder und Spickzettel je Merkmal.
{
  const { App, Clues, Art } = window;
  const { $, esc, state, BY, SORTED, REGIONS, PARTS, SAME } = App;
  const { BY_ID, tokens, text } = Clues;

  // ------------------------------------------------------------ Vergleich
  const PAIRS = ['de at', 'no se', 'ee lv', 'cz sk', 'es pt', 'za bw', 'br uy', 'th kh', 'au nz', 'us ca', 'id my', 'rs me'];
  const MORE = [['side', 'Fahrseite'], ['script', 'Schrift'], ['feat', 'Landschaft'], ['gen', 'Kamera']];
  function compare() {
    let ids = state.compare.filter((id) => BY[id] && !BY[id].special);
    if (ids.length < 2) ids = ['de', 'at'];
    state.compare = ids = [...new Set(ids)].slice(0, 3);
    const C = ids.map((id) => BY[id]);
    const rows = PARTS.map(([k, n]) => { const keys = C.map(SAME[k]), known = keys.filter(Boolean); return { n, k, diff: known.length === C.length && new Set(keys).size > 1, half: known.length < C.length && known.length > 0, none: !known.length, cells: C.map((c) => (keys[C.indexOf(c)] ? `${Art.country(k, c)}<p>${esc(App.partText(k, c))}</p>` : `<p class="note">${k === 'car' ? 'nichts Auffälliges' : 'keine Angabe'}</p>`)) }; });
    const plain = MORE.map(([k, n]) => { const t = C.map((c) => (k === 'gen' ? App.camera(c) : text(k, c).replace(/ oder /g, k === 'feat' ? ', ' : ' und '))); return { n, diff: new Set(t).size > 1, cells: t.map((x) => `<p>${esc(x)}</p>`), txt: t[0] }; });
    plain.push({ n: 'Endung und Vorwahl', diff: true, cells: C.map((c) => `<p>${esc(`${c.tld.split(' ').join(', ')} und ${c.tel}`)}</p>`) });
    const row = (r) => `<div class="cmp-row"><h3>${r.n}${r.k ? `<small class="${r.diff ? '' : 'eq'}">${r.diff ? 'verschieden' : r.half ? 'nur teils bekannt' : ''}</small>` : ''}</h3>${r.cells.map((x) => `<div>${x}</div>`).join('')}</div>`;
    const same = rows.filter((r) => !r.diff && !r.half && !r.none), eq = plain.filter((r) => !r.diff);
    const notes = C.flatMap((a) => C.filter((b) => b !== a && a.mix?.[b.id]).map((b) => a.mix[b.id]));
    const s = `<div class="head"><h1>Länder vergleichen</h1><div class="pairs" style="margin:0">${C.length < 3 ? '<button type="button" class="btn" data-cmp="add">Drittes Land dazu</button>' : ''}</div></div>
      ${notes.length ? `<ul class="tips" style="max-width:none;margin-top:4px">${notes.map((t) => `<li style="font-size:17px;font-weight:400;line-height:1.45"><span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
      <div class="cmp" style="--n:${C.length}"><div class="cmp-row cmp-top"><h3 class="ghosthead"></h3>${C.map((c, i) => `<div><div class="mini">${window.Scene.scene(c, { W: 760, H: 400 }).svg}</div><div class="who">${Art.flag(c.id)}<a href="#land-${c.id}">${esc(c.name)}</a></div><div class="row" style="gap:0 14px"><button type="button" class="ghostbtn" style="padding-inline:0" data-cmp="${i}">Anderes Land</button>${C.length > 2 ? `<button type="button" class="ghostbtn" style="padding-inline:0" data-cmp="x${i}">Entfernen</button>` : ''}</div></div>`).join('')}</div>
      ${[...rows.filter((r) => r.diff), ...plain.filter((r) => r.diff), ...rows.filter((r) => r.half)].map(row).join('')}
      ${same.length || eq.length ? `<div class="same"><h3>Bei ${C.length === 2 ? 'beiden' : 'allen dreien'} gleich</h3><ul class="tips" style="margin-top:10px;font-size:16px">${[...same.map((r) => `${r.n}: ${App.partText(r.k, C[0]).replace(': ', ', ')}`), ...eq.map((r) => `${r.n}: ${r.txt}`)].map((t) => `<li style="font-size:16px;font-weight:400;line-height:1.45"><span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}</div>
      <h2 style="margin-top:44px">Oft verwechselt</h2><div class="pairs">${PAIRS.map((p) => { const [a, b] = p.split(' '); return `<button type="button" class="chip" data-pair="${p}">${Art.flag(a)}${Art.flag(b)}<span>${esc(BY[a].name)} und ${esc(BY[b].name)}</span></button>`; }).join('')}</div>`;
    $('#cmp-body').innerHTML = s;
  }
  $('[data-view=vergleich]').addEventListener('click', (e) => {
    const pair = e.target.closest('[data-pair]'), b = e.target.closest('[data-cmp]');
    if (pair) { e.stopPropagation(); state.compare = pair.dataset.pair.split(' '); App.save(); compare(); scrollTo({ top: 0 }); return; }
    if (!b) return;
    const k = b.dataset.cmp;
    if (k.startsWith('x')) { state.compare.splice(+k.slice(1), 1); App.save(); compare(); return; }
    App.pick({ title: k === 'add' ? 'Drittes Land wählen' : 'Welches Land stattdessen?', all: false, skip: state.compare, then: (id) => { if (k === 'add') state.compare.push(id); else state.compare[+k] = id; App.save(); compare(); } });
  });
  App.views.vergleich = { show: compare };

  // ------------------------------------------------------------ Spickzettel
  const SHEETS = ['bollard', 'pole', 'plate', 'strip', 'center', 'edge', 'chev', 'warn', 'stop', 'dir', 'car', 'side'];
  const NAMES = { bollard: 'Leitpfosten', pole: 'Strommasten', plate: 'Kennzeichenfarben', strip: 'Kennzeichenstreifen', center: 'Mittellinien', edge: 'Randlinien', chev: 'Kurvenpfeile', warn: 'Warnschilder', stop: 'Stoppschilder', dir: 'Wegweiser', car: 'Google-Auto', side: 'Fahrseite', lang: 'Sprachen und Buchstaben', code: 'Endungen und Vorwahlen' };
  const LEADS = {
    bollard: 'Die weißen Pfosten am Fahrbahnrand sind in vielen Ländern einmalig, vor allem in Europa. Schau auf Band, Reflektor und Oberkante.', pole: 'Bauart, Löcher und gestrichene Füße verraten viel, besonders in Amerika und Osteuropa.', plate: 'Street View verpixelt die Schrift, die Farbe bleibt.', strip: 'Der Streifen ist auch auf unscharfen Bildern gut zu sehen.',
    center: 'Gelb in der Mitte heißt fast immer Amerika, Norwegen oder Teile Asiens.', edge: 'Gelbe Randlinien sind selten: südliches Afrika, Irland und einige andere.', chev: 'Zuerst die Farbe der Tafel, dann die Farbe des Pfeils.', warn: 'Die gelbe Raute steht für Amerika, Australien und Teile Asiens, das rote Dreieck für fast alle anderen.', stop: 'In Lateinamerika und Teilen Asiens steht nicht STOP darauf.', dir: 'Gemeint sind Schilder an Landstraßen. Autobahnen haben oft eine andere Farbe.', car: 'Schau nach unten und nach hinten: Auto, Antenne oder Träger sind je nach Land verschieden.', side: 'Ein Viertel der Länder fährt links, meist frühere britische Gebiete sowie Japan, Thailand und Indonesien.',
    lang: 'Ein einziger besonderer Buchstabe reicht oft für das Land. Darunter stehen typische Wörter von Straßenschildern.', code: 'Webadressen und Telefonnummern stehen auf Läden, Lieferwagen und Plakaten.',
  };
  const inRegion = (c) => !state.sheetRegion || c.region === state.sheetRegion;
  const few = (l) => `<div class="flags">${l.map((x) => `<a href="#land-${x.c.id}" class="${x.maybe ? 'may' : ''}">${Art.flag(x.c.id)}<span>${esc(x.c.name)}${x.maybe ? ' (teils)' : ''}</span></a>`).join('')}</div>`;
  function group(id) {
    const clue = BY_ID[id];
    return Object.entries(clue.o).map(([v, [t, d]]) => {
      const l = SORTED.filter(inRegion).map((c) => ({ c, t: clue.of(c).find((x) => x.v === v) })).filter((x) => x.t).map((x) => ({ c: x.c, maybe: x.t.maybe })).sort((a, b) => a.maybe - b.maybe);
      return { v, t, d, l };
    }).filter((g) => g.l.length).sort((a, b) => (a.l.length > 14) - (b.l.length > 14) || (id === 'bollard' ? 0 : a.l.length - b.l.length));
  }
  function sheet() {
    if (!NAMES[state.sheet]) state.sheet = 'bollard';
    const id = state.sheet;
    let body;
    if (id === 'lang') {
      const L = window.LANGS, use = {};
      for (const c of SORTED.filter(inRegion)) for (const t of tokens(c.lang)) (use[t.v] ||= []).push({ c });
      const items = Object.entries(L).filter(([k]) => use[k]).map(([k, l]) => ({ k, ...l, use: use[k] }));
      const card = (l) => `<li>${l.l ? `<span class="abc">${esc([...l.l].join(' '))}</span>` : ''}<span><b>${esc(l.n)}</b>${l.w ? ` <span class="words">${esc(l.w.split(' ').map((w) => w.replaceAll('·', ' ')).join(', '))}</span>` : ''}</span>${l.use.length > 12 ? `<details><summary>${l.use.length} Länder</summary>${few(l.use)}</details>` : few(l.use)}</li>`;
      const names = { latin: 'Lateinische Schrift', cyrillic: 'Kyrillische Schrift', arabic: 'Arabische Schrift' };
      body = [...Object.entries(names).map(([s, n]) => [n, items.filter((l) => l.s === s).sort((a, b) => (b.l ? 1 : 0) - (a.l ? 1 : 0) || a.n.localeCompare(b.n, 'de'))]), ['Eigene Schriften', items.filter((l) => !names[l.s])]].filter((g) => g[1].length).map(([n, l]) => `<h2 style="margin-top:34px">${n}</h2><ul class="langs">${l.map(card).join('')}</ul>`).join('');
    } else if (id === 'code') {
      body = `<div class="codes">${SORTED.filter(inRegion).map((c) => `<a href="#land-${c.id}">${Art.flag(c.id)}<span>${esc(c.name)}</span><b>${esc(c.tld.split(' ').join(' '))}</b><b>${esc(c.tel)}</b></a>`).join('')}</div>`;
    } else {
      const slim = id === 'bollard';
      body = `<div class="sheet">${group(id).map((g) => { const land = g.l.length > 14 ? `<details><summary>${g.l.length} Länder</summary>${few(g.l)}</details>` : few(g.l), txt = `<h3>${esc(g.t)}</h3>${g.d ? `<p>${esc(g.d.replace(/^./, (x) => x.toUpperCase()))}</p>` : ''}${land}`; return slim ? `<article class="slimrow">${Art.option(id, g.v)}<div>${txt}</div></article>` : `<article>${Art.option(id, g.v)}<div>${txt}</div></article>`; }).join('')}</div>`;
    }
    $('#sheet-body').innerHTML = `<h1>${NAMES[id]}</h1><p class="lead" style="margin:10px 0 20px">${LEADS[id]}</p>
      <div class="chips slide" role="group" aria-label="Merkmal">${[...SHEETS, 'lang', 'code'].map((k) => `<button type="button" class="chip" data-sheet="${k}" aria-pressed="${k === id}">${NAMES[k]}</button>`).join('')}</div>
      <label class="row" style="font-weight:600;margin-top:14px">Region <select id="sheet-region" class="chip">${[['', 'Alle'], ...Object.entries(REGIONS)].map(([k, n]) => `<option value="${k}" ${state.sheetRegion === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${body}`;
  }
  const root = $('[data-view=spickzettel]');
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-sheet]'); if (b) { state.sheet = b.dataset.sheet; App.save(); sheet(); $(`[data-sheet="${state.sheet}"]`)?.focus({ preventScroll: true }); } });
  root.addEventListener('change', (e) => { if (e.target.id === 'sheet-region') { state.sheetRegion = e.target.value; App.save(); sheet(); } });
  App.views.spickzettel = { show: sheet };
}
