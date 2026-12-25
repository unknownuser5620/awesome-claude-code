// Landkarte im Quiz: ziehen, zoomen, tippen. Zeichnet Länder, Bundesstaaten, Seen und Orte aus data/atlas.js.
// Karte(host, { label, ontap(lat, lng, land, perTaste) }) → { size(), show(kasten), fit(punkte), zoom(f), pins(liste), lock(an), centre(land), landAt(lat, lng), near(lat, lng), km(…), name(land) }
// pins: [{ lat, lng, art: 'tipp' | 'ziel', text, kurz: Text für schmale Karten, nr, zu: [lat, lng], r: Umkreis in km }]
{
  const { spot, place } = window.Art;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
  const HIGH = 4366, WIDE = 10000, NEAR = 14; // Größe der Karte, größte Vergrößerung in Bildpunkten je Einheit
  const RAD = Math.PI / 180;
  const km = (a, b, c, d) => 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(Math.sin(((c - a) * RAD) / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(((d - b) * RAD) / 2) ** 2)));

  // Formen erst beim ersten Öffnen aufbauen
  let world = null;
  function load() {
    if (world) return world;
    const A = window.ATLAS, k = A.k, names = Object.fromEntries([...window.COUNTRIES, ...window.SPECIALS].map((c) => [c.id, c.name]));
    const land = Object.entries(A.land).map(([id, d]) => ({ id, d: new Path2D(d), box: A.box[id].map((v) => v / k) }));
    for (const l of land) l.size = (l.box[2] - l.box[0]) * (l.box[3] - l.box[1]);
    const towns = A.orte.split(';').map((t) => { const [n, x, y, z, cap] = t.split('|'); return { t: n, x: x / k, y: y / k, z: z / 10, cap: Boolean(cap), kind: 'ort' }; });
    // Kleinstgebiete ohne eigene Form bekommen einen Punkt
    const dots = Object.entries(window.WORLD.points).filter(([id]) => !A.land[id] && names[id]).map(([id, [x, y]]) => ({ id, x, y }));
    const labels = [
      ...Object.entries(A.name).map(([id, [x, y, z, n]]) => ({ t: names[id] || n, x: x / k, y: y / k, z, kind: 'land', id })),
      ...dots.map((d) => ({ t: names[d.id], x: d.x, y: d.y, z: 6, kind: 'land', id: d.id })),
      ...A.staaten.map(([t, x, y, z]) => ({ t, x: x / k, y: y / k, z: z + 0.2, kind: 'staat' })), ...towns,
    ].sort((a, b) => (a.kind === 'land' ? 0 : 1) - (b.kind === 'land' ? 0 : 1) || a.z - b.z);
    world = { k, land, towns, dots, labels, lakes: new Path2D(A.seen), cuts: new Path2D(A.grenzen), name: (id) => names[id] || A.name[id]?.[3] || '', small: [...land].sort((a, b) => a.size - b.size) };
    return world;
  }
  const probe = document.createElement('canvas').getContext('2d');
  // Welches Land liegt an dieser Stelle? Im Wasser zählt das nächste Land im Umkreis reach (Karteneinheiten), so trifft man auch kleine Inseln
  function landAt(lat, lng, reach = 6) {
    const w = load(), [x, y] = spot(lat, lng);
    const at = (a, b) => w.small.find((l) => a >= l.box[0] - 1 && a <= l.box[2] + 1 && b >= l.box[1] - 1 && b <= l.box[3] + 1 && probe.isPointInPath(l.d, a * w.k, b * w.k))?.id;
    const dot = w.dots.map((d) => [Math.hypot(d.x - x, d.y - y), d.id]).sort((a, b) => a[0] - b[0])[0];
    if (dot && dot[0] < 1.6) return dot[1];
    const hit = at(x, y);
    if (hit) return hit;
    for (let r = 0.8; r <= reach; r *= 1.3) {
      if (dot && dot[0] < r) return dot[1];
      for (let i = 0; i < 24; i++) { const h = at(x + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12)); if (h) return h; }
    }
    return '';
  }
  // Nächster Ort mit Entfernung und Himmelsrichtung vom Ort aus gesehen
  function near(lat, lng) {
    const w = load(), [x, y] = spot(lat, lng), list = w.towns.filter((t) => Math.abs(t.x - x) < 90 && Math.abs(t.y - y) < 90).map((t) => { const g = place(t.x, t.y); return { name: t.t, km: km(lat, lng, ...g), g }; }).sort((a, b) => a.km - b.km);
    const t = list[0]; if (!t) return null;
    const dir = Math.atan2((lng - t.g[1]) * Math.cos(lat * RAD), lat - t.g[0]) / RAD;
    return { ...t, dir: ['nördlich', 'nordöstlich', 'östlich', 'südöstlich', 'südlich', 'südwestlich', 'westlich', 'nordwestlich'][Math.round(((dir + 360) % 360) / 45) % 8] };
  }

  const ICON = { in: 'M12 5v14M5 12h14', out: 'M5 12h14', all: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' };
  const tool = (k, name) => `<button type="button" class="tool" data-zoom="${k}" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></button>`;

  window.Karte = (host, { label = 'Landkarte', ontap = null } = {}) => {
    host.innerHTML = `<div class="atlas" tabindex="0" role="application" aria-label="${label}"><canvas aria-hidden="true"></canvas></div><span hidden>${['a-sea', 'a-land', 'a-line', 'a-ink', 'a-soft', 'a-halo', 'hot'].map((n) => `<i data-c="${n.replace('a-', '')}" style="color:var(--${n})"></i>`).join('')}</span><div class="atlas-tools">${tool('in', 'Karte vergrößern')}${tool('out', 'Karte verkleinern')}${tool('all', 'Ganze Karte zeigen')}</div>`;
    const box = host.firstElementChild, canvas = box.firstElementChild, ctx = canvas.getContext('2d'), tools = host.lastElementChild, swatch = host.children[1]; // Farbmuster: light-dark() löst der Browser nur in echten Eigenschaften auf
    let W = 0, H = 0, view = { x: WIDE / 2, y: HIGH / 2, s: 0.05 }, home = () => frame([0, 60, WIDE, 4240]), marks = [], locked = false, raf = 0, anim = 0, free = false;
    const least = () => Math.min(W / WIDE, H / 4240) * 0.98;
    const limit = (v) => {
      v.s = clamp(v.s, least(), NEAR);
      const w = W / v.s / 2, h = H / v.s / 2;
      v.x = clamp(v.x, Math.min(w, WIDE / 2), Math.max(WIDE - w, WIDE / 2)); v.y = clamp(v.y, Math.min(h, HIGH / 2) - 60, Math.max(HIGH - h, HIGH / 2) + 60);
      return v;
    };
    const frame = ([x, y, w, h]) => limit({ x: x + w / 2, y: y + h / 2, s: Math.min(W / w, H / h) });
    const toMap = (px, py) => [view.x + (px - W / 2) / view.s, view.y + (py - H / 2) / view.s];
    // Punkt setzen; je weiter herausgezoomt, desto großzügiger zählt das nächste Land
    const tap = (x, y, key) => { const g = place(clamp(x, 0, WIDE), clamp(y, 0, HIGH)); ontap?.(...g, landAt(...g, Math.max(6, 9 / view.s)), key); };
    const toPx = (x, y) => [W / 2 + (x - view.x) * view.s, H / 2 + (y - view.y) * view.s];

    function paint() {
      raf = 0;
      if (!W || !H || !window.ATLAS) return;
      const w = load(), r = Math.min(3, devicePixelRatio || 1), font = getComputedStyle(box).fontFamily, col = Object.fromEntries([...swatch.children].map((e) => [e.dataset.c, getComputedStyle(e).color]));
      if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
      const c = col, s = view.s, [x0, y0] = toMap(0, 0), [x1, y1] = toMap(W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = c.sea; ctx.fillRect(0, 0, canvas.width, canvas.height);
      const f = (s / w.k) * r;
      ctx.setTransform(f, 0, 0, f, (W / 2 - view.x * s) * r, (H / 2 - view.y * s) * r);
      const seen = w.land.filter((l) => l.box[0] < x1 && l.box[2] > x0 && l.box[1] < y1 && l.box[3] > y0), thin = w.k / s;
      ctx.lineJoin = 'round';
      ctx.fillStyle = c.land; for (const l of seen) ctx.fill(l.d);
      if (s > 0.16) { ctx.strokeStyle = c.line; ctx.globalAlpha = Math.min(0.55, (s - 0.16) * 2); ctx.lineWidth = 0.9 * thin; ctx.stroke(w.cuts); ctx.globalAlpha = 1; }
      ctx.strokeStyle = c.line; ctx.lineWidth = Math.min(1.5, 0.6 + s * 0.8) * thin; for (const l of seen) ctx.stroke(l.d);
      ctx.fillStyle = c.sea; ctx.fill(w.lakes);
      ctx.setTransform(r, 0, 0, r, 0, 0);
      // Winzige Gebiete als Punkt, damit man sie überhaupt sieht
      const tiny = [...seen.filter((l) => Math.max(l.box[2] - l.box[0], l.box[3] - l.box[1]) * s < 5).map((l) => [(l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2]), ...w.dots.map((d) => [d.x, d.y])];
      ctx.fillStyle = c.land; ctx.strokeStyle = c.line; ctx.lineWidth = 1;
      for (const [x, y] of tiny) { const [a, b] = toPx(x, y); if (a < -5 || b < -5 || a > W + 5 || b > H + 5) continue; ctx.beginPath(); ctx.arc(a, b, s > 0.1 ? 3.2 : 1.6, 0, 7); ctx.fill(); ctx.stroke(); }

      // Beschriftung: Wichtiges zuerst, was sich überlappt, bleibt weg
      const z = Math.log2((WIDE * s) / 256), taken = [], put = (a, b, e, d) => { if (a < 2 || b < 2 || e > W - 2 || d > H - 2 || taken.some((t) => a < t[2] && e > t[0] && b < t[3] && d > t[1])) return false; taken.push([a, b, e, d]); return true; };
      const pin = marks.map((m) => { const [a, b] = toPx(...spot(m.lat, m.lng)); return { ...m, a, b }; });
      for (const p of pin) taken.push(p.art === 'tipp' ? [p.a - 13, p.b - 34, p.a + 13, p.b + 4] : [p.a - 14, p.b - 14, p.a + 14, p.b + 14]);
      const o = box.getBoundingClientRect(), t0 = tools.getBoundingClientRect(); if (t0.width) taken.push([t0.left - o.left - 4, t0.top - o.top - 4, t0.right - o.left + 4, t0.bottom - o.top + 4]);
      ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      // Hinweis an den Punkten: „Dein Tipp“ und der echte Ort
      const notes = [];
      for (const p of pin.filter((m) => m.text)) {
        ctx.font = `700 14px ${font}`;
        if (p.kurz && ctx.measureText(p.text).width > W * 0.6) p.text = p.kurz;
        const t = ctx.measureText(p.text).width + 14, up = p.art === 'tipp' ? -48 : -28, dn = p.art === 'tipp' ? 18 : 28;
        for (const [a, b] of [[p.a - t / 2, p.b + up], [p.a - t / 2, p.b + dn], [p.a + 18, p.b - 8], [p.a - t - 18, p.b - 8], [clamp(p.a - t / 2, 4, W - t - 4), p.b + up], [clamp(p.a - t / 2, 4, W - t - 4), p.b + dn]]) if (put(a, b - 12, a + t, b + 12)) { notes.push([p, a, b, t]); break; }
      }
      // Namen weichen der Verbindungslinie aus
      for (const p of pin) if (p.zu) { const [a, b] = toPx(...spot(...p.zu)), n = Math.min(80, Math.ceil(Math.hypot(a - p.a, b - p.b) / 12)); for (let i = 1; i < n; i++) { const x = p.a + ((a - p.a) * i) / n, y = p.b + ((b - p.b) * i) / n; taken.push([x - 3, y - 3, x + 3, y + 3]); } }
      const style = { land: [z > 4.2 ? 16 : z > 2.4 ? 14 : 12.5, 700, c.ink], staat: [12.5, 600, c.soft], ort: [12.5, 400, c.ink] };
      let last = '';
      for (const l of w.labels) {
        if (l.z > z + (l.kind === 'ort' ? -0.35 : l.kind === 'land' ? 1.15 : 0.75) || l.x < x0 || l.x > x1 || l.y < y0 || l.y > y1 || (l.kind === 'staat' && z < 4) || (l.kind === 'land' && notes.some(([p]) => p.text.endsWith(l.t)))) continue; // was schon am Punkt steht, nicht doppelt
        const [size, weight, ink] = style[l.kind], bold = l.cap ? 600 : weight, set = `${bold} ${size}px ${font}`, [a, b] = toPx(l.x, l.y);
        if (set !== last) { ctx.font = set; last = set; }
        const t = ctx.measureText(l.t).width;
        ctx.strokeStyle = c.halo; ctx.lineWidth = 3; ctx.fillStyle = ink;
        if (l.kind === 'ort') {
          const right = put(a - 4, b - 8, a + t + 9, b + 8), left = !right && put(a - t - 9, b - 8, a + 4, b + 8);
          if (!right && !left) continue;
          ctx.beginPath(); ctx.arc(a, b, l.cap ? 3 : 2.2, 0, 7); ctx.fill(); if (l.cap) { ctx.lineWidth = 1.2; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(a, b, 5, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = c.halo; }
          const tx = right ? a + (l.cap ? 9 : 6) : a - t - (l.cap ? 9 : 6); ctx.strokeText(l.t, tx, b + 1); ctx.fillText(l.t, tx, b + 1);
        } else if (put(a - t / 2 - 3, b - size / 2 - 2, a + t / 2 + 3, b + size / 2 + 2)) { ctx.strokeText(l.t, a - t / 2, b + 1); ctx.fillText(l.t, a - t / 2, b + 1); }
      }

      // Umkreis, Verbindungslinie, Punkte
      for (const p of pin) if (p.r) { const [, e] = toPx(...spot(p.lat + p.r / 111.2, p.lng)); ctx.beginPath(); ctx.arc(p.a, p.b, Math.max(4, p.b - e), 0, 7); ctx.globalAlpha = 0.22; ctx.fillStyle = c.hot; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c.hot; ctx.lineWidth = 2; ctx.stroke(); }
      for (const p of pin) if (p.zu) { const [a, b] = toPx(...spot(...p.zu)); ctx.beginPath(); ctx.moveTo(p.a, p.b); ctx.lineTo(a, b); ctx.strokeStyle = c.halo; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([7, 6]); ctx.strokeStyle = c.ink; ctx.lineWidth = 2.2; ctx.stroke(); ctx.setLineDash([]); }
      for (const p of [...pin].sort((a, b) => a.b - b.b)) {
        ctx.beginPath();
        if (p.art === 'tipp') { ctx.moveTo(p.a, p.b); ctx.bezierCurveTo(p.a - 3, p.b - 9, p.a - 11, p.b - 13, p.a - 11, p.b - 21); ctx.arc(p.a, p.b - 21, 11, Math.PI, 0); ctx.bezierCurveTo(p.a + 11, p.b - 13, p.a + 3, p.b - 9, p.a, p.b); } else ctx.arc(p.a, p.b, 11, 0, 7);
        ctx.fillStyle = p.art === 'tipp' ? c.hot : '#0b4ea2'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath();
        if (p.nr) { ctx.font = `800 13px ${font}`; ctx.textAlign = 'center'; ctx.fillText(p.nr, p.a, p.b + (p.art === 'tipp' ? -20 : 1)); ctx.textAlign = 'start'; } else if (p.art === 'tipp') { ctx.arc(p.a, p.b - 21, 4, 0, 7); ctx.fill(); } else { ctx.moveTo(p.a - 3.5, p.b + 6); ctx.lineTo(p.a - 3.5, p.b - 6.5); ctx.lineTo(p.a + 5.5, p.b - 2.5); ctx.lineTo(p.a - 1.5, p.b + 0.5); ctx.lineTo(p.a - 1.5, p.b + 6); ctx.fill(); }
      }
      for (const [p, a, b, t] of notes) { ctx.fillStyle = p.art === 'tipp' ? c.hot : '#0b4ea2'; ctx.beginPath(); ctx.roundRect(a, b - 12, t, 24, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 14px ${font}`; ctx.fillText(p.text, a + 7, b + 1); }
      // Fadenkreuz beim Bedienen mit der Tastatur
      if (!locked && box.matches(':focus-visible')) { ctx.beginPath(); ctx.moveTo(W / 2 - 14, H / 2); ctx.lineTo(W / 2 + 14, H / 2); ctx.moveTo(W / 2, H / 2 - 14); ctx.lineTo(W / 2, H / 2 + 14); ctx.strokeStyle = c.halo; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = c.ink; ctx.lineWidth = 2; ctx.stroke(); }
    }
    const later = () => { if (!raf) raf = requestAnimationFrame(paint); };

    // Ausschnitt ändern, auf Wunsch mit weichem Übergang
    function go(to, ms = 0) {
      cancelAnimationFrame(anim); limit(to);
      if (!ms || calm.matches || !W) { view = to; later(); return; }
      const from = { ...view }, t0 = performance.now(), a = Math.log(from.s), b = Math.log(to.s);
      const step = (now) => {
        const q = Math.min(1, (now - t0) / ms), e = 1 - (1 - q) ** 3;
        view = limit({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, s: Math.exp(a + (b - a) * e) }); paint();
        if (q < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }
    function zoom(f, px = W / 2, py = H / 2, ms = 0) {
      const [x, y] = toMap(px, py), s = clamp(view.s * f, least(), NEAR);
      free = true; go({ s, x: x - (px - W / 2) / s, y: y - (py - H / 2) / s }, ms);
    }

    // ---------------------------------------------------------- Maus, Finger, Tasten
    const hold = new Map();
    let moved = 0, spread = 0, tapped = 0, start = null;
    const at = (e) => { const o = box.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; };
    box.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      if (!hold.size) { moved = 0; start = at(e); }
      hold.set(e.pointerId, at(e)); spread = 0; cancelAnimationFrame(anim);
      try { box.setPointerCapture(e.pointerId); } catch { /* Zeiger schon losgelassen */ }
    });
    box.addEventListener('pointermove', (e) => {
      const p = hold.get(e.pointerId); if (!p) return;
      const q = at(e); hold.set(e.pointerId, q);
      if (hold.size === 2) {
        const [a, b] = [...hold.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (spread) { zoom(d / spread[0], ...spread[1]); view.x -= (m[0] - spread[1][0]) / view.s; view.y -= (m[1] - spread[1][1]) / view.s; limit(view); }
        spread = [d, m]; moved = 99; later(); return;
      }
      moved = Math.max(moved, Math.hypot(q[0] - start[0], q[1] - start[1]));
      if (moved < 6) return;
      box.classList.add('held'); free = true;
      view.x -= (q[0] - p[0]) / view.s; view.y -= (q[1] - p[1]) / view.s; limit(view); later();
    });
    const up = (e) => {
      if (!hold.delete(e.pointerId)) return;
      spread = 0;
      if (hold.size) return;
      box.classList.remove('held');
      if (e.type !== 'pointerup' || moved >= 6) return;
      const [px, py] = at(e), now = performance.now();
      if (now - tapped < 320) { tapped = 0; zoom(2.2, px, py, 260); return; } // zweimal tippen vergrößert
      tapped = now;
      if (!locked) tap(...toMap(px, py), false);
    };
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(k, up);
    box.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0032), ...at(e)); }, { passive: false });
    box.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (d) { stop(); free = true; const n = (e.shiftKey ? 12 : 60) / view.s; go({ ...view, x: view.x + d[0] * n, y: view.y + d[1] * n }); } else if (e.key === '+' || e.key === '-') { stop(); zoom(e.key === '+' ? 1.5 : 1 / 1.5, undefined, undefined, 160); } else if ((e.key === 'Enter' || e.key === ' ') && !locked) { stop(); tap(view.x, view.y, true); }
    });
    box.addEventListener('focus', later); box.addEventListener('blur', later);
    tools.addEventListener('click', (e) => { const k = e.target.closest('[data-zoom]')?.dataset.zoom; if (k === 'in') zoom(1.8, undefined, undefined, 220); else if (k === 'out') zoom(1 / 1.8, undefined, undefined, 220); else if (k === 'all') { free = false; go(home(), 320); } });

    // Neue Größe: Solange niemand gezoomt hat, bleibt der Startausschnitt eingepasst, sonst die Bildmitte
    function size() {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      if (w === W && h === H) { later(); return; }
      if (W) view.s *= Math.sqrt((w * h) / (W * H)); // derselbe Ausschnitt bleibt sichtbar
      const old = W; W = w; H = h;
      if (!old || !free) view = home(); else limit(view);
      cancelAnimationFrame(raf); paint();
    }
    new ResizeObserver(size).observe(box);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', later);
    new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    return {
      box, size, zoom, landAt, near, km,
      name: (id) => load().name(id),
      // Startausschnitt setzen, etwa für ein Gebiet
      show(kasten, ms = 0) { home = () => frame(kasten); free = false; if (W) go(home(), ms); },
      // So zoomen, dass alle Punkte zu sehen sind
      fit(list, ms = 0, close = 120) {
        const p = list.map(([a, b]) => spot(a, b)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
        const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        home = () => {
          const side = clamp(W * 0.14, 48, 110), up = clamp(H * 0.17, 66, 110), dn = clamp(H * 0.13, 40, 90); // Rand für Nadel, Beschriftung und etwas Umgebung
          const s = Math.min((W - 2 * side) / Math.max(w, close), (H - up - dn) / Math.max(h, close * 0.5), NEAR);
          return limit({ s, x: x + w / 2, y: y + h / 2 - (up - dn) / 2 / s });
        };
        free = false; if (W) go(home(), ms);
      },
      // Mitte eines Landes und Ausschnitt dazu, für die Wahl aus der Liste
      centre(id, ms = 320) {
        const w = load(), n = window.ATLAS.name[id], l = w.land.find((v) => v.id === id), d = w.dots.find((v) => v.id === id);
        let [x, y] = n ? [n[0] / w.k, n[1] / w.k] : [d.x, d.y];
        const b = l ? l.box : [x, y, x, y], on = (p, q) => probe.isPointInPath(l.d, p * w.k, q * w.k);
        // Steht der Name im Wasser, etwa zwischen zwei Inseln, zählt die nächste Stelle an Land
        if (l && !on(x, y)) { let best = Infinity; const [p0, q0] = [x, y]; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { const p = b[0] + ((b[2] - b[0]) * i) / 40, q = b[1] + ((b[3] - b[1]) * j) / 40, e = Math.hypot(p - p0, q - q0); if (e < best && on(p, q)) { best = e; x = p; y = q; } } }
        free = true; go(frame([Math.min(b[0], x - 40), Math.min(b[1], y - 30), Math.max(b[2] - b[0], 80), Math.max(b[3] - b[1], 60)]), ms);
        return place(x, y);
      },
      pins(list) { marks = list; later(); },
      lock(on) { locked = on; box.classList.toggle('locked', on); },
    };
  };
}
