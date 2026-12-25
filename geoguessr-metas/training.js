// Training: drei Übungen, Wiederholung der Länder, die noch nicht sitzen, und der Lernstand je Land.
{
  const { App, Clues, Art } = window;
  const { $, esc, state, BY, COUNTRIES, REGIONS, PARTS, SAME } = App;
  const { text, low1, scripts, SCRIPTS, tokens, label } = Clues;
  const MODES = { szene: ['Straßenfoto', 'Ein Foto oder Rundblick, vier Länder'], merkmal: ['Einzelmerkmal', 'Nur ein Ausschnitt, etwa ein Schild oder Pfosten'], hinweise: ['Hinweis für Hinweis', 'Je früher erkannt, desto mehr Punkte'] };
  const Q = state.quiz;
  const fair = (k, c) => SAME[k](c) && App.crop(k, c.id, true) >= 0 && App.twins(k, c).length < (k === 'pole' ? 14 : 60) && !(k === 'stop' && c.stop === 'STOP') && !App.dull(k, c.id);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const usual = COUNTRIES.filter((c) => c.cov !== 'uncommon'), seen = usual.filter((c) => Art.fotos(c.id).length);
  const pool = () => { const all = Q.mode === 'hinweise' ? usual : seen, near = all.filter((c) => !Q.region || c.region === Q.region); return near.length ? near : all; };

  // Länder, die noch nicht sitzen, kommen häufiger dran
  function draw(list) {
    const w = list.map((c) => { const [n = 0, , run = 0] = state.progress[c.id] || []; return c.id === Q.q?.id ? 0 : !n ? 4 : run >= 2 ? 1 : 7; });
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    return list[w.findIndex((v) => (x -= v) < 0)] || list[0];
  }
  // Ähnliche Länder sind die besten falschen Antworten
  const near = (a, b) => (a.region === b.region ? 2 : 0) + (a.mix?.[b.id] || b.mix?.[a.id] ? 3 : 0) + (a.side === b.side ? 1 : 0) + PARTS.filter(([k]) => SAME[k](a) && SAME[k](a) === SAME[k](b)).length * 0.6;
  const rivals = (c, list, n = 3) => shuffle(list.filter((o) => o !== c).map((o) => [near(c, o) + Math.random() * 1.6, o]).sort((x, y) => y[0] - x[0]).slice(0, n + 2)).slice(0, n).map((x) => x[1]);

  function make() {
    const list = pool(), wide = list.length >= 8 ? list : usual;
    let c = draw(list), q = { mode: Q.mode, id: c.id, answer: null, step: 1 };
    if (Q.mode === 'merkmal') {
      // Merkmal suchen, das unter den Antworten nur einmal vorkommt
      for (let i = 0; i < 40; i++) {
        const parts = shuffle(PARTS.map((p) => p[0]).filter((k) => fair(k, c)));
        const k = parts[0];
        if (k) {
          const clue = { line: 'center' }[k] || k, mine = SAME[k](c);
          const v = Clues.first(k === 'line' ? c.line.c : c[k]).replace('#', '');
          const others = wide.filter((o) => o !== c && SAME[k](o) && SAME[k](o) !== mine && (k === 'plate' || k === 'line' || !Clues.BY_ID[clue].of(o).some((t) => t.v === v)));
          if (others.length >= 3) { q = { ...q, id: c.id, part: k, crop: App.crop(k, c.id, true), opts: shuffle([c, ...rivals(c, others)]).map((o) => o.id) }; break; }
        }
        c = draw(list);
      }
    }
    if (Q.mode === 'szene' || (Q.mode === 'merkmal' && !q.opts)) q = { ...q, id: c.id, mode: 'szene', foto: pick(Art.fotos(c.id).map((f, i) => i)), opts: shuffle([c, ...rivals(c, wide)]).map((o) => o.id) };
    Q.q = q; App.save();
  }

  // Vom Allgemeinen zum Eindeutigen
  function steps(c) {
    const other = scripts(c).filter((t) => !t.maybe && t.v !== 'latin').map((t) => SCRIPTS[t.v][0]);
    const land = tokens(c.feat).filter((t) => !t.maybe).slice(0, 4).map((t) => label('feat', t.v));
    const tips = c.tips.filter((t) => !t.startsWith('!'));
    return [
      `Hier wird ${c.side === 'l' ? 'links' : 'rechts'} gefahren. Die Sonne steht mittags ${App.sun(c)}.`,
      `Landschaft: ${App.list(land.map((x, i) => (i ? low1(x) : x)))}.`,
      `Schrift auf Schildern: ${other.length ? App.list(other) : 'Lateinisch'}. Kennzeichen: ${text('plate', c)}.`,
      ...[...tips].reverse().slice(-4),
    ];
  }

  function solve(id) {
    const q = Q.q, c = BY[q.id], ok = id === q.id;
    if (q.answer) return;
    if (q.mode === 'hinweise' && !ok) {
      q.wrong = [...(q.wrong || []), id];
      if (q.step < steps(c).length) { q.step++; App.save(); render(); return; }
    }
    q.answer = id || '-';
    const [n = 0, r = 0, run = 0] = state.progress[c.id] || [];
    state.progress[c.id] = [n + 1, r + (ok ? 1 : 0), ok ? run + 1 : 0];
    if (id && !ok && BY[id] && !BY[id].special) { const [a = 0, b = 0] = state.progress[id] || []; if (a) state.progress[id] = [a, b, 0]; }
    Q.total++; if (ok) { Q.right++; Q.streak++; Q.best = Math.max(Q.best, Q.streak); } else Q.streak = 0;
    App.save(); render();
    $('#quiz-next')?.focus({ preventScroll: true });
    const v = $('#quiz-verdict'); if (v && v.getBoundingClientRect().bottom > innerHeight) v.scrollIntoView({ block: 'nearest' });
  }

  function verdict() {
    const q = Q.q, c = BY[q.id], ok = q.answer === q.id, other = !ok && BY[q.answer];
    const [first, ...more] = other ? App.versus(c, other) : [];
    const tips = c.tips.slice(0, 3).map((t) => t.replace(/^!/, ''));
    return `<div class="verdict" id="quiz-verdict"><div><h2>${ok ? `Richtig, ${esc(App.mit(c))}` : esc(App.es(c))}</h2>
      ${first ? `<p class="lead"><b>So unterscheidest du die beiden:</b> ${esc(first)}</p>` : ''}
      ${q.mode === 'szene' ? `<p class="cred" style="margin-bottom:6px">${App.credit(Art.fotos(c.id)[q.foto])}</p>` : ''}<ul class="tips">${[...tips, ...more.slice(0, 2)].map((t) => `<li><span>${esc(t)}</span></li>`).join('')}</ul></div>
      <div class="row"><button type="button" class="btn" id="quiz-next">Nächstes Land</button><a class="ghostbtn" href="#land-${c.id}">Zum Profil</a>${other && !other.special ? `<button type="button" class="ghostbtn" data-pair="${c.id} ${other.id}">Vergleichen</button>` : ''}</div></div>`;
  }
  const answers = () => {
    const q = Q.q, done = Boolean(q.answer);
    return `<div class="answers">${q.opts.map((id) => `<button type="button" class="answer ${done && id === q.id ? 'right' : ''} ${done && id === q.answer && id !== q.id ? 'wrong' : ''}" data-answer="${id}" ${done ? 'disabled' : ''}>${Art.flag(id)}<span>${esc(BY[id].name)}${done && id === q.id ? '<small>richtig</small>' : done && id === q.answer ? '<small>deine Antwort</small>' : ''}</span></button>`).join('')}</div>`;
  };
  const controls = () => `<div class="head" style="margin:26px 0 0"><div class="chips" role="group" aria-label="Übung">${Object.entries(MODES).map(([k, [n]]) => `<button type="button" class="chip" data-mode="${k}" aria-pressed="${Q.mode === k}">${n}</button>`).join('')}</div>
    <label class="row" style="font-weight:600">Region <select id="quiz-region" class="chip">${[['', 'Alle'], ...Object.entries(REGIONS)].map(([k, n]) => `<option value="${k}" ${Q.region === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>`;

  // Beim Auflösen bleibt das Foto stehen und bekommt nur seine Beschriftungen
  let view = null, drawn = null;
  const tall = (w) => Math.round(Math.max(300, Math.min(620, w * (w < 700 ? 0.86 : 0.43), innerHeight - 280)));
  function stage() {
    const q = Q.q, c = BY[q.id], el = $('#quiz-stage'), done = Boolean(q.answer);
    el.classList.toggle('flatblue', q.mode !== 'szene');
    if (q.mode === 'szene') {
      if (drawn !== q) {
        el.innerHTML = '<div class="gantry quiz"></div><div class="picture"></div>';
        view = App.look($('.picture', el), c, q.foto, { marks: false, toggle: false, alt: 'Straßenfoto aus dem gesuchten Land', height: tall, keep: [$('.gantry', el)] });
        drawn = q;
      }
      $('.gantry', el).innerHTML = `<div class="town">${done ? Art.flag(c.id) : ''}<span><h1>${done ? esc(c.name) : 'Welches Land ist das?'}</h1><small>${done ? esc(REGIONS[c.region]) : Art.fotos(c.id)[q.foto].art === 'pano' ? 'Rundblick: ziehen zum Umsehen' : 'Achte auf Straße, Schilder und Häuser'}</small></span></div>`;
      if (done) view.tags(Art.fotos(c.id)[q.foto].marken.map((m) => ({ ...Art.stelle(c, m), href: '' })), true);
      return;
    }
    drawn = view = null;
    if (q.mode === 'merkmal') {
      const name = PARTS.find((p) => p[0] === q.part)[1], sorry = { plate: 'dieses Kennzeichen', bollard: 'diesen Leitpfosten', pole: 'diesen Strommast', line: 'diese Linien', dir: 'diese Wegweiser', chev: 'diesen Kurvenpfeil', warn: 'dieses Warnschild', stop: 'dieses Stoppschild' }[q.part];
      el.innerHTML = `<div class="quizpad"><h1>${done ? `${esc(name)}: ${esc(c.name)}` : `Wo findest du ${sorry}?`}</h1><div class="single">${Art.kachel(c.id, q.crop, { name: done ? `${name} in ${c.name}` : `${name}, Land noch nicht verraten` })}</div></div>`;
    } else {
      const all = steps(c), pts = all.length - q.step + 1;
      el.innerHTML = `<div class="quizpad"><h1>${done ? esc(c.name) : 'Welches Land ist das?'}</h1><ul class="steps">${all.slice(0, done ? all.length : q.step).map((t) => `<li>${esc(t)}</li>`).join('')}${done ? '' : `<li class="next">${q.wrong?.length ? `Nicht richtig: ${esc(App.list(q.wrong.map((id) => BY[id].name)))}. ` : ''}Jetzt ${pts === 1 ? 'noch 1 Punkt' : `${pts} Punkte`} möglich.</li>`}</ul>${done ? '' : `<div class="row"><button type="button" class="btn" id="quiz-guess">Land tippen</button>${q.step < all.length ? '<button type="button" class="ghostbtn" id="quiz-more">Nächster Hinweis</button>' : '<button type="button" class="ghostbtn" id="quiz-give">Auflösen</button>'}</div>`}</div>`;
    }
  }
  let world = null, doc = null, sent = '', busy = false, later = 0;
  function progress() {
    const P = state.progress, sure = COUNTRIES.filter((c) => P[c.id]?.[2] >= 2).length;
    $('#quiz-progress').innerHTML = `<div class="head" style="margin:0"><h2>${sure} von 125 Ländern sitzen</h2>${Object.keys(P).length ? '<button type="button" class="ghostbtn" id="quiz-reset">Lernstand zurücksetzen</button>' : ''}</div><p class="note">Ein Land sitzt, wenn du es zweimal in Folge erkennst. Unsichere Länder kommen öfter dran.${doc ? ' Dein Lernstand ist auf all deinen Geräten gleich, und nur du siehst ihn.' : ''}</p>
      <div class="stats"><div class="world" id="quiz-map"></div><div class="bars">${Object.entries(REGIONS).map(([k, n]) => { const l = COUNTRIES.filter((c) => c.region === k), a = l.filter((c) => P[c.id]?.[2] >= 2).length, b = l.filter((c) => P[c.id] && !(P[c.id][2] >= 2)).length; return `<div><span>${n}</span><span>${a} von ${l.length}</span><span class="track"><i style="width:${(a / l.length) * 100}%"></i><i style="width:${(b / l.length) * 100}%"></i></span></div>`; }).join('')}</div></div>`;
    world = Art.map($('#quiz-map'));
    world.paint((id) => (!BY[id] || BY[id].special ? 'rest' : P[id]?.[2] >= 2 ? 'cover' : P[id] ? 'half' : 'dim'));
    world.region(Q.region);
  }
  function render() {
    // Eine gemerkte Frage gilt nur weiter, wenn es ihr Bild und ihre Antworten noch gibt
    if (!MODES[Q.mode]) Q.mode = 'szene';
    if (!REGIONS[Q.region]) Q.region = '';
    const q0 = Q.q, fits = q0 && BY[q0.id] && (q0.mode === 'hinweise' || q0.opts?.every((id) => BY[id])) && (q0.mode === Q.mode || (Q.mode === 'merkmal' && q0.mode === 'szene'));
    if (!fits || (q0.mode === 'szene' && !Art.fotos(q0.id)[q0.foto]) || (q0.mode === 'merkmal' && App.crop(q0.part, q0.id, true) !== q0.crop)) make();
    stage();
    const q = Q.q, pct = Q.total ? ` (${Math.round((Q.right / Q.total) * 100)} %)` : '';
    $('#quiz-body').innerHTML = `${q.opts ? answers() : ''}${q.answer ? verdict() : ''}${controls()}
      <p class="note" style="margin-top:12px">${MODES[Q.mode][1]}. ${Q.total ? `Bisher ${Q.right} von ${Q.total} richtig${pct}. Serie ${Q.streak}, Rekord ${Q.best}.` : ''}<span class="keys"> Mit Tastatur: 1 bis 4 antwortet, Enter geht weiter.</span></p>`;
    progress();
  }
  const next = () => { make(); render(); scrollTo({ top: 0, behavior: 'instant' }); };
  const root = $('[data-view=training]');
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.answer) solve(b.dataset.answer);
    else if (b.dataset.mode) { Q.mode = b.dataset.mode; Q.q = null; next(); }
    else if (b.id === 'quiz-next') next();
    else if (b.id === 'quiz-guess') App.pick({ title: 'Welches Land ist es?', all: false, skip: Q.q.wrong || [], then: solve });
    else if (b.id === 'quiz-more') { Q.q.step++; App.save(); render(); }
    else if (b.id === 'quiz-give') solve('');
    else if (b.id === 'quiz-reset') {
      if (b.dataset.sure) { state.progress = {}; state.cleared = Date.now(); Object.assign(Q, { right: 0, total: 0, streak: 0, best: 0 }); App.save(); render(); } else { b.dataset.sure = 1; b.textContent = 'Wirklich alles löschen?'; }
    }
  });
  root.addEventListener('change', (e) => { if (e.target.id === 'quiz-region') { Q.region = e.target.value; Q.q = null; next(); } });
  App.views.training = {
    show() { drawn = null; render(); }, size() { if (view) view.size(); else stage(); },
    key(e) {
      const q = Q.q;
      if (q?.opts && !q.answer && /^[1-4]$/.test(e.key)) solve(q.opts[e.key - 1]);
      else if (q?.answer && e.key === 'Enter' && !e.target.closest('button,a')) next();
    },
  };

  // ------------------------------------------------------------ Lernstand auf allen Geräten (nur auf claude.ai, privat je Person)
  const pack = () => ({ progress: state.progress, best: Q.best, cleared: state.cleared, orte: state.ort.rekord });
  // Je Land gewinnt der Stand mit mehr Übungen; ein Zurücksetzen gilt überall
  function join(d) {
    for (const k of ['welt', ...Object.keys(REGIONS)]) { const n = Number(d.orte?.[k]) || 0; if (n > (state.ort.rekord[k] || 0)) state.ort.rekord[k] = n; } // beste Punktzahl im Quiz
    if ((d.cleared || 0) < state.cleared) return;
    if ((d.cleared || 0) > state.cleared) { state.progress = {}; Q.best = 0; state.cleared = d.cleared; }
    for (const [k, v] of Object.entries(d.progress || {})) if (BY[k] && Array.isArray(v) && (v[0] || 0) > (state.progress[k]?.[0] || 0)) state.progress[k] = v.slice(0, 3).map((n) => Number(n) || 0);
    Q.best = Math.max(Q.best, Number(d.best) || 0);
  }
  App.sync = () => { if (!doc) return; clearTimeout(later); later = setTimeout(push, 1500); };
  async function push(again) {
    const s = JSON.stringify(pack());
    if (!doc || busy || s === sent) return;
    busy = true;
    try { await doc.set(JSON.parse(s)); sent = s; } catch (e) {
      if (again === true || e?.code !== 'unavailable') doc = null; else setTimeout(() => push(true), 3000 + Math.random() * 3000);
    }
    busy = false;
    if (doc && sent === s && JSON.stringify(pack()) !== s) App.sync();
  }
  App.ready = async () => {
    try {
      const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      const id = await user?.id?.();
      if (!db || !id) return;
      const ref = db.doc(`data/users/${id}/training`);
      ref.onSnapshot((snap) => {
        const before = JSON.stringify(pack());
        if (snap.exists) join(snap.data());
        // Erst schreiben, wenn der gespeicherte Stand sicher bekannt ist
        const first = !doc && !snap.metadata?.fromCache;
        if (first) { doc = ref; sent = snap.exists ? JSON.stringify(snap.data()) : ''; }
        if (JSON.stringify(pack()) !== before) { try { localStorage.setItem('geo-metas-1', JSON.stringify(state)); } catch { /* ohne Speicher */ } }
        if (state.view === 'training' && (first || JSON.stringify(pack()) !== before)) progress();
      }, () => { doc = null; });
    } catch { /* ohne Anmeldung bleibt der Lernstand in diesem Browser */ }
  };
}
