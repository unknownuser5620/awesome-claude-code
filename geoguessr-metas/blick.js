// Bildbetrachter: zeigt Straßenfotos und drehbare Rundblicke (360°) und hält die Beschriftungen am richtigen Ort.
// Blick(host, { foto, src, alt, tags, keep, height, labels, onlabels }) → { turn(i), tags(liste), zoom(f), size(), end() }
// foto: Eintrag aus data/fotos.js { art: 'pano' | 'foto', w, h, start, nord }   tags: [{ x, y, b, t, d, href }], x/y/b in Prozent des Bildes
// keep: Elemente über dem Bild, die nicht von Beschriftungen verdeckt werden sollen
{
  const RAD = Math.PI / 180, TOP = 60, BOTTOM = -50; // sichtbarer Bereich der Rundblicke in Grad
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
  const wrap = (d) => ((d % 360) + 540) % 360 - 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ------------------------------------------------------------ Rundblick mit WebGL; Zeichenflächen werden wiederverwendet
  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t;uniform vec2 f;uniform vec2 a;
void main(){vec3 d=normalize(vec3(v*f,1.));float s=sin(a.y),k=cos(a.y),y=d.y*k+d.z*s,z=d.z*k-d.y*s;
float lon=atan(d.x,z)+a.x,lat=asin(clamp(y,-1.,1.));
gl_FragColor=vec4(texture2D(t,vec2(fract(lon/6.28318531),clamp((${(TOP * RAD).toFixed(6)}-lat)/${((TOP - BOTTOM) * RAD).toFixed(6)},.001,.999))).rgb,1.);}`;
  const spare = [];
  let broken = false;
  function lens() {
    if (broken) return null;
    if (spare.length) return spare.pop();
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) { broken = true; return null; }
    const prog = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { broken = true; return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    return { canvas, gl, f: gl.getUniformLocation(prog, 'f'), a: gl.getUniformLocation(prog, 'a') };
  }

  const ICON = { in: 'M12 5v14M5 12h14', out: 'M5 12h14', tag: 'M3 5h9l9 7-9 7H3zM7.500 12h.01' };
  const tool = (k, name, extra = '') => `<button type="button" class="tool" data-tool="${k}" aria-label="${name}" title="${name}" ${extra}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></button>`;

  window.Blick = (host, { foto, src, alt = '', tags = [], keep = [], height = 0, labels = true, onlabels = null } = {}) => {
    const pano = foto.art === 'pano';
    let W = 0, H = 0, live = true, view = pano ? { yaw: (foto.start ?? 50) * 3.6, pitch: -2, fov: 0 } : { x: 50, y: 50, k: 1 }, list = tags, show = labels, ready = false, raf = 0, rest = 0, moving = false, hot = -1;
    host.innerHTML = `<div class="blick ${pano ? 'is-pano' : ''}" tabindex="0" role="group" aria-label="${esc(alt || (pano ? 'Rundblick' : 'Straßenfoto'))}. ${pano ? 'Mit Pfeiltasten oder Ziehen umsehen' : 'Mit Pfeiltasten oder Ziehen verschieben'}">
      <div class="film"></div><svg class="leads" aria-hidden="true"></svg><div class="tags"></div>
      <div class="tools">${pano ? '<span class="north" aria-hidden="true"><i></i></span>' : ''}${onlabels ? tool('tag', 'Beschriftung', `aria-pressed="${show}"`) : ''}${tool('in', 'Vergrößern')}${tool('out', 'Verkleinern')}</div></div>`;
    const box = host.firstElementChild, film = box.children[0], leads = box.children[1], layer = box.children[2], tools = box.children[3], compass = tools.querySelector('.north i');
    const img = new Image();
    img.decoding = 'async'; img.alt = ''; img.draggable = false;
    let gl = null;

    // Vom Bildpunkt (Prozent) zum Bildschirmpunkt; null = gerade nicht zu sehen
    const half = () => { const v = Math.tan((view.fov * RAD) / 2); return [(v * W) / H, v]; };
    const base = () => Math.max(W / foto.w, H / foto.h);
    const scale = () => base() * (pano ? 1 : view.k);
    function project(x, y) {
      if (!pano) { const s = scale(); return [W / 2 + ((x - view.x) / 100) * foto.w * s, H / 2 + ((y - view.y) / 100) * foto.h * s]; }
      const [fx, fy] = half(), yaw = wrap(x * 3.6 - view.yaw) * RAD, pitch = (TOP - (y * (TOP - BOTTOM)) / 100) * RAD, q = view.pitch * RAD;
      if (!gl) return [W / 2 + (yaw / RAD / flatWide()) * W, H / 2 - ((pitch / RAD - view.pitch) / view.fov) * H];
      const cx = Math.sin(yaw) * Math.cos(pitch), cy = Math.sin(pitch), cz = Math.cos(yaw) * Math.cos(pitch);
      const Y = cy * Math.cos(q) - cz * Math.sin(q), Z = cz * Math.cos(q) + cy * Math.sin(q);
      return Z < 0.05 ? null : [W / 2 + (cx / Z / fx) * (W / 2), H / 2 - (Y / Z / fy) * (H / 2)];
    }
    const flatWide = () => (view.fov * W) / H;
    // Breite eines Teils auf dem Schirm (b in Prozent der Bildbreite)
    const wide = (b) => (pano ? (Math.tan(Math.min(60, (b * 3.6) / 2) * RAD) / half()[0]) * W : (b / 100) * foto.w * scale());

    function limit() {
      if (pano) { view.fov = clamp(view.fov, 24, 74); view.pitch = clamp(view.pitch, BOTTOM + view.fov / 2, TOP - view.fov / 2); return; }
      view.k = clamp(view.k, 1, 3.2);
      const s = scale(), mx = (W / 2 / (foto.w * s)) * 100, my = (H / 2 / (foto.h * s)) * 100;
      view.x = clamp(view.x, mx, 100 - mx); view.y = clamp(view.y, my, 100 - my);
    }
    function paint() {
      if (!live || !W) return;
      limit();
      if (pano && gl) {
        const r = Math.min(2, devicePixelRatio || 1), w = Math.round(W * r), h = Math.round(H * r), c = gl.canvas, g = gl.gl;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        g.viewport(0, 0, w, h); const [fx, fy] = half();
        g.uniform2f(gl.f, fx, fy); g.uniform2f(gl.a, view.yaw * RAD, view.pitch * RAD);
        if (ready) g.drawArrays(g.TRIANGLES, 0, 3);
      } else if (pano) {
        const full = (360 / flatWide()) * W, tall = ((TOP - BOTTOM) / view.fov) * H;
        film.style.backgroundSize = `${full}px ${tall}px`;
        film.style.backgroundPosition = `${W / 2 - (view.yaw / 360) * full}px ${H / 2 - ((TOP - view.pitch) / (TOP - BOTTOM)) * tall}px`;
      } else { const s = scale(); img.style.transform = `translate(${W / 2 - (view.x / 100) * foto.w * s}px,${H / 2 - (view.y / 100) * foto.h * s}px) scale(${s})`; }
      if (compass) compass.style.transform = `rotate(${(foto.nord ?? 50) * 3.6 - view.yaw}deg)`;
      follow();
    }
    const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); };

    // ---------------------------------------------------------- Beschriftungen: während der Bewegung nur Punkte, danach mit Text
    function build() {
      layer.innerHTML = list.map((t, i) => { const el = t.act ? 'button type="button"' : t.href ? 'a' : 'div', end = el.split(' ')[0]; return `<${el} class="tag ${t.cls || ''}" data-i="${i}" ${t.href ? `href="${t.href}"` : ''} ${t.act ? `data-act="${t.act}"` : ''}>${esc(t.t)}${t.d ? `<small>${esc(t.d)}</small>` : ''}</${end}>`; }).join('');
    }
    function settle() {
      if (!live || !W) return;
      const nodes = [...layer.children], use = [], spots = [];
      nodes.forEach((n, i) => {
        const t = list[i], p = (show || i === hot) && project(t.x, t.y), w = Math.min(wide(t.b || 4), W * 0.5), h = w * 0.75;
        const seen = p && p[0] > 14 && p[0] < W - 14 && p[1] > 14 && p[1] < H - 14;
        n.hidden = !seen;
        n.classList.toggle('hot', i === hot);
        if (seen) { spots.push([p[0], p[1], p[0] - w * 0.42, p[1] - h * 0.42, p[0] + w * 0.42, p[1] + h * 0.42]); use.push(n); }
      });
      const fixed = [], o = box.getBoundingClientRect();
      for (const el of [tools, ...[].concat(keep)]) { const r = el?.getBoundingClientRect(); if (r?.width && getComputedStyle(el).position === 'absolute') fixed.push([r.left - o.left - 8, r.top - o.top - 8, r.right - o.left + 8, r.bottom - o.top + 8]); }
      leads.innerHTML = use.length ? window.Labels.place(use, spots, { W, H, fixed }) : '';
      layer.classList.remove('off');
    }
    function follow() {
      if (moving) {
        layer.classList.add('off');
        leads.innerHTML = show ? list.map((t) => project(t.x, t.y)).filter((p) => p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H).map(([x, y]) => window.Labels.ring(x, y)).join('') : '';
        clearTimeout(rest); rest = setTimeout(() => { moving = false; settle(); }, 170);
      } else settle();
    }
    const move = () => { moving = true; later(); };

    // ---------------------------------------------------------- Ziehen, Tasten, Knöpfe
    const drag = new Map();
    let spread = 0;
    const down = (e) => {
      if (e.button > 0 || e.target.closest('.tag,.tool')) return;
      drag.set(e.pointerId, [e.clientX, e.clientY]); cancelAnimationFrame(glide); hot = -1; if (e.pointerType === 'mouse') box.setPointerCapture(e.pointerId); box.classList.add('held');
    };
    const shift = (dx, dy) => {
      if (pano) { const d = view.fov / H; view.yaw = (view.yaw - dx * d * (gl ? 1.15 : 1) + 360) % 360; view.pitch += dy * d; } else { const s = scale(); view.x -= (dx / (foto.w * s)) * 100; view.y -= (dy / (foto.h * s)) * 100; }
      move();
    };
    const over = (e) => {
      const p = drag.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      drag.set(e.pointerId, [e.clientX, e.clientY]);
      if (drag.size === 2) { const [a, b] = [...drag.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(d / spread); spread = d; return; }
      shift(dx, e.pointerType === 'mouse' ? dy : 0);
    };
    const up = (e) => { drag.delete(e.pointerId); spread = 0; if (!drag.size) box.classList.remove('held'); };
    function zoom(f) { if (pano) view.fov /= f; else view.k *= f; move(); }
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', over);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(k, up);
    box.addEventListener('keydown', (e) => {
      const s = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (s && e.target === box) { e.preventDefault(); e.stopPropagation(); shift(...s); } else if (e.key === '+' || e.key === '-') { e.stopPropagation(); zoom(e.key === '+' ? 1.25 : 0.8); }
    });
    box.addEventListener('dblclick', (e) => { if (!e.target.closest('.tag,.tool')) zoom(1.5); });
    tools.addEventListener('click', (e) => {
      const k = e.target.closest('[data-tool]')?.dataset.tool;
      if (k === 'in') zoom(1.35); else if (k === 'out') zoom(1 / 1.35); else if (k === 'tag') { show = !show; hot = -1; e.target.closest('button').setAttribute('aria-pressed', show); onlabels(show); settle(); }
    });

    // Blick zu einem Punkt drehen
    let glide = 0;
    function turn(i, near = true) {
      const t = list[i]; if (!t) return;
      hot = i;
      const from = { ...view }, to = pano ? { yaw: view.yaw + wrap(t.x * 3.6 - view.yaw), pitch: TOP - (t.y * (TOP - BOTTOM)) / 100, fov: near ? clamp((t.b || 5) * 3.6 * 2.6, 26, start0) : view.fov } : { x: t.x, y: t.y, k: near ? clamp(42 / (t.b || 10), 1, 2.4) : view.k };
      const t0 = performance.now(), len = calm.matches ? 0 : 520;
      cancelAnimationFrame(glide);
      const step = (now) => {
        const q = len ? Math.min(1, (now - t0) / len) : 1, e = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2;
        for (const k of Object.keys(to)) view[k] = from[k] + (to[k] - from[k]) * e;
        if (pano) view.yaw = (view.yaw + 360) % 360;
        moving = q < 1; paint();
        if (q < 1 && live) glide = requestAnimationFrame(step);
      };
      step(t0 + (len ? 1 : 0));
    }

    let start0 = 62;
    function size() {
      const w = host.clientWidth; if (!w) return;
      const h = (typeof height === 'function' ? height(w) : height) || (w < 700 ? Math.round(clamp(w * 0.96, 320, 430)) : Math.round(clamp(w * 0.43, 430, 640)));
      const old = W; W = w; H = h; box.style.height = `${h}px`; box.classList.toggle('short', w < 860);
      if (!old) {
        start0 = w < 700 ? 66 : 58;
        // Dort beginnen, wo am meisten beschriftet ist, aber nah an der Blickrichtung des Fotos
        const best = (from, to, step, off, far) => { let win = [-9, 0]; for (let d = from; d <= to + 0.01; d += step) { const n = list.filter((t) => off(t, d)).length - Math.abs(d) / far; if (n > win[0]) win = [n, d]; } return win[1]; };
        if (pano) {
          view.fov = start0;
          const side = Math.atan(half()[0]) / RAD * 0.84;
          view.yaw += best(-45, 45, 5, (t, d) => Math.abs(wrap(t.x * 3.6 - view.yaw - d)) < side, 40);
        } else {
          const span = ((W / (foto.w * base())) * 100) / 2;
          view.x = 50 + best(span - 50, 50 - span, 2, (t, d) => Math.abs(t.x - 50 - d) < span * 0.86, 200);
        }
      }
      paint();
    }
    img.onload = () => {
      if (!live) return;
      if (pano) {
        gl = lens();
        if (gl) {
          try { // Direkt von der Festplatte geöffnet, sperrt der Browser das Bild für WebGL
            const g = gl.gl, max = g.getParameter(g.MAX_TEXTURE_SIZE); let pic = img;
            if (img.naturalWidth > max) { pic = document.createElement('canvas'); pic.width = max; pic.height = Math.round((img.naturalHeight * max) / img.naturalWidth); pic.getContext('2d').drawImage(img, 0, 0, pic.width, pic.height); }
            g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, pic); film.replaceChildren(gl.canvas);
          } catch { spare.push(gl); gl = null; broken = true; }
        }
        if (!gl) film.style.backgroundImage = `url("${src}")`;
      }
      ready = true; box.classList.add('ready'); paint();
    };
    img.onerror = () => { if (live) { box.classList.add('lost'); film.innerHTML = '<p>Das Foto konnte nicht geladen werden.</p>'; } };
    if (!pano) { img.style.width = `${foto.w}px`; img.style.height = `${foto.h}px`; film.append(img); }
    build(); size(); img.src = src;
    return {
      turn, zoom, size, box,
      tags(next, on = show) { list = next; show = on; hot = -1; build(); paint(); },
      labels(on) { show = on; settle(); },
      end() { live = false; cancelAnimationFrame(raf); cancelAnimationFrame(glide); clearTimeout(rest); if (gl) { gl.canvas.remove(); spare.push(gl); gl = null; } },
    };
  };
}
