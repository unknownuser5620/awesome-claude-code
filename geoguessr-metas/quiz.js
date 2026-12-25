// Quiz „Wo ist das?“: fünf Straßenfotos, jedes Mal auf der Karte tippen, dazu Entfernung und Punkte wie im Spiel.
{
  const { App, Art } = window;
  const { $, esc, state, BY, COUNTRIES, REGIONS } = App;
  const S = state.ort, ROUNDS = 5, FULL = 5000;
  const num = (n) => Math.round(n).toLocaleString('de-DE');
  const far = (km) => (km < 1 ? 'unter 1 km' : `${km < 10 ? km.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : num(km)} km`);
  const miss = (r) => (r.km < 5 ? 'Volltreffer' : `${far(r.km)} daneben`);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Aufnahmeort: Breite, Länge, bei ungefähren Orten der Umkreis in Kilometern und die Ortsangabe
  const where = (f) => (f.lat !== undefined ? [f.lat, f.lng, 0, ''] : f.ort || null);
  const SPOTS = COUNTRIES.filter((c) => c.cov !== 'uncommon').map((c) => [c, Art.fotos(c.id).filter(where)]).filter((x) => x[1].length);
  const photo = (r) => Art.fotos(r.id).findIndex((f) => f.id === r.foto);
  const round = () => S.spiel.runden[S.spiel.nr], done = () => round().km !== undefined;
  const sum = () => S.spiel.runden.reduce((a, r) => a + (r.pkt || 0), 0);
  const best = () => S.rekord[S.spiel.region || 'welt'] || 0;

  // Fünf verschiedene Länder, die zuletzt nicht dran waren. Zwei davon als Rundblick, solange es ungesehene gibt: Die kommen dem Spiel am nächsten
  function start() {
    if (!REGIONS[S.region]) S.region = '';
    const ago = (id) => { const i = S.zuletzt.lastIndexOf(id); return i < 0 ? 999 : S.zuletzt.length - i; }, rest = ([, F]) => Math.min(40, ...F.map((f) => ago(f.id)));
    const field = shuffle(SPOTS.filter(([c]) => !S.region || c.region === S.region)).sort((a, b) => rest(b) - rest(a));
    const around = field.map(([c, F]) => [c, F.filter((f) => f.art === 'pano' && ago(f.id) > 60)]).filter((x) => x[1].length).slice(0, 2);
    const list = [...around, ...field.filter(([c]) => !around.some((x) => x[0] === c))].slice(0, ROUNDS);
    const runden = shuffle(list).map(([c, F]) => { const fresh = F.filter((f) => ago(f.id) === 999), pool = fresh.length ? fresh : F; return { id: c.id, foto: pool[Math.floor(Math.random() * pool.length)].id, tipp: null }; });
    S.spiel = { region: S.region, nr: 0, runden, ende: false };
    S.zuletzt = [...S.zuletzt.filter((id) => !runden.some((r) => r.foto === id)), ...runden.map((r) => r.foto)].slice(-150);
    App.save();
  }
  const valid = () => S.spiel && Array.isArray(S.spiel.runden) && S.spiel.runden.length && S.spiel.runden[S.spiel.nr] && S.spiel.runden.every((r) => BY[r.id] && where(Art.fotos(r.id)[photo(r)] || {}));

  function guess(lat, lng, land, key) {
    if (S.spiel.ende || done()) return;
    const r = round();
    if (key && r.tipp && map.km(lat, lng, ...r.tipp) < 1) { submit(); return; } // zweimal Eingabetaste gibt den Tipp ab
    r.tipp = [Number(lat.toFixed(4)), Number(lng.toFixed(4))]; r.land = land; App.save();
    drawMap(); drawButton();
  }
  function submit() {
    const r = round(); if (!map || !r.tipp || done()) return;
    const [lat, lng, wide] = where(Art.fotos(r.id)[photo(r)]);
    const away = map.km(...r.tipp, lat, lng);
    r.km = Math.max(0, away - wide);
    r.pkt = r.km < 5 ? FULL : Math.round(FULL * Math.exp((-10 * r.km) / 14916.862)); // Formel der Weltkarte im Spiel
    r.ok = r.land === r.id || away < 10;
    // Auch der Lernstand im Training merkt sich, ob das Land stimmte
    const [n = 0, g = 0, run = 0] = state.progress[r.id] || [];
    state.progress[r.id] = [n + 1, g + (r.ok ? 1 : 0), r.ok ? run + 1 : 0];
    if (S.spiel.nr === S.spiel.runden.length - 1) { const k = S.spiel.region || 'welt', all = sum(); S.spiel.neu = all > (S.rekord[k] || 0); if (S.spiel.neu) S.rekord[k] = all; }
    App.save(); draw();
    const next = S.spiel.runden[S.spiel.nr + 1]; if (next) new Image().src = Art.datei(Art.fotos(next.id)[photo(next)]);
  }
  function next() {
    if (S.spiel.ende) start(); else if (!done()) return; else if (S.spiel.nr < S.spiel.runden.length - 1) S.spiel.nr++; else S.spiel.ende = true;
    const keys = button.matches(':focus-visible');
    App.save(); draw();
    scrollTo({ top: 0, behavior: 'instant' });
    if (keys && !S.spiel.ende) map.box.focus({ preventScroll: true }); // mit der Tastatur geht es gleich auf der Karte weiter
  }
  const fresh = () => { start(); draw(); scrollTo({ top: 0, behavior: 'instant' }); };

  // ------------------------------------------------------------ Bühne: im großen Fenster liegt die Karte wie im Spiel im Foto, sonst darunter
  const stage = $('#ort-stage'), sign = $('#ort-sign'), panel = $('#ort-guess'), button = $('#ort-go'), why = $('#ort-why'), score = $('#ort-score'), body = $('#ort-body');
  const mouse = matchMedia('(hover:hover) and (pointer:fine)');
  let map = null, view = null, drawn = '', shut = 0;
  const flat = () => innerWidth <= 900 && innerHeight < 500 && innerWidth > innerHeight; // Handy im Querformat
  const mode = () => (S.spiel.ende ? 'ende' : flat() ? 'beside' : innerWidth <= 900 ? 'stack' : done() || !mouse.matches ? 'beside' : 'over');
  function layout() {
    const m = mode();
    for (const k of ['over', 'beside', 'stack', 'ende']) stage.classList.toggle(k, k === m);
    if (m !== 'over') panel.classList.remove('open');
    const free = innerHeight - 58 - (innerWidth <= 760 ? 62 : 0);
    if (m === 'stack') {
      const rest = free - (innerWidth <= 700 ? sign.offsetHeight : 0) - 58, h = Math.round(clamp(rest * 0.53, 190, stage.clientWidth * 1.05));
      stage.style.setProperty('--photo', `${h}px`); stage.style.setProperty('--map', `${Math.round(clamp(rest - h, 190, 520))}px`);
    } else stage.style.setProperty('--photo', `${Math.round(flat() ? Math.max(230, free) : clamp(Math.min(free - 92, stage.clientWidth * 0.52), 380, 760))}px`);
  }
  const high = () => parseInt(stage.style.getPropertyValue('--photo'), 10) || 400;

  function drawMap(move) {
    if (!map) return;
    const G = S.spiel;
    map.lock(G.ende || done());
    if (G.ende) {
      const all = G.runden.map((r) => [r, where(Art.fotos(r.id)[photo(r)])]);
      map.pins(all.flatMap(([r, w], i) => [{ lat: w[0], lng: w[1], art: 'ziel', nr: i + 1 }, { lat: r.tipp[0], lng: r.tipp[1], art: 'tipp', nr: i + 1, zu: w.slice(0, 2) }]));
      if (move) map.fit(all.flatMap(([r, w]) => [w.slice(0, 2), r.tipp]), 0);
      return;
    }
    const r = round(), tip = r.tipp && { lat: r.tipp[0], lng: r.tipp[1], art: 'tipp' };
    if (!done()) { map.pins(tip ? [tip] : []); if (move) map.show(Art.VIEW[G.region] || Art.VIEW['']); return; }
    const w = where(Art.fotos(r.id)[photo(r)]);
    map.pins([{ lat: w[0], lng: w[1], r: w[2], art: 'ziel', text: BY[r.id].name }, { ...tip, text: r.ok || !r.land ? 'Dein Tipp' : `Dein Tipp: ${map.name(r.land)}`, kurz: 'Dein Tipp', zu: w.slice(0, 2) }]);
    if (move) map.fit([w.slice(0, 2), r.tipp, ...(w[2] ? [[w[0] + w[2] / 111, w[1]], [w[0] - w[2] / 111, w[1]]] : [])], 420);
  }
  function drawButton() {
    const G = S.spiel, r = round();
    button.disabled = !G.ende && !r.tipp;
    const mine = r.tipp && !done() ? `Dein Punkt: ${map?.name(r.land) || 'im Meer'}` : '';
    button.innerHTML = G.ende ? 'Neues Spiel' : done() ? (G.nr < G.runden.length - 1 ? 'Nächste Runde' : 'Ergebnis ansehen') : !r.tipp ? 'Setze einen Punkt auf die Karte' : `Tipp abgeben<small>${esc(mine)}</small>`;
    $('#ort-say').textContent = G.ende ? '' : done() ? `${r.ok ? 'Richtig' : 'Falsch'}. ${App.es(BY[r.id])}. ${num(r.pkt)} Punkte, ${miss(r)}.` : mine;
    why.hidden = G.ende || !done();
  }
  function draw() {
    if (!window.ATLAS) { // Die Karte lädt erst nach dem Start der App
      if (document.readyState === 'complete') body.innerHTML = '<p class="lead">Die Karte ließ sich nicht laden. Lade die Seite bitte neu.</p>';
      else addEventListener('load', () => { if (state.view === 'quiz') draw(); }, { once: true });
      return;
    }
    const G = S.spiel, r = round(), c = BY[r.id], i = photo(r), key = `${r.foto} ${G.nr}`, end = G.ende, over = !end && done(), first = !map;
    sign.innerHTML = end ? `<div class="town"><span><h1>${num(sum())} Punkte</h1><small>${G.neu ? 'Neuer Rekord' : `Rekord ${num(best())}`}, möglich sind ${num(G.runden.length * FULL)}</small></span></div>`
      : `<div class="town">${over ? Art.flag(c.id) : ''}<span><h1>${over ? esc(c.name) : 'Wo ist das?'}</h1><small>Runde ${G.nr + 1} von ${G.runden.length}${sum() ? `, bisher ${num(sum())} Punkte` : Art.fotos(c.id)[i].art === 'pano' ? ', ziehen zum Umsehen' : ''}</small></span></div>`;
    $('h1', sign).style.setProperty('--len', over ? Math.max(8, ...c.name.split(/[\s-]/).map((w) => w.length)) : 10);
    layout();
    if (!map) map = window.Karte($('#ort-map'), { label: 'Weltkarte. Pfeiltasten verschieben, Plus und Minus zoomen, die Eingabetaste setzt deinen Punkt in die Mitte, noch einmal gibt sie den Tipp ab', ontap: guess });
    score.hidden = !over;
    if (over) score.innerHTML = `<b>${num(r.pkt)} Punkte</b><span>${miss(r)}</span><i style="width:${(r.pkt / FULL) * 100}%"></i>`;
    if (end) { if (drawn) { $('#ort-view').innerHTML = ''; view = null; drawn = ''; } } else {
      if (drawn !== key) { view = App.look($('#ort-view'), c, i, { marks: false, toggle: false, alt: 'Straßenfoto von einem unbekannten Ort', height: high, keep: [sign] }); drawn = key; } else view?.size();
      if (over) view.tags(Art.fotos(c.id)[i].marken.map((m) => ({ ...Art.stelle(c, m), href: '' })), true);
    }
    map.size(); drawMap(true); drawButton();
    body.innerHTML = end ? result() : over ? verdict() : intro();
    if (first) document.fonts?.ready.then(() => map.size());
  }

  // ------------------------------------------------------------ Texte unter der Bühne
  const controls = (more = '') => `<div class="row ort-row"><label class="row" style="font-weight:600">Gebiet <select id="ort-region" class="chip">${[['', 'Ganze Welt'], ...Object.entries(REGIONS)].map(([k, n]) => `<option value="${k}" ${S.region === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${more}</div>`;
  const intro = () => `<p class="lead">Sieh dich im Foto um und tippe auf der Karte dorthin, wo es entstanden ist. Entfernung und Punkte siehst du sofort danach.</p>
    ${controls(`<button type="button" class="ghostbtn" id="ort-list">Land aus der Liste wählen</button>${S.spiel.nr || round().tipp ? '<button type="button" class="ghostbtn" id="ort-new">Neu anfangen</button>' : ''}`)}
    <p class="note" style="margin-top:12px">Fünf Fotos aus fünf Ländern, je Foto bis zu 5.000 Punkte. Die Punkte sinken mit der Entfernung etwa so wie auf der Weltkarte im Spiel.${best() ? ` Dein Rekord: ${num(best())}.` : ''}<span class="keys"> Karte: ziehen zum Verschieben, Mausrad zum Zoomen.</span></p>`;
  function verdict() {
    const r = round(), c = BY[r.id], f = Art.fotos(c.id)[photo(r)], [lat, lng, wide, name] = where(f), o = !r.ok && BY[r.land], t = map.near(lat, lng);
    const place = wide ? `Das Foto entstand ${name}. Genauer ist die Stelle nicht bekannt, deshalb ${wide === 1 ? 'gilt 1 km' : `gelten ${wide} km`} Umkreis als Treffer.` : t && t.km < 150 ? `Das Foto entstand ${t.km < 6 ? `bei ${t.name}` : `${num(t.km)} km ${t.dir} von ${t.name}`}.` : '';
    const rare = !BY[r.land] || BY[r.land].special ? ' (kommt in normalen Runden praktisch nicht vor)' : BY[r.land].cov === 'uncommon' ? ' (hat im Spiel nur wenige Aufnahmen)' : '';
    const mine = r.ok ? '' : !r.land ? 'Dein Punkt lag im Meer.' : `Dein Punkt: ${map.name(r.land)}${rare}.`;
    const [diff, ...more] = o ? App.versus(c, o) : [], marks = f.marken.map((m) => Art.stelle(c, m));
    const tips = c.tips.slice(0, 3).map((x) => x.replace(/^!/, ''));
    return `<div class="verdict"><div><h2>${r.ok ? `Richtig, ${esc(App.mit(c))}` : esc(App.es(c))}</h2>
      <p class="lead">${esc(place)}${mine ? ` ${esc(mine)}` : ''}</p>${diff ? `<p class="lead" style="margin-top:8px"><b>So unterscheidest du die beiden:</b> ${esc(diff)}</p>` : ''}${r.ok && r.km > 250 && c.zone ? `<p class="lead" style="margin-top:8px"><b>Wo genau im Land?</b> ${esc(c.zone)}</p>` : ''}
      ${marks.length ? `<div class="chips" style="margin-top:14px" role="group" aria-label="Im Foto zeigen">${marks.map((m, i) => `<button type="button" class="chip" data-mark="${i}">${esc(m.t)}</button>`).join('')}</div>` : ''}
      <ul class="tips" style="margin-top:16px">${[...tips, ...more.slice(0, 2)].map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ul><p class="cred" style="margin-top:14px">${App.credit(f)}</p></div>
      <div class="row"><button type="button" class="btn" data-next>${S.spiel.nr < S.spiel.runden.length - 1 ? 'Nächste Runde' : 'Ergebnis ansehen'}</button><a class="ghostbtn" href="#land-${c.id}">Zum Profil</a>${o && !o.special ? `<button type="button" class="ghostbtn" data-pair="${c.id} ${o.id}">Vergleichen</button>` : ''}</div></div>`;
  }
  function result() {
    const G = S.spiel, right = G.runden.filter((r) => r.ok).length;
    return `<h2>${right} von ${G.runden.length} Ländern richtig</h2><div class="rounds">${G.runden.map((r, i) => `<a class="card" href="#land-${r.id}">${Art.fotos(r.id).length > 1 ? Art.vorschau(r.id, photo(r)) : Art.karte(r.id)}<span class="cland">${Art.flag(r.id)}<span>${i + 1}. ${esc(BY[r.id].name)}</span></span><small>${num(r.pkt)} Punkte, ${miss(r)}${r.ok ? '' : `. Dein Punkt: ${esc(map.name(r.land) || 'im Meer')}`}</small></a>`).join('')}</div>
      ${controls('<button type="button" class="btn" data-next>Neues Spiel</button>')}<p class="note" style="margin-top:12px">Ob das Land stimmte, zählt auch für deinen Lernstand im Training.</p>`;
  }

  // ------------------------------------------------------------ Bedienung
  const open = (on) => { clearTimeout(shut); if (on) panel.classList.toggle('open', stage.classList.contains('over')); else shut = setTimeout(() => { if (!panel.matches(':hover') && !panel.contains(document.querySelector(':focus-visible'))) panel.classList.remove('open'); }, 450); };
  panel.addEventListener('pointerenter', () => open(true));
  panel.addEventListener('pointerleave', () => open(false));
  panel.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) open(true); });
  panel.addEventListener('focusout', () => open(false));
  button.addEventListener('click', () => { if (S.spiel.ende || done()) next(); else submit(); });
  why.addEventListener('click', () => body.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
  // Wird das Fenster am Rechner niedriger oder höher, passt sich die Bühne an
  let wait = 0, tall = innerHeight;
  addEventListener('resize', () => { if (state.view !== 'quiz' || !mouse.matches || innerHeight === tall) return; tall = innerHeight; clearTimeout(wait); wait = setTimeout(() => App.views.quiz.size(), 120); });
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('next' in b.dataset) next();
    else if (b.dataset.mark) { view?.turn(+b.dataset.mark); stage.scrollIntoView({ block: 'start' }); } else if (b.id === 'ort-new') {
      if (b.dataset.sure || !S.spiel.nr) fresh(); else { b.dataset.sure = 1; b.textContent = 'Spiel wirklich abbrechen?'; }
    } else if (b.id === 'ort-list') App.pick({ title: 'Welches Land tippst du?', skip: ['aq'], then: (id) => { guess(...map.centre(id), id); open(true); } });
  });
  body.addEventListener('change', (e) => { if (e.target.id === 'ort-region') { S.region = e.target.value; fresh(); } });
  App.views.quiz = {
    show() { if (!valid()) start(); drawn = ''; draw(); },
    size() { layout(); view?.size(); map?.size(); },
    key(e) { if (e.key === 'Enter' && !e.target.closest('button,a')) { if (S.spiel.ende || done()) next(); else submit(); } },
  };
}
