/* Beispielmotive – prozedural gezeichnet (keine fremden Vorlagen).
 * Jedes Motiv liefert Zeichenschritte {d, stroke?, erase?}: Pfaddaten, die im Browser per Path2D
 * und im Test als SVG gerastert werden. „erase“ malt Hintergrund (Schablonen-Stege). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VaseMotifs = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const f = v => (Math.round(v * 10) / 10).toString();
  const rad = d => d * Math.PI / 180;

  /** Blatt-/Blütenblattform entlang einer Achse. a verschiebt die breiteste Stelle, b die Spitzenform. */
  function petal(x, y, angDeg, len, halfW, a, b, n) {
    n = n || 22;
    const c = Math.cos(rad(angDeg)), s = Math.sin(rad(angDeg)), L = [], R = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, w = halfW * Math.pow(Math.sin(Math.PI * Math.pow(t, a)), b), px = x + c * len * t, py = y + s * len * t;
      L.push(f(px - s * w) + ' ' + f(py + c * w)); R.push(f(px + s * w) + ' ' + f(py - c * w));
    }
    return 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
  }
  const line = (x0, y0, x1, y1) => `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  const circle = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  const axis = (x, y, angDeg, t0, t1) => line(x + Math.cos(rad(angDeg)) * t0, y + Math.sin(rad(angDeg)) * t0, x + Math.cos(rad(angDeg)) * t1, y + Math.sin(rad(angDeg)) * t1);

  function bluete() {
    const ops = [], cx = 200, cy = 200, n = 9;
    for (let k = 0; k < n; k++) {
      const a = -90 + k * 360 / n;
      ops.push({ d: petal(cx + 58 * Math.cos(rad(a)), cy + 58 * Math.sin(rad(a)), a, 134, 41, 1.45, 0.72) });
      ops.push({ d: axis(cx, cy, a, 128, 168), stroke: 6, erase: true });
    }
    for (let k = 0; k < n; k++) {
      const a = -90 + (k + 0.5) * 360 / n, d = petal(cx + 26 * Math.cos(rad(a)), cy + 26 * Math.sin(rad(a)), a, 96, 30, 1.4, 0.75);
      ops.push({ d, stroke: 15, erase: true }, { d });
      ops.push({ d: axis(cx, cy, a, 62, 98), stroke: 5, erase: true });
    }
    ops.push({ d: circle(cx, cy, 39), erase: true }, { d: circle(cx, cy, 30) }, { d: circle(cx, cy, 16), stroke: 6, erase: true });
    return { w: 400, h: 400, ops };
  }

  function lotus() {
    const ops = [], bx = 220, by = 318;
    const leaf = (ang, len, w) => {
      const d = petal(bx, by, -90 + ang, len, w, 1.22, 0.98);
      ops.push({ d, stroke: 16, erase: true }, { d }, { d: axis(bx, by, -90 + ang, len * 0.3, len * 0.72), stroke: 5.5, erase: true });
    };
    for (const [ang, len, w] of [[76, 168, 34], [-76, 168, 34], [52, 214, 39], [-52, 214, 39], [26, 250, 41], [-26, 250, 41], [0, 270, 42]]) leaf(ang, len, w);
    ops.push({ d: `M${bx - 96} ${by - 2}Q${bx} ${by + 58} ${bx + 96} ${by - 2}Q${bx} ${by + 26} ${bx - 96} ${by - 2}Z`, stroke: 14, erase: true });
    ops.push({ d: `M${bx - 96} ${by - 2}Q${bx} ${by + 58} ${bx + 96} ${by - 2}Q${bx} ${by + 26} ${bx - 96} ${by - 2}Z` });
    for (const sgn of [-1, 1]) ops.push({ d: `M${bx + sgn * 118} ${by + 30}q${sgn * 22} -16 ${sgn * 44} 0t${sgn * 44} 0`, stroke: 9 });
    return { w: 440, h: 370, ops };
  }

  function fisch() {
    const ops = [], n = 40;
    // Rückenflosse (hinter dem Körper)
    ops.push({ d: petal(168, 112, -28, 118, 30, 0.8, 0.9) });
    // Schwanz
    for (const [ang, len] of [[-30, 132], [28, 122]]) {
      const d = petal(292, 150, ang, len, 30, 1.7, 0.78);
      ops.push({ d, stroke: 12, erase: true }, { d }, { d: axis(292, 150, ang, len * 0.42, len * 0.8), stroke: 5, erase: true });
    }
    // Körper entlang einer gebogenen Mittellinie
    const top = [], bot = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n * 0.935, x = 36 + 276 * t, y = 156 - 16 * Math.sin(Math.PI * t), w = 61 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.56)), 0.82);
      top.push(f(x) + ' ' + f(y - w)); bot.push(f(x) + ' ' + f(y + w));
    }
    const body = 'M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z';
    ops.push({ d: body, stroke: 13, erase: true }, { d: body });
    // Kieme, Auge, Schuppen
    ops.push({ d: 'M112 100Q134 148 114 196', stroke: 6, erase: true });
    ops.push({ d: circle(80, 138, 11), erase: true }, { d: circle(81, 138, 4.5) });
    for (let c = 0; c < 5; c++) for (let r = -2; r <= 2; r++) {
      const x = 150 + c * 28 + (r & 1 ? 14 : 0), y = 143 + r * 21 - 6 * Math.sin((x - 36) / 276 * Math.PI);
      if (Math.abs(r) * 21 + 12 > 60 * Math.pow(Math.sin(Math.PI * Math.pow((x - 36) / 276, 0.56)), 0.82)) continue;
      ops.push({ d: `M${f(x)} ${f(y - 11)}Q${f(x + 14)} ${f(y)} ${f(x)} ${f(y + 11)}`, stroke: 4.5, erase: true });
    }
    // Brustflosse (vor dem Körper)
    const fin = petal(128, 196, 58, 70, 17, 0.9, 0.9);
    ops.push({ d: fin, stroke: 11, erase: true }, { d: fin });
    return { w: 430, h: 290, ops };
  }

  function ginkgo() {
    const ops = [], px = 232, py = 300, pts = [];
    for (let k = 0; k <= 120; k++) {
      const a = -162 + 144 * k / 120, da = a + 90;
      const r = 232 * (1 + 0.035 * Math.sin(rad(a * 11))) - 96 * Math.exp(-(da * da) / 30) - 26 * Math.pow(Math.abs(da) / 78, 4);
      pts.push(f(px + r * Math.cos(rad(a))) + ' ' + f(py + r * Math.sin(rad(a))));
    }
    ops.push({ d: `M${px} ${py}L` + pts.join('L') + 'Z' });
    for (let k = 0; k < 10; k++) {
      const a = -154 + 128 * k / 9;
      if (Math.abs(a + 90) < 9) continue;
      ops.push({ d: axis(px, py, a, 62, 176), stroke: 4.5, erase: true });
    }
    ops.push({ d: `M${px} ${py - 6}Q${px + 4} ${py + 46} ${px + 30} ${py + 78}`, stroke: 11 });
    return { w: 464, h: 392, ops };
  }

  function zweig() {
    const ops = [];
    const P = t => { const u = 1 - t; return [150 * u * u * u + 3 * 96 * u * u * t + 3 * 214 * u * t * t + 158 * t * t * t, 430 * u * u * u + 3 * 300 * u * u * t + 3 * 150 * u * t * t + 36 * t * t * t]; };
    const D = t => { const u = 1 - t; return [3 * (96 - 150) * u * u + 6 * (214 - 96) * u * t + 3 * (158 - 214) * t * t, 3 * (300 - 430) * u * u + 6 * (150 - 300) * u * t + 3 * (36 - 150) * t * t]; };
    ops.push({ d: 'M150 430C96 300 214 150 158 36', stroke: 9 });
    for (let k = 0; k < 8; k++) {
      const t = 0.1 + k * 0.105, p = P(t), d = D(t), ang = Math.atan2(d[1], d[0]) * 180 / Math.PI, side = k & 1 ? 1 : -1, len = 112 - k * 7;
      const a = ang + side * 56, sh = petal(p[0], p[1], a, len, len * 0.2, 0.92, 1.05);
      ops.push({ d: sh }, { d: axis(p[0], p[1], a, len * 0.2, len * 0.74), stroke: 4.5, erase: true });
    }
    const e = P(1), de = D(1), ae = Math.atan2(de[1], de[0]) * 180 / Math.PI;
    ops.push({ d: petal(e[0], e[1] + 6, ae, 62, 13, 0.92, 1.05) });
    return { w: 310, h: 440, ops };
  }

  /** Nahtlos kachelbares Wellenmuster (Seigaiha) für die Einpassung „Füllen“. */
  function wellen() {
    const ops = [], R = 100;
    for (let row = 0; row < 7; row++) {
      const y = row * R / 2, off = row & 1 ? R : 0;
      for (let x = -2 * R + off; x <= 4 * R; x += 2 * R) {
        ops.push({ d: circle(x, y, R), erase: true });
        for (const r of [88, 62, 36]) ops.push({ d: circle(x, y, r), stroke: 14 });
        ops.push({ d: circle(x, y, 12) });
      }
    }
    return { w: 200, h: 200, ops, tile: true };
  }

  const LIST = [
    { id: 'bluete', name: 'Blüte', make: bluete },
    { id: 'fisch', name: 'Fisch', make: fisch },
    { id: 'lotus', name: 'Lotus', make: lotus },
    { id: 'ginkgo', name: 'Ginkgo', make: ginkgo },
    { id: 'zweig', name: 'Zweig', make: zweig },
    { id: 'wellen', name: 'Wellen', make: wellen },
  ];

  /** Für Tests: Motiv als SVG-Text (schwarz auf weiß). */
  function toSVG(m) {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${m.w}" height="${m.h}"><rect width="${m.w}" height="${m.h}" fill="#fff"/>`;
    for (const o of m.ops) {
      const col = o.erase ? '#fff' : '#000';
      s += o.stroke ? `<path d="${o.d}" fill="none" stroke="${col}" stroke-width="${o.stroke}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${o.d}" fill="${col}"/>`;
    }
    return s + '</svg>';
  }
  /** Im Browser: Motiv auf einen 2D-Kontext zeichnen (schwarz auf weiß), skaliert auf die Zielbreite. */
  function paint(ctx, m, scale) {
    ctx.save(); ctx.scale(scale, scale);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, m.w, m.h);
    ctx.beginPath(); ctx.rect(0, 0, m.w, m.h); ctx.clip();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const o of m.ops) {
      const p = new Path2D(o.d), col = o.erase ? '#fff' : '#000';
      if (o.stroke) { ctx.strokeStyle = col; ctx.lineWidth = o.stroke; ctx.stroke(p); }
      else { ctx.fillStyle = col; ctx.fill(p); }
    }
    ctx.restore();
  }
  return { LIST, toSVG, paint };
});
