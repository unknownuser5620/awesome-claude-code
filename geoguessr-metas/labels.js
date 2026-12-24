// Platziert Beschriftungen in der Straßenszene so, dass sie weder einander noch die Schilder verdecken.
// Labels.place(nodes, keys, spots, { W, H, fixed }) setzt left/top der Elemente und gibt das SVG der Verbindungslinien zurück.
// spots[key] = [x, y, links, oben, rechts, unten, senkrecht?], fixed = Kästen, die frei bleiben müssen.
{
  const area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const holds = (b, x, y, m = 0) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
  const turn = (p, q, s) => Math.sign((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]));
  const cross = (a, b) => turn(a[0], a[1], b[0]) !== turn(a[0], a[1], b[1]) && turn(b[0], b[1], a[0]) !== turn(b[0], b[1], a[1]);
  // Kürzeste Linie vom Kasten zum Punkt
  const lineOf = (b, x, y) => [[Math.max(b[0], Math.min(b[2], x)), Math.max(b[1], Math.min(b[3], y))], [x, y]];

  function place(nodes, keys, spots, { W, H, fixed = [] }) {
    const size = nodes.map((n) => [n.offsetWidth, n.offsetHeight]), parts = Object.entries(spots), at = [];

    // Günstigster Platz für Schild i, solange die anderen bleiben, wo sie sind
    const best = (i) => {
      const [w, h] = size[i], [ax, y0, l, t, r, b, slide] = spots[keys[i]];
      const others = at.filter((p, j) => p && j !== i), top = Math.max(26, t);
      const heights = slide ? [y0, ...[0.1, 0.24, 0.38, 0.55].map((f) => top + (b - top) * f)] : [y0];
      let win = null;
      for (const ay of heights) for (const gap of [10, 20, 34, 52, 76, 104, 140, 190]) {
        const places = [
          [ax - w / 2, t - gap - h, 0], [r + gap, ay - h / 2, 0], [l - gap - w, ay - h / 2, 0], [ax - w / 2, b + gap, 4],
          [r + gap * 0.6, t - gap * 0.6 - h, 5], [l - gap * 0.6 - w, t - gap * 0.6 - h, 5], [r + gap * 0.6, b + gap * 0.5, 7], [l - gap * 0.6 - w, b + gap * 0.5, 7],
        ];
        for (const [x, Y, extra] of places) {
          if (Y < 8 || Y + h > H - 8) continue;
          const X = Math.max(8, Math.min(W - w - 8, x)), box = [X, Y, X + w, Y + h], line = lineOf(box, ax, ay);
          const covers = (s) => area(box, s) / Math.max(60, (s[2] - s[0]) * (s[3] - s[1]));
          let cost = gap + extra + Math.abs(X - x) * 0.8 + covers([l, t, r, b]) * 60;
          const along = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((f) => [line[0][0] + (ax - line[0][0]) * f, line[0][1] + (ay - line[0][1]) * f]);
          for (const [k, s] of parts) {
            if (k === keys[i]) continue;
            const small = k === 'car' || k === 'rift';
            cost += covers(s.slice(2)) * (small ? 6 : 75);
            if (!small && along.some(([u, v]) => holds(s.slice(2), u, v))) cost += k === 'pole' ? 10 : 30;
          }
          for (const f of fixed) cost += area(box, f) * 0.6;
          for (const p of others) {
            const [px, py] = p.line[1];
            cost += area([X - 5, Y - 5, X + w + 5, Y + h + 5], p.box) * 0.6;
            if (cross(line, p.line)) cost += 70;
            if (holds(box, px, py, 5)) cost += 45;
            if (along.some(([u, v]) => holds(p.box, u, v))) cost += 40;
          }
          if (!win || cost < win.cost) win = { cost, box, line, ay };
        }
      }
      if (win) return win;
      const X = Math.max(8, Math.min(W - w - 8, ax - w / 2)), Y = Math.max(8, Math.min(H - h - 8, y0)), box = [X, Y, X + w, Y + h];
      return { box, line: lineOf(box, ax, y0), ay: y0 };
    };

    // Große Schilder zuerst, danach rücken alle noch zweimal nach
    const order = nodes.map((n, i) => i).sort((a, b) => size[b][0] * size[b][1] - size[a][0] * size[a][1]);
    for (let round = 0; round < 3; round++) for (const i of order) at[i] = best(i);

    return at.map(({ box, ay }, i) => {
      const key = keys[i], [ax, , l, t, r, b] = spots[key];
      nodes[i].style.left = `${Math.round(box[0])}px`;
      nodes[i].style.top = `${Math.round(box[1])}px`;
      // Der Punkt sitzt am Rand des Teils, damit das Bild frei bleibt
      const dir = box[0] > ax ? 1 : -1, over = box[3] < t + 4, under = box[1] > b - 4;
      let x = ax, y = ay;
      if (key === 'plate') { // Der Kasten umfasst das ganze Auto, das Kennzeichen sitzt in der Mitte
        const q = (b - t) / 152;
        if (box[3] < ay) y = ay - 14 * q - 3; else if (box[1] > ay) y = ay + 14 * q + 3; else x = ax + dir * (34 * q + 3);
      } else if (key === 'warn' || key === 'stop') { // Spitze oder schräge Kante treffen
        if (over) y = t + 5; else if (under) y = b - 5; else x = ax + dir * (r - l) * 0.27;
      } else if (key === 'dir' || key === 'chev') {
        if (over || under) { y = over ? t + 5 : b - 5; x = Math.max(l + 5, Math.min(r - 5, Math.max(box[0] + 12, Math.min(box[2] - 12, ax)))); } else x = dir > 0 ? r - 5 : l + 5;
      }
      const [px, py] = lineOf([box[0] + 6, box[1] + 3, box[2] - 6, box[3] - 3], x, y)[0];
      return Math.hypot(px - x, py - y) > 5 ? `<path class="under" d="M${px} ${py}L${x} ${y}"/><path d="M${px} ${py}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="4.500"/>` : '';
    }).join('');
  }

  window.Labels = { place };
}
