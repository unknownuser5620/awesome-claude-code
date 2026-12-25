// Platziert Beschriftungen auf einem Foto so, dass sie weder einander noch die gezeigten Stellen verdecken.
// Labels.place(nodes, spots, { W, H, fixed }) setzt left/top der Elemente und gibt das SVG der Verbindungslinien zurück.
// spots[i] = [x, y, links, oben, rechts, unten], fixed = Kästen, die frei bleiben müssen.
{
  const area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const holds = (b, x, y, m = 0) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
  const turn = (p, q, s) => Math.sign((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]));
  const cross = (a, b) => turn(a[0], a[1], b[0]) !== turn(a[0], a[1], b[1]) && turn(b[0], b[1], a[0]) !== turn(b[0], b[1], a[1]);
  // Kürzeste Linie vom Kasten zum Punkt
  const lineOf = (b, x, y) => [[Math.max(b[0], Math.min(b[2], x)), Math.max(b[1], Math.min(b[3], y))], [x, y]];
  const RING = 7;
  const ring = (x, y) => `<circle class="under" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${RING}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${RING}"/>`;

  function place(nodes, spots, { W, H, fixed = [] }) {
    const size = nodes.map((n) => [n.offsetWidth, n.offsetHeight]), at = [];

    // Günstigster Platz für Schild i, solange die anderen bleiben, wo sie sind
    const best = (i) => {
      const [w, h] = size[i], [ax, ay, l, t, r, b] = spots[i];
      const others = at.filter((p, j) => p && j !== i);
      let win = null;
      for (const gap of [10, 20, 34, 52, 76, 104, 140, 190]) {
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
          spots.forEach((s, j) => {
            if (j === i) return;
            cost += covers(s.slice(2)) * 75;
            if (along.some(([u, v]) => holds(s.slice(2), u, v))) cost += 14;
          });
          for (const f of fixed) cost += area(box, f) * 0.6;
          for (const p of others) {
            const [px, py] = p.line[1];
            cost += area([X - 5, Y - 5, X + w + 5, Y + h + 5], p.box) * 0.6;
            if (cross(line, p.line)) cost += 70;
            if (holds(box, px, py, 9)) cost += 45;
            if (along.some(([u, v]) => holds(p.box, u, v))) cost += 40;
          }
          if (!win || cost < win.cost) win = { cost, box, line };
        }
      }
      if (win) return win;
      const X = Math.max(8, Math.min(W - w - 8, ax - w / 2)), Y = Math.max(8, Math.min(H - h - 8, ay)), box = [X, Y, X + w, Y + h];
      return { box, line: lineOf(box, ax, ay) };
    };

    // Große Schilder zuerst, danach rücken alle noch zweimal nach
    const order = nodes.map((n, i) => i).sort((a, b) => size[b][0] * size[b][1] - size[a][0] * size[a][1]);
    for (let round = 0; round < 3; round++) for (const i of order) at[i] = best(i);

    // Die Linie endet an einem offenen Ring, damit das Gezeigte darin sichtbar bleibt
    return at.map(({ box }, i) => {
      const [x, y] = spots[i], [px, py] = lineOf([box[0] + 6, box[1] + 3, box[2] - 6, box[3] - 3], x, y)[0], d = Math.hypot(px - x, py - y);
      nodes[i].style.left = `${Math.round(box[0])}px`;
      nodes[i].style.top = `${Math.round(box[1])}px`;
      const p = `M${px.toFixed(1)} ${py.toFixed(1)}L${(x + ((px - x) * RING) / (d || 1)).toFixed(1)} ${(y + ((py - y) * RING) / (d || 1)).toFixed(1)}`;
      return `${d > RING + 3 ? `<path class="under" d="${p}"/><path d="${p}"/>` : ''}${ring(x, y)}`;
    }).join('');
  }

  window.Labels = { place, ring };
}
