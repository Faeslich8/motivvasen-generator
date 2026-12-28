/* Motivvasen-Generator – Geometrie-Kern (ohne DOM, läuft in Browser und Node)
 *
 * Aufbau des Netzes
 * -----------------
 * Die Vase ist ein Rotationskörper mit Außenprofil R(z). Die Außenhaut wird im
 * Parameterraum (θ, z) vernetzt. Außerhalb der Zierbänder sind das einfache
 * Ringe mit NC Segmenten. Bänder, die sich überschneiden oder dicht beieinander
 * liegen, teilen sich eine Zone mit feinem Raster (NF = NC·BX Spalten). Jedes Band
 * liefert ein Skalarfeld f(θ, z) > 0 für seine Fläche; je Rasterknoten bestimmt das
 * oberste positive Band (nach Ebene) die Farbe. Gleiche Farben verschmelzen.
 *
 *   1. Quadtree: Bereiche mit einheitlicher Farbe werden zu großen Blättern, Zellen
 *      mit Kontur per Marching Squares zerlegt (Zellen mit drei Farben per Marching
 *      Triangles mit Dreierpunkt) → konforme, etikettierte 2D-Triangulierung.
 *   2. Ausdünnen: Eckpunkte werden entfernt, solange die Kontur innerhalb der
 *      Toleranz bleibt und kein Dreieck die Sehnenabweichung überschreitet.
 *   3. Dieselbe 2D-Triangulierung wird auf mehreren radialen Lagen ausgegeben
 *      (R, R−Tiefe, R+Überstand). Dadurch passen Körper und Einlagen exakt, und
 *      jedes Teil ist für sich ein geschlossenes, orientiertes 2-mannigfaltiges Netz.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VaseCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const PADZ = 0.6;          // Höhe der erzwungen motivfreien Randreihe eines Bandes [mm]
  const MARG = 0.3;          // Abstand Motivfenster → Randreihe [mm]
  const TMIN = 0.04;         // Konturpunkte nie näher als 4 % an einen Knoten (keine entarteten Dreiecke)
  const HMIN = 0.004;        // kleinste Dreieckshöhe, die das Ausdünnen erzeugen darf [mm]

  // Glättungsgruppen (für die Vorschau-Normalen)
  const G_SKIN = 0, G_POCKET = 1, G_WALL = 2, G_INNER = 3, G_BOTTOM = 4, G_RIM = 5, G_FLOOR = 6;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ------------------------------------------------------------------ Netz */

  class Mesh {
    constructor() {
      this.pos = new Float32Array(3 * 8192);
      this.nv = 0;
      this.tri = new Uint32Array(3 * 16384);
      this.grp = new Uint8Array(16384);
      this.nt = 0;
    }
    vert(x, y, z) {
      const o = 3 * this.nv;
      if (o + 3 > this.pos.length) {
        const n = new Float32Array(this.pos.length * 2); n.set(this.pos); this.pos = n;
      }
      this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z;
      return this.nv++;
    }
    face(a, b, c, g) {
      const o = 3 * this.nt;
      if (o + 3 > this.tri.length) {
        const n = new Uint32Array(this.tri.length * 2); n.set(this.tri); this.tri = n;
        const m = new Uint8Array(this.grp.length * 2); m.set(this.grp); this.grp = m;
      }
      this.tri[o] = a; this.tri[o + 1] = b; this.tri[o + 2] = c;
      this.grp[this.nt++] = g;
    }
    volume() {
      const p = this.pos, t = this.tri; let v = 0;
      for (let i = 0, n = 3 * this.nt; i < n; i += 3) {
        const a = 3 * t[i], b = 3 * t[i + 1], c = 3 * t[i + 2];
        v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1])
           - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c])
           + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
      }
      return v / 6;
    }
    finish() {
      return {
        positions: this.pos.slice(0, 3 * this.nv),
        indices: this.tri.slice(0, 3 * this.nt),
        groups: this.grp.slice(0, this.nt),
      };
    }
  }

  /* ------------------------------------------- 2D-Triangulierung mit Ausdünnung */

  const MAXV = 96;
  const sFrom = new Int32Array(MAXV), sTo = new Int32Array(MAXV), sTri = new Int32Array(MAXV), sLab = new Uint8Array(MAXV);
  const rx = new Float64Array(MAXV), ry = new Float64Array(MAXV), poly = new Int32Array(MAXV + 2);
  const oA = new Int32Array(2 * MAXV), oB = new Int32Array(2 * MAXV), oC = new Int32Array(2 * MAXV), oL = new Uint8Array(2 * MAXV);
  let nOut = 0;

  function earQuality(a, b, c, Lu, Lv) {
    const ux = rx[b] - rx[a], uy = ry[b] - ry[a], wx = rx[c] - rx[b], wy = ry[c] - ry[b];
    const cr = ux * wy - uy * wx;
    if (cr <= 0) return 0;
    const xa = rx[a], xb = rx[b], xc = rx[c], ya = ry[a], yb = ry[b], yc = ry[c];
    if (Math.max(xa, xb, xc) - Math.min(xa, xb, xc) > Lu || Math.max(ya, yb, yc) - Math.min(ya, yb, yc) > Lv) return 0;
    const tx = xa - xc, ty = ya - yc;
    const m2 = Math.max(ux * ux + uy * uy, wx * wx + wy * wy, tx * tx + ty * ty);
    if (cr * cr < HMIN * HMIN * m2) return 0;
    return cr / m2;
  }
  function inTri(w, a, b, c) {
    const E = -1e-9, x = rx[w], y = ry[w];
    return (rx[b] - rx[a]) * (y - ry[a]) - (ry[b] - ry[a]) * (x - rx[a]) >= E
        && (rx[c] - rx[b]) * (y - ry[b]) - (ry[c] - ry[b]) * (x - rx[b]) >= E
        && (rx[a] - rx[c]) * (y - ry[c]) - (ry[a] - ry[c]) * (x - rx[c]) >= E;
  }

  /** Konforme, etikettierte Dreieckszerlegung eines in x periodischen Streifens. Etikett 1 = Körper, ab 2 = Farben. */
  class Tri2 {
    constructor(period) {
      this.C = period; this.half = period / 2;
      const cv = 4096, ct = 8192;
      this.vx = new Float64Array(cv); this.vy = new Float64Array(cv);
      this.vref = new Int32Array(cv); this.vring = new Int32Array(cv);
      this.vfix = new Uint8Array(cv); this.vdirty = new Uint8Array(cv);
      this.verr = new Float32Array(cv); this.vhead = new Int32Array(cv);
      this.nv = 0;
      this.tv = new Int32Array(3 * ct); this.tl = new Uint8Array(ct);
      this.cnext = new Int32Array(3 * ct); this.cprev = new Int32Array(3 * ct);
      this.nt = 0; this.free = []; this.alive = 0;
    }
    addVert(x, y, ref, ringVert) {
      if (this.nv === this.vx.length) {
        const n = this.nv * 2, g = (A, old) => { const a = new A(n); a.set(old); return a; };
        this.vx = g(Float64Array, this.vx); this.vy = g(Float64Array, this.vy);
        this.vref = g(Int32Array, this.vref); this.vring = g(Int32Array, this.vring);
        this.vfix = g(Uint8Array, this.vfix); this.vdirty = g(Uint8Array, this.vdirty);
        this.verr = g(Float32Array, this.verr); this.vhead = g(Int32Array, this.vhead);
      }
      const k = this.nv++;
      this.vx[k] = x; this.vy[k] = y; this.vref[k] = ref; this.vring[k] = ringVert;
      this.vfix[k] = ringVert >= 0 ? 1 : 0; this.vdirty[k] = 1; this.verr[k] = 0; this.vhead[k] = -1;
      return k;
    }
    addTri(a, b, c, lab) {
      let t;
      if (this.free.length) t = this.free.pop();
      else {
        if (this.nt === this.tl.length) {
          const n = this.nt * 2;
          let x = new Int32Array(3 * n); x.set(this.tv); this.tv = x;
          x = new Int32Array(3 * n); x.set(this.cnext); this.cnext = x;
          x = new Int32Array(3 * n); x.set(this.cprev); this.cprev = x;
          const y = new Uint8Array(n); y.set(this.tl); this.tl = y;
        }
        t = this.nt++;
      }
      const o = 3 * t, tv = this.tv;
      tv[o] = a; tv[o + 1] = b; tv[o + 2] = c; this.tl[t] = lab;
      for (let k = 0; k < 3; k++) {
        const v = tv[o + k], cn = o + k, h = this.vhead[v];
        this.cnext[cn] = h; this.cprev[cn] = -1;
        if (h >= 0) this.cprev[h] = cn;
        this.vhead[v] = cn;
      }
      this.alive++;
      return t;
    }
    delTri(t) {
      const o = 3 * t;
      for (let k = 0; k < 3; k++) {
        const cn = o + k, v = this.tv[cn], p = this.cprev[cn], n = this.cnext[cn];
        if (p >= 0) this.cnext[p] = n; else this.vhead[v] = n;
        if (n >= 0) this.cprev[n] = p;
      }
      this.tl[t] = 0; this.free.push(t); this.alive--;
    }

    // Ohrabschneiden des Polygons poly[0..m) (Indizes in den Stern); Ergebnis in oA/oB/oC/oL
    _clip(m, lab) {
      const Lu = this.Lu, Lv = this.Lv;
      while (m > 3) {
        let best = -1, bestQ = 0;
        for (let i = 0; i < m; i++) {
          const a = poly[i === 0 ? m - 1 : i - 1], b = poly[i], c = poly[i + 1 === m ? 0 : i + 1];
          const q = earQuality(a, b, c, Lu, Lv);
          if (q <= bestQ) continue;
          let ok = true;
          for (let k = 0; k < m; k++) {
            const w = poly[k];
            if (w === a || w === b || w === c) continue;
            if (inTri(w, a, b, c)) { ok = false; break; }
          }
          if (ok) { bestQ = q; best = i; }
        }
        if (best < 0) return false;
        oA[nOut] = poly[best === 0 ? m - 1 : best - 1]; oB[nOut] = poly[best]; oC[nOut] = poly[best + 1 === m ? 0 : best + 1]; oL[nOut++] = lab;
        for (let k = best; k < m - 1; k++) poly[k] = poly[k + 1];
        m--;
      }
      if (earQuality(poly[0], poly[1], poly[2], Lu, Lv) <= 0) return false;
      oA[nOut] = poly[0]; oB[nOut] = poly[1]; oC[nOut] = poly[2]; oL[nOut++] = lab;
      return true;
    }

    /** Entfernt Eckpunkt V und füllt das Loch neu. 0 = nicht zuständig, 1 = abgelehnt, 2 = entfernt. */
    tryRemove(V, contourOnly) {
      const tv = this.tv, tl = this.tl;
      let n = 0;
      for (let c = this.vhead[V]; c >= 0; c = this.cnext[c]) {
        if (n === MAXV) return 1;
        const t = (c / 3) | 0, k = c - 3 * t;
        sFrom[n] = tv[3 * t + (k + 1) % 3]; sTo[n] = tv[3 * t + (k + 2) % 3]; sLab[n] = tl[t]; sTri[n] = t; n++;
      }
      if (n < 3) return 1;
      // Dreiecke in Umlaufreihenfolge bringen
      for (let i = 1; i < n; i++) {
        const want = sTo[i - 1]; let e = -1;
        for (let q = i; q < n; q++) if (sFrom[q] === want) { e = q; break; }
        if (e < 0) return 1;
        if (e !== i) {
          let s = sFrom[i]; sFrom[i] = sFrom[e]; sFrom[e] = s;
          s = sTo[i]; sTo[i] = sTo[e]; sTo[e] = s;
          s = sTri[i]; sTri[i] = sTri[e]; sTri[e] = s;
          s = sLab[i]; sLab[i] = sLab[e]; sLab[e] = s;
        }
      }
      if (sTo[n - 1] !== sFrom[0]) return 1;
      let changes = 0, p = -1, q = -1;
      for (let i = 0; i < n; i++) {
        if (sLab[i] !== sLab[i === 0 ? n - 1 : i - 1]) { if (changes === 0) p = i; else q = i; changes++; }
      }
      if (changes !== 0 && changes !== 2) return 1;
      if (changes === 0 && contourOnly) return 0;
      const x0 = this.vx[V], y0 = this.vy[V], half = this.half, C = this.C;
      for (let i = 0; i < n; i++) {
        let dx = this.vx[sFrom[i]] - x0;
        if (dx > half) dx -= C; else if (dx < -half) dx += C;
        rx[i] = dx; ry[i] = this.vy[sFrom[i]] - y0;
      }
      nOut = 0;
      if (changes === 0) {
        for (let i = 0; i < n; i++) poly[i] = i;
        if (!this._clip(n, sLab[0])) return 1;
      } else {
        // V liegt auf der Kontur zwischen A = Ring[p] und C = Ring[q]
        const ax = rx[p], ay = ry[p], cx = rx[q], cy = ry[q], ex = cx - ax, ey = cy - ay;
        if (Math.abs(ex) > this.Lu || Math.abs(ey) > this.Lv) return 1;
        const l2 = ex * ex + ey * ey;
        if (l2 < 1e-12) return 1;
        let tt = -(ax * ex + ay * ey) / l2; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const dist = Math.hypot(ax + tt * ex, ay + tt * ey);
        const pred = sLab[p] > sLab[q] ? q : p, vp = sFrom[pred];       // höheres Etikett liegt links der Laufrichtung
        const nerr = Math.max(this.verr[vp], this.verr[V]) + dist;
        if (nerr > this.tol) return 1;
        // Die neue Kante A–C muss im Stern liegen
        const cr = ax * cy - ay * cx;
        if (Math.abs(cr) < 1e-9) { if (ax * cx + ay * cy >= 0) return 1; }
        else if (cr > 0) { for (let i = p + 1; i < q; i++) if (ex * (ry[i] - ay) - ey * (rx[i] - ax) > -1e-9) return 1; }
        else { for (let i = q + 1; i < p + n; i++) { const k = i % n; if (ey * (rx[k] - cx) - ex * (ry[k] - cy) > -1e-9) return 1; } }
        let m = 0;
        for (let i = p; i <= q; i++) poly[m++] = i;
        if (m >= 3 && !this._clip(m, sLab[p])) return 1;
        m = 0;
        for (let i = q; i <= p + n; i++) poly[m++] = i % n;
        if (m >= 3 && !this._clip(m, sLab[q])) return 1;
        this.verr[vp] = nerr;
      }
      for (let i = 0; i < n; i++) this.delTri(sTri[i]);
      for (let i = 0; i < nOut; i++) this.addTri(sFrom[oA[i]], sFrom[oB[i]], sFrom[oC[i]], oL[i]);
      for (let i = 0; i < n; i++) this.vdirty[sFrom[i]] = 1;
      return 2;
    }

    /** Lu/Lv: größte Dreiecksausdehnung in Umfangs-/Höhenrichtung, tol: zulässige Konturabweichung [mm]. */
    decimate(Lu, Lv, tol) {
      this.Lu = Lu; this.Lv = Lv; this.tol = tol;
      let removed = 0, contourOnly = true;
      for (let pass = 0; pass < 24; pass++) {
        let cnt = 0;
        for (let v = 0; v < this.nv; v++) {
          if (!this.vdirty[v] || this.vfix[v] || this.vhead[v] < 0) continue;
          const r = this.tryRemove(v, contourOnly);
          if (r) this.vdirty[v] = 0;
          if (r === 2) cnt++;
        }
        removed += cnt;
        if (!cnt) { if (contourOnly) contourOnly = false; else break; }
      }
      return removed;
    }
  }

  /* --------------------------------------------------------------- Profil */

  function endSlope(h0, h1, d0, d1) {
    let s = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (s * d0 <= 0) s = 0;
    else if (d0 * d1 <= 0 && Math.abs(s) > 3 * Math.abs(d0)) s = 3 * d0;
    return s;
  }

  /** Formtreue kubische Interpolation (PCHIP): kein Überschwingen, Extrema nur an Stützpunkten. */
  function pchip(z, r) {
    const n = z.length;
    const h = new Float64Array(n - 1), d = new Float64Array(n - 1), m = new Float64Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = z[i + 1] - z[i]; d[i] = (r[i + 1] - r[i]) / h[i]; }
    if (n === 2) { m[0] = m[1] = d[0]; }
    else {
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) m[i] = 0;
        else {
          const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
          m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
      }
      m[0] = endSlope(h[0], h[1], d[0], d[1]);
      m[n - 1] = endSlope(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
    }
    function seg(q) { let k = 0; while (k < n - 2 && q > z[k + 1]) k++; return k; }
    return {
      f(q) {
        q = clamp(q, z[0], z[n - 1]);
        const k = seg(q), t = (q - z[k]) / h[k], t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * r[k] + (t3 - 2 * t2 + t) * h[k] * m[k]
             + (-2 * t3 + 3 * t2) * r[k + 1] + (t3 - t2) * h[k] * m[k + 1];
      },
      df(q) {
        q = clamp(q, z[0], z[n - 1]);
        const k = seg(q), t = (q - z[k]) / h[k], t2 = t * t;
        return (6 * t2 - 6 * t) / h[k] * r[k] + (3 * t2 - 4 * t + 1) * m[k]
             + (-6 * t2 + 6 * t) / h[k] * r[k + 1] + (3 * t2 - 2 * t) * m[k + 1];
      },
    };
  }

  /**
   * Profil aus Stützpunkten [{v: 0..1 (Anteil der Höhe), r: Radius mm}].
   * Liefert R(z), R'(z), Innenradius Rin(z) (Wand überall mindestens `wall` dick,
   * senkrecht zur Oberfläche gemessen) sowie Kennwerte.
   */
  function makeProfile(points, H, wall) {
    const P = points.map(p => ({ z: clamp(+p.v, 0, 1) * H, r: Math.max(1, +p.r) })).sort((a, b) => a.z - b.z);
    const z = [], r = [];
    for (const p of P) {
      if (z.length && p.z - z[z.length - 1] < 1e-4 * H) continue;
      z.push(p.z); r.push(p.r);
    }
    if (!z.length) { z.push(0); r.push(30); }
    if (z[0] > 0) { z.unshift(0); r.unshift(r[0]); }
    if (z[z.length - 1] < H) { z.push(H); r.push(r[r.length - 1]); }
    const sp = pchip(Float64Array.from(z), Float64Array.from(r));

    const M = 1537, step = H / (M - 1);
    const Rt = new Float64Array(M);
    let rmax = 0, rmin = Infinity, zAtMax = 0, maxSlope = 0, zAtSlope = 0;
    for (let k = 0; k < M; k++) {
      const q = k * step, v = sp.f(q);
      Rt[k] = v;
      if (v > rmax) { rmax = v; zAtMax = q; }
      if (v < rmin) rmin = v;
      const s = Math.abs(sp.df(q));
      if (s > maxSlope) { maxSlope = s; zAtSlope = q; }
    }
    const Rtab = q => {
      const x = clamp(q / step, 0, M - 1), k = Math.min(M - 2, x | 0), t = x - k;
      return Rt[k] + t * (Rt[k + 1] - Rt[k]);
    };
    // Innenkontur = Erosion der Außenkontur mit einem Kreis vom Radius `wall`
    const K = 12;
    const It = new Float64Array(M);
    for (let k = 0; k < M; k++) {
      const q = k * step; let v = Infinity;
      for (let s = -K; s <= K; s++) {
        const dz = wall * s / K, zz = q + dz;
        if (zz < 0 || zz > H) continue;
        const c = Rtab(zz) - Math.sqrt(Math.max(0, wall * wall - dz * dz));
        if (c < v) v = c;
      }
      It[k] = Math.max(0.5, v);
    }
    const Rin = q => {
      const x = clamp(q / step, 0, M - 1), k = Math.min(M - 2, x | 0), t = x - k;
      return It[k] + t * (It[k + 1] - It[k]);
    };
    return {
      H, R: sp.f, dR: sp.df, Rtab, Rin, rmax, rmin, zAtMax,
      overhangDeg: Math.atan(maxSlope) * 180 / Math.PI, zAtOverhang: zAtSlope,
    };
  }

  /** Krümmungsangepasste Ringhöhen zwischen z0 und z1 (ohne z0, mit z1): Sehnenfehler ≤ eps. */
  function rowsBetween(radius, z0, z1, eps, H) {
    const len = z1 - z0;
    if (len < 1e-6) return [];
    const m = Math.max(4, Math.ceil(len / 0.25)), dz = len / m, h = 0.4;
    const cum = new Float64Array(m + 1);
    let maxK = 0;
    for (let k = 0; k < m; k++) {
      const z = clamp(z0 + (k + 0.5) * dz, h, H - h);
      const r0 = radius(z - h), r1 = radius(z), r2 = radius(z + h);
      const d1 = (r2 - r0) / (2 * h), d2 = (r2 - 2 * r1 + r0) / (h * h);
      const sl = Math.sqrt(1 + d1 * d1), kappa = Math.abs(d2) / (sl * sl * sl);
      if (kappa > maxK) maxK = kappa;
      const ds = clamp(Math.sqrt(8 * eps / Math.max(kappa, 1e-9)), 0.5, 4);
      cum[k + 1] = cum[k] + dz * sl / ds;
    }
    const n = Math.max(1, Math.ceil(cum[m] - 1e-9)), out = [];
    let k = 0;
    for (let i = 1; i < n; i++) {
      const target = cum[m] * i / n;
      while (cum[k + 1] < target) k++;
      out.push(z0 + (k + (target - cum[k]) / (cum[k + 1] - cum[k])) * dz);
    }
    out.push(z1);
    out.maxCurvature = maxK;
    return out;
  }

  /* ---------------------------------------------------------- Bildaufbereitung */

  function boxBlur1(src, dst, w, h, r, horizontal) {
    const n = horizontal ? w : h, lines = horizontal ? h : w, stride = horizontal ? 1 : w, inv = 1 / (2 * r + 1);
    for (let l = 0; l < lines; l++) {
      const base = horizontal ? l * w : l;
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += src[base + clamp(k, 0, n - 1) * stride];
      for (let k = 0; k < n; k++) {
        dst[base + k * stride] = acc * inv;
        acc += src[base + Math.min(n - 1, k + r + 1) * stride] - src[base + Math.max(0, k - r) * stride];
      }
    }
  }
  function gaussBlur(a, w, h, sigma) {
    if (sigma < 0.3) return a;
    const n = 3, wi = Math.sqrt(12 * sigma * sigma / n + 1);
    let wl = Math.floor(wi); if (wl % 2 === 0) wl--;
    const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
    const tmp = new Float32Array(a.length);
    for (let i = 0; i < n; i++) {
      const r = ((i < m ? wl : wl + 2) - 1) >> 1;
      if (r < 1) continue;
      boxBlur1(a, tmp, w, h, r, true);
      boxBlur1(tmp, a, w, h, r, false);
    }
    return a;
  }

  // Exakte euklidische Distanztransformation (Felzenszwalb/Huttenlocher), quadrierte Abstände
  function edt2(feature, w, h) {
    const INF = 1e20, n = Math.max(w, h);
    const g = new Float64Array(w * h);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), zz = new Float64Array(n + 1);
    function pass(len) {
      let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF;
      for (let q = 1; q < len; q++) {
        let s;
        for (;;) {
          const p = v[k];
          s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
          if (s <= zz[k] && k > 0) k--; else break;
        }
        k++; v[k] = q; zz[k] = s; zz[k + 1] = INF;
      }
      k = 0;
      for (let q = 0; q < len; q++) {
        while (zz[k + 1] < q) k++;
        const p = v[k]; d[q] = (q - p) * (q - p) + f[p];
      }
    }
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = feature[y * w + x] ? 0 : INF;
      pass(h);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) f[x] = g[o + x];
      pass(w);
      for (let x = 0; x < w; x++) g[o + x] = d[x];
    }
    return g;
  }

  function otsu(ink) {
    const hist = new Float64Array(256);
    for (let i = 0; i < ink.length; i++) hist[clamp((ink[i] * 255 + 0.5) | 0, 0, 255)]++;
    const total = ink.length; let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sumB = 0, wB = 0, best = 0, thr = 127;
    for (let i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue;
      const wF = total - wB; if (!wF) break;
      sumB += i * hist[i];
      const mB = sumB / wB, mF = (sum - sumB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; thr = i; }
    }
    return clamp((thr + 0.5) / 255, 0.08, 0.92);
  }

  /** Farbe und Gleichmäßigkeit des Bildrands (dort wird der Hintergrund vermutet). */
  function borderStats(rgba, w, h) {
    const bw = Math.max(1, Math.round(Math.min(w, h) * 0.03));
    const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
    const idx = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x >= bw && x < w - bw && y >= bw && y < h - bw) { x = w - bw - 1; continue; }
      const o = 4 * (y * w + x); idx.push(o);
      hist[0][rgba[o]]++; hist[1][rgba[o + 1]]++; hist[2][rgba[o + 2]]++;
    }
    const med = hh => { let acc = 0; for (let i = 0; i < 256; i++) { acc += hh[i]; if (acc * 2 >= idx.length) return i; } return 255; };
    const r = med(hist[0]), g = med(hist[1]), b = med(hist[2]);
    let near = 0, lum = 0;
    for (const o of idx) {
      const dr = rgba[o] - r, dg = rgba[o + 1] - g, db = rgba[o + 2] - b;
      if (dr * dr + dg * dg + db * db < 34 * 34) near++;
      lum += (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
    }
    return { r, g, b, uniform: near / idx.length, lum: lum / idx.length };
  }

  /**
   * Erkennt, woran das Motiv im Bild zu erkennen ist:
   * 'alpha' (alles Deckende), 'bg' (alles, was sich vom einfarbigen Rand abhebt), sonst 'dark' oder 'light'.
   */
  function detectMode(rgba, w, h) {
    let transparent = 0;
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 128) transparent++;
    if (transparent > 0.02 * w * h) return 'alpha';
    const st = borderStats(rgba, w, h);
    if (st.uniform >= 0.8) return 'bg';
    return st.lum < 0.45 ? 'light' : 'dark';
  }

  /**
   * RGBA-Bild → vorzeichenbehaftetes Distanzfeld des Motivs (in Pixeln, innen positiv).
   * opts: { mode: 'auto'|'bg'|'dark'|'light'|'alpha', threshold: 0..1 | null (auto), smooth: Sigma in px }
   */
  function prepareImage(rgba, w, h, opts) {
    opts = opts || {};
    const mode = (!opts.mode || opts.mode === 'auto') ? detectMode(rgba, w, h) : opts.mode;
    const n = w * h, ink = new Float32Array(n);
    if (mode === 'bg') {
      // Abstand zur Randfarbe, auf den größten vorkommenden Abstand normiert
      const st = borderStats(rgba, w, h), hist = new Uint32Array(512);
      for (let i = 0, o = 0; i < n; i++, o += 4) {
        const dr = rgba[o] - st.r, dg = rgba[o + 1] - st.g, db = rgba[o + 2] - st.b;
        const d = Math.sqrt(dr * dr + dg * dg + db * db) / 441.7 * (rgba[o + 3] / 255);
        ink[i] = d; hist[Math.min(511, (d * 511) | 0)]++;
      }
      let acc = 0, top = 511;
      for (; top > 0; top--) { acc += hist[top]; if (acc > 0.005 * n) break; }
      const scale = 1 / Math.max(0.12, top / 511);
      for (let i = 0; i < n; i++) ink[i] = Math.min(1, ink[i] * scale);
    } else {
      for (let i = 0, o = 0; i < n; i++, o += 4) {
        const a = rgba[o + 3] / 255;
        const L = (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
        ink[i] = mode === 'alpha' ? a : mode === 'light' ? L * a : (1 - L) * a;
      }
    }
    gaussBlur(ink, w, h, opts.smooth == null ? 1 : opts.smooth);
    const autoThreshold = mode === 'alpha' ? 0.5 : otsu(ink);
    const thr = opts.threshold == null ? autoThreshold : clamp(opts.threshold, 0.01, 0.99);
    const mask = new Uint8Array(n), inv = new Uint8Array(n);
    let x0 = w, y0 = h, x1 = -1, y1 = -1, count = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (ink[i] > thr) {
        mask[i] = 1; count++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      } else inv[i] = 1;
    }
    const dOut = edt2(mask, w, h);   // Abstand zum nächsten Motivpixel
    const dIn = edt2(inv, w, h);     // Abstand zum nächsten Hintergrundpixel
    const sdf = new Float32Array(n), lim = w + h;
    for (let i = 0; i < n; i++) {
      sdf[i] = mask[i] ? Math.min(lim, Math.sqrt(dIn[i]) - 0.5) : -Math.min(lim, Math.sqrt(dOut[i]) - 0.5);
    }
    // leichte Glättung nimmt dem Distanzfeld die Pixeltreppe
    const tmp = new Float32Array(n);
    boxBlur1(sdf, tmp, w, h, 1, true);
    boxBlur1(tmp, sdf, w, h, 1, false);
    return {
      w, h, sdf, mask, mode, threshold: thr, autoThreshold,
      coverage: count / n,
      bbox: count ? { x0, y0, x1: x1 + 1, y1: y1 + 1 } : null,
    };
  }

  function sampleSdf(img, px, py) {
    const w = img.w, h = img.h;
    const x = clamp(px, 0, w - 1), y = clamp(py, 0, h - 1);
    const xi = Math.min(w - 2, x | 0), yi = Math.min(h - 2, y | 0), tx = x - xi, ty = y - yi;
    const o = yi * w + xi, s = img.sdf;
    const a = s[o] + tx * (s[o + 1] - s[o]), b = s[o + w] + tx * (s[o + w + 1] - s[o + w]);
    return a + ty * (b - a);
  }

  /* ------------------------------------------------------------- Bandfelder */

  function bandWindowHeight(b) {
    if (b.kind === 'dots') return Math.max(1, b.rows | 0) * b.dotH + (Math.max(1, b.rows | 0) - 1) * Math.max(0, b.gap || 0);
    return b.height;
  }

  /** Lage des Bandfensters [lo, hi] in mm; null, wenn das Band keine Höhe hat. */
  function bandSpan(b, H) {
    const edge = PADZ + MARG;
    let h = bandWindowHeight(b);
    if (!(h > 0)) return null;
    h = Math.min(h, H - 2 * edge);
    if (h < 0.3) return { lo: 0, hi: 0, tooSmall: true };
    const c = clamp(b.pos * H, edge + h / 2, H - edge - h / 2);
    return { lo: c - h / 2, hi: c + h / 2 };
  }

  /**
   * Verteilt die Bänder über die Höhe. Bänder, die sich überschneiden oder näher als zwei Randreihen
   * beieinander liegen, teilen sich eine Zone; dort werden ihre Felder zusammengeführt. Gekürzt wird nichts.
   */
  function layoutBands(bands, H, warnings) {
    const sep = 2 * (PADZ + MARG), items = [];
    bands.forEach((b, idx) => {
      if (!b || b.off) return;
      const sp = bandSpan(b, H);
      if (!sp) return;
      if (sp.tooSmall) { warnings.push({ code: 'band_dropped', band: idx }); return; }
      const layer = +b.layer;
      items.push({ band: b, idx, lo: sp.lo, hi: sp.hi, zc: (sp.lo + sp.hi) / 2, layer: isFinite(layer) ? layer : 0 });
    });
    items.sort((a, b) => a.lo - b.lo);
    const zs = [];
    for (const it of items) {
      const z = zs[zs.length - 1];
      if (z && it.lo - z.hi < sep - 1e-9) { z.members.push(it); z.hi = Math.max(z.hi, it.hi); }
      else zs.push({ members: [it], lo: it.lo, hi: it.hi });
    }
    zs.forEach((z, k) => {
      z.members.sort((a, b) => a.layer - b.layer || a.idx - b.idx);      // aufsteigend: das letzte Band liegt oben
      z.zc = (z.lo + z.hi) / 2;
      z.zA = z.lo - MARG; z.zB = z.hi + MARG; z.zLo = z.zA - PADZ; z.zHi = z.zB + PADZ;
      const prevTop = k ? zs[k - 1].zHi : 0;
      if (z.zLo - prevTop < 0.4) z.zLo = prevTop;         // schmale Reststreifen der Randreihe zuschlagen
    });
    if (zs.length) { const z = zs[zs.length - 1]; if (H - z.zHi < 0.4) z.zHi = H; }
    // Sicherheitsnetz: jede Randreihe muss eine echte Höhe haben
    return zs.filter(z => {
      if (z.zA - z.zLo > 0.05 && z.zHi - z.zB > 0.05 && z.zLo >= -1e-9 && z.zHi <= H + 1e-9) return true;
      for (const m of z.members) warnings.push({ code: 'band_dropped', band: m.idx });
      return false;
    });
  }

  function wrap01(s) { s -= Math.floor(s); return s; }

  // Abstand Punkt–Strecke
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - ax - t * dx, ey = py - ay - t * dy;
    return Math.sqrt(ex * ex + ey * ey);
  }

  /** Linienmuster (eine Periode als Polylinie in mm) → Feld. square: Gehrungsecken für achsparallele Linien. */
  function strokeField(Z, ctx, period, pts, width, square, rot) {
    const { NF, dTheta } = ctx, f = Z.f, hw = width / 2;
    const segs = [];
    for (let s = -1; s <= 1; s++) for (let k = 0; k + 1 < pts.length; k++) {
      segs.push([pts[k][0] + s * period, pts[k][1], pts[k + 1][0] + s * period, pts[k + 1][1]]);
    }
    // Auch Knoten knapp außerhalb der Linie brauchen den richtigen Abstand, sonst sitzt die Kontur falsch
    const N = Math.round(TAU * Z.Rref / period), cand = [], reach = hw + 2.5 * dTheta * Z.Rref;
    for (let i = 0; i < NF; i++) {
      const x = wrap01((i * dTheta - rot) * N / TAU) * period;
      cand.length = 0;
      for (const s of segs) if (x >= Math.min(s[0], s[2]) - reach && x <= Math.max(s[0], s[2]) + reach) cand.push(s);
      for (let j = Z.j0; j <= Z.j1; j++) {
        const y = Z.zf[j] - Z.zc; let v = -reach;
        for (const s of cand) {
          let c;
          if (square) {
            const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2;
            const ex = Math.abs(s[2] - s[0]) / 2 + hw, ey = Math.abs(s[3] - s[1]) / 2 + hw;
            c = Math.min(ex - Math.abs(x - mx), ey - Math.abs(y - my));
          } else c = hw - distSeg(x, y, s[0], s[1], s[2], s[3]);
          if (c > v) v = c;
        }
        f[j * NF + i] = v;
      }
    }
  }

  function fieldDots(Z, ctx, b) {
    const { NF, dTheta, prof } = ctx, f = Z.f;
    const rows = Math.max(1, b.rows | 0), N = Math.max(1, b.reps | 0), pitch = TAU / N;
    const a = Math.max(0.2, b.dotW / 2), bb = Math.max(0.2, b.dotH / 2), rowStep = b.dotH + Math.max(0, b.gap || 0);
    const y0 = -((rows - 1) * rowStep) / 2, rot = (b.rot || 0) * Math.PI / 180, rmin = Math.min(a, bb);
    const rowR = [];
    for (let r = 0; r < rows; r++) rowR.push(prof.R(Z.zc + y0 + r * rowStep));
    for (let j = Z.j0; j <= Z.j1; j++) {
      const y = Z.zf[j] - Z.zc;
      const r = clamp(Math.round((y - y0) / rowStep), 0, rows - 1), dy = (y - (y0 + r * rowStep)) / bb;
      const phase = (b.stagger && (r & 1)) ? 0.5 : 0, R = rowR[r];
      for (let i = 0; i < NF; i++) {
        const u = (i * dTheta - rot) / pitch - phase;
        const dx = (u - Math.round(u)) * pitch * R / a;
        f[j * NF + i] = (1 - Math.sqrt(dx * dx + dy * dy)) * rmin;
      }
    }
  }

  function fieldImage(Z, ctx, b) {
    const { NF, dTheta } = ctx, f = Z.f;
    const fill = b.fit === 'fill';
    const imgs = (b.images || []).filter(m => m && m.sdf && (fill || m.bbox));
    if (!imgs.length) return;
    const N = Math.max(1, b.reps | 0), tile = TAU / N, wt = tile * Z.Rref, hwin = Z.hi - Z.lo;
    const rot = (b.rot || 0) * Math.PI / 180, size = (b.size == null ? 100 : b.size) / 100;
    const grow = b.grow || 0;
    // Abbildungsparameter je Bild
    const map = imgs.map(m => {
      if (fill) return { m, cx: (m.w - 1) / 2, cy: (m.h - 1) / 2, sx: wt / m.w, sy: hwin / m.h, s: Math.min(wt / m.w, hwin / m.h), py: 0 };
      const bx = m.bbox, bw = bx.x1 - bx.x0, bh = bx.y1 - bx.y0, s = Math.min(wt / bw, hwin / bh) * size;
      return { m, cx: (bx.x0 + bx.x1) / 2 - 0.5, cy: (bx.y0 + bx.y1) / 2 - 0.5, sx: s, sy: s, s, py: 0 };
    });
    const colMap = new Array(NF), colPx = new Float64Array(NF);
    for (let i = 0; i < NF; i++) {
      const u = wrap01((i * dTheta - rot) / TAU) * N, k = Math.min(N - 1, Math.floor(u));
      const mp = map[k % map.length];
      let x = (u - k - 0.5) * wt;
      if (b.mirrorAlt && (k & 1)) x = -x;
      colMap[i] = mp; colPx[i] = mp.cx + x / mp.sx;
    }
    for (let j = Z.j0; j <= Z.j1; j++) {
      const y = Z.zf[j] - Z.zc;
      for (const mp of map) mp.py = mp.cy - y / mp.sy;
      for (let i = 0; i < NF; i++) {
        const mp = colMap[i], m = mp.m, px = colPx[i], py = mp.py;
        let inside = Math.min(py + 0.5, m.h - 0.5 - py);
        if (!fill) inside = Math.min(inside, px + 0.5, m.w - 0.5 - px);
        f[j * NF + i] = Math.min(sampleSdf(m, px, py), inside) * mp.s + grow;
      }
    }
  }

  /**
   * Feld eines Bandes. Z ist die Sicht des Bandes auf das Zonenraster (eigenes f, lo/hi/zc/Rref des Bandes);
   * berechnet werden die Zeilen Z.j0..Z.j1, alle übrigen bleiben −1 (dort liegt das Fenster ohnehin unter −1).
   */
  function computeField(Z, ctx, b) {
    const { NF } = ctx, f = Z.f;
    f.fill(-1);
    const rot = (b.rot || 0) * Math.PI / 180, h = Z.hi - Z.lo;
    if (b.kind === 'image') fieldImage(Z, ctx, b);
    else if (b.kind === 'dots') fieldDots(Z, ctx, b);
    else if (b.kind === 'ring') { for (let j = Z.j0; j <= Z.j1; j++) f.fill(1, j * NF, (j + 1) * NF); }
    else {
      const C = TAU * Z.Rref, w = clamp(b.line || 1, 0.3, h * 0.9);
      if (b.kind === 'meander') {
        const u = (h - w) / 3, N = Math.max(3, Math.round(C / (4 * u))), p = C / N, ux = p / 4, yb = -(h - w) / 2;
        const g = [[0, 0], [0, 3], [3, 3], [3, 1], [2, 1], [2, 2], [1, 2], [1, 0], [4, 0]];
        strokeField(Z, ctx, p, g.map(q => [q[0] * ux, yb + q[1] * u]), w, true, rot);
      } else {
        const N = Math.max(2, b.reps | 0), p = C / N, A = (h - w) / 2, pts = [];
        if (b.kind === 'zigzag') pts.push([0, -A], [p / 2, A], [p, -A]);
        else for (let k = 0; k <= 32; k++) pts.push([k * p / 32, -A * Math.cos(TAU * k / 32)]);
        strokeField(Z, ctx, p, pts, w, false, rot);
      }
    }
    // Motivfenster: sauberer Schnitt an Ober- und Unterkante des Bandes. „Negativ“ füllt das Band und spart das Motiv aus.
    const sign = b.invert ? -1 : 1;
    for (let j = Z.j0; j <= Z.j1; j++) {
      const z = Z.zf[j], win = Math.min(z - Z.lo, Z.hi - z), o = j * NF;
      for (let i = 0; i < NF; i++) { const v = sign * f[o + i]; f[o + i] = v === v ? Math.min(v, win) : -1; }
    }
  }

  /**
   * Entfernt Inseln und Löcher aus weniger als minCells Rasterknoten (nicht druckbar). Sie übernehmen das
   * häufigste angrenzende Etikett: Löcher schließen sich, Inseln verschwinden oder gehen in der Nachbarfarbe auf.
   */
  function despeckle(lab, NF, NJ, minCells) {
    if (!(minCells >= 1)) return 0;
    const n = (NJ + 1) * NF, seen = new Uint8Array(n), queue = new Int32Array(n), votes = new Int32Array(256);
    let removed = 0;
    for (let pass = 0; pass < 2; pass++) {       // 0: Löcher (Körper) schließen, 1: Inseln (Farben) entfernen
      seen.fill(0);
      for (let s = 0; s < n; s++) {
        const L0 = lab[s];
        if (seen[s] || (L0 === 1) !== (pass === 0)) continue;
        let head = 0, tail = 0; queue[tail++] = s; seen[s] = 1;
        const look = t => {
          const l = lab[t];
          if (l !== L0) votes[l]++;
          else if (!seen[t]) { seen[t] = 1; queue[tail++] = t; }
        };
        while (head < tail) {
          const c = queue[head++], j = (c / NF) | 0, i = c - j * NF;
          look(i + 1 === NF ? c + 1 - NF : c + 1);
          look(i === 0 ? c + NF - 1 : c - 1);
          if (j > 0) look(c - NF);
          if (j < NJ) look(c + NF);
        }
        let best = 0, bestV = 0;
        for (let l = 1; l < 256; l++) if (votes[l]) { if (votes[l] > bestV) { bestV = votes[l]; best = l; } votes[l] = 0; }
        if (tail < minCells && best) { for (let q = 0; q < tail; q++) lab[queue[q]] = best; removed++; }
      }
    }
    return removed;
  }

  /* --------------------------------------------------------- Bandvernetzung */

  /**
   * Vernetzt eine Zone. lab: Etikett je Rasterknoten (1 = Körper, ab 2 = Farbe), edgeT(a, b): Anteil auf der
   * Strecke Knoten a → Knoten b, an dem das Etikett wechselt, vis(n, c): Sichtbarkeitsfeld der Farbe c (> 0 = sichtbar).
   * slots[c].mesh nimmt die Einlage der Farbe c auf.
   */
  function meshBand(Z, ctx, body, slots, ringLo, ringHi, lab, edgeT, vis) {
    const { NF, NC, BX, dTheta, cosT, sinT, depth, raise } = ctx;
    const BY = Z.BY, zf = Z.zf, Rf = Z.Rf, NJ = zf.length - 1, NBZ = NJ / BY, nN = (NJ + 1) * NF;
    const cw = dTheta * Z.Rref;                       // Zellbreite in mm (auf Zonenmitte bezogen)

    // --- Summentabellen von Etikett und Etikett² (eine Spalte mehr für den Umlauf): einheitlich ⇔ Streuung 0
    const W1 = NF + 2, S1 = new Float64Array((NJ + 2) * W1), S2 = new Float64Array((NJ + 2) * W1);
    for (let j = 0; j <= NJ; j++) {
      let r1 = 0, r2 = 0;
      for (let i = 0; i <= NF; i++) {
        const l = lab[j * NF + (i === NF ? 0 : i)], o = (j + 1) * W1 + i + 1, u = j * W1 + i + 1;
        r1 += l; r2 += l * l;
        S1[o] = S1[u] + r1; S2[o] = S2[u] + r2;
      }
    }
    function uniform(i0, j0, sx, sy) {     // Etikett des Blocks, wenn er einheitlich ist, sonst 0
      const a = (j0 + sy + 1) * W1 + i0 + sx + 1, b = j0 * W1 + i0 + sx + 1, c = (j0 + sy + 1) * W1 + i0, d = j0 * W1 + i0;
      const s1 = S1[a] - S1[b] - S1[c] + S1[d], s2 = S2[a] - S2[b] - S2[c] + S2[d], n = (sx + 1) * (sy + 1);
      return n * s2 === s1 * s1 ? s1 / n : 0;
    }

    // --- 2D-Triangulierung. ref = knotenindex<<3 | art (0 Knoten, 1 Kante nach rechts, 2 Kante nach oben,
    //     3 Diagonale nach rechts oben, 4/5 Dreierpunkt im unteren/oberen Dreieck der Zelle)
    const T = new Tri2(NF * cw);
    const idN = new Int32Array(nN).fill(-1), idH = new Int32Array(nN).fill(-1), idV = new Int32Array(nN).fill(-1), idD = new Int32Array(nN).fill(-1);
    const right = idx => (idx % NF) + 1 === NF ? idx + 1 - NF : idx + 1;
    function vid(ref) {
      const kind = ref & 7, idx = ref >>> 3, j = (idx / NF) | 0, i = idx - j * NF;
      let id;
      if (kind === 0) {
        id = idN[idx];
        if (id < 0) {
          const ring = (j === 0 || j === NJ) ? (j === 0 ? ringLo : ringHi) + i / BX : -1;
          id = idN[idx] = T.addVert(i * cw, zf[j], ref, ring);
        }
      } else if (kind === 1) {
        id = idH[idx];
        if (id < 0) { const t = edgeT(idx, right(idx)); id = idH[idx] = T.addVert((i + t) * cw, zf[j], ref, -1); }
      } else if (kind === 2) {
        id = idV[idx];
        if (id < 0) { const t = edgeT(idx, idx + NF); id = idV[idx] = T.addVert(i * cw, zf[j] + t * (zf[j + 1] - zf[j]), ref, -1); }
      } else {
        id = idD[idx];
        if (id < 0) { const t = edgeT(idx, right(idx) + NF); id = idD[idx] = T.addVert((i + t) * cw, zf[j] + t * (zf[j + 1] - zf[j]), ref, -1); }
      }
      return id;
    }
    const tri2 = (a, b, c, l) => { T.addTri(vid(a), vid(b), vid(c), l); };

    // --- Quadtree-Blätter sammeln
    const used = new Uint8Array(nN), leaves = [], cells = [];
    const node = (i, j) => j * NF + (i >= NF ? i - NF : i);
    function leaf(i0, j0, sx, sy, l) {
      leaves.push(i0, j0, sx, sy, l);
      used[node(i0, j0)] = used[node(i0 + sx, j0)] = used[node(i0 + sx, j0 + sy)] = used[node(i0, j0 + sy)] = 1;
    }
    function sub(i0, j0, size) {
      const l = uniform(i0, j0, size, size);
      if (l) { leaf(i0, j0, size, size, l); return; }
      if (size === 1) { cells.push(i0, j0); used[node(i0, j0)] = used[node(i0 + 1, j0)] = used[node(i0 + 1, j0 + 1)] = used[node(i0, j0 + 1)] = 1; return; }
      const h = size >> 1;
      sub(i0, j0, h); sub(i0 + h, j0, h); sub(i0, j0 + h, h); sub(i0 + h, j0 + h, h);
    }
    for (let J = 0; J < NBZ; J++) for (let I = 0; I < NC; I++) {
      const i0 = I * BX, j0 = J * BY, l = uniform(i0, j0, BX, BY);
      if (l) leaf(i0, j0, BX, BY, l);
      else for (let ii = 0; ii < BX; ii += BY) sub(i0 + ii, j0, BY);
    }

    // --- einheitliche Blätter: Fächer über alle Randknoten, die ein Nachbar benutzt
    const per = [];
    for (let q = 0; q < leaves.length; q += 5) {
      const i0 = leaves[q], j0 = leaves[q + 1], sx = leaves[q + 2], sy = leaves[q + 3], l = leaves[q + 4];
      per.length = 0;
      for (let k = 0; k < sx; k++) { const nd = node(i0 + k, j0); if (k === 0 || used[nd]) per.push(nd << 3); }
      for (let k = 0; k < sy; k++) { const nd = node(i0 + sx, j0 + k); if (k === 0 || used[nd]) per.push(nd << 3); }
      for (let k = 0; k < sx; k++) { const nd = node(i0 + sx - k, j0 + sy); if (k === 0 || used[nd]) per.push(nd << 3); }
      for (let k = 0; k < sy; k++) { const nd = node(i0, j0 + sy - k); if (k === 0 || used[nd]) per.push(nd << 3); }
      if (per.length === 4) { tri2(per[0], per[1], per[2], l); tri2(per[0], per[2], per[3], l); }
      else {
        const ctr = node(i0 + (sx >> 1), j0 + (sy >> 1)) << 3;
        for (let k = 0; k < per.length; k++) tri2(ctr, per[k], per[k + 1 === per.length ? 0 : k + 1], l);
      }
    }

    // --- Konturzellen
    const pl = new Int32Array(8), c = new Int32Array(4), e = new Int32Array(4), s = new Uint8Array(4);
    const A = new Int32Array(4), L = new Uint8Array(4), q1 = [0, 0], q2 = [0, 0], q3 = [0, 0];
    let ci = 0, cj = 0;
    const fan = (n, l) => { for (let k = 1; k + 1 < n; k++) tri2(pl[0], pl[k], pl[k + 1], l); };
    // Kante zwischen zwei Zellecken (0 unten links, 1 unten rechts, 2 oben rechts, 3 oben links)
    function eref(u, v) {
      if (u > v) { const w = u; u = v; v = w; }
      if (v - u === 1) return e[u];
      return u === 0 && v === 3 ? e[3] : (A[0] << 3) | 3;
    }
    function eloc(u, v, out) {               // Lage des Wechsels in Zellkoordinaten
      if (u > v) { const w = u; u = v; v = w; }
      if (u === 0 && v === 1) { out[0] = edgeT(A[0], A[1]); out[1] = 0; }
      else if (u === 1 && v === 2) { out[0] = 1; out[1] = edgeT(A[1], A[2]); }
      else if (u === 2 && v === 3) { out[0] = edgeT(A[3], A[2]); out[1] = 1; }
      else if (u === 0 && v === 3) { out[0] = 0; out[1] = edgeT(A[0], A[3]); }
      else { const t = edgeT(A[0], A[2]); out[0] = t; out[1] = t; }
    }
    // Marching Triangles für Zellen mit drei oder vier Farben; jede Farbe bleibt je Dreieck zusammenhängend
    function mtri(p, q, r, jk) {
      if (L[p] === L[q] && L[q] === L[r]) { tri2(c[p], c[q], c[r], L[p]); return; }
      if (L[p] !== L[q] && L[q] !== L[r] && L[p] !== L[r]) {
        eloc(p, q, q1); eloc(q, r, q2); eloc(r, p, q3);
        const lx = (q1[0] + q2[0] + q3[0]) / 3, ly = (q1[1] + q2[1] + q3[1]) / 3;
        const J = T.addVert((ci + lx) * cw, zf[cj] + ly * (zf[cj + 1] - zf[cj]), (A[0] << 3) | jk, -1);
        const P = vid(c[p]), Q = vid(c[q]), R = vid(c[r]), Epq = vid(eref(p, q)), Eqr = vid(eref(q, r)), Erp = vid(eref(r, p));
        T.addTri(P, Epq, J, L[p]); T.addTri(P, J, Erp, L[p]);
        T.addTri(Q, Eqr, J, L[q]); T.addTri(Q, J, Epq, L[q]);
        T.addTri(R, Erp, J, L[r]); T.addTri(R, J, Eqr, L[r]);
        return;
      }
      // zwei Etiketten: zyklisch drehen, bis r die abweichende Ecke ist
      if (L[q] === L[r]) { const t = p; p = q; q = r; r = t; }
      else if (L[p] === L[r]) { const t = r; r = q; q = p; p = t; }
      const Eqr = eref(q, r), Erp = eref(r, p);
      tri2(Eqr, c[r], Erp, L[r]);
      tri2(Erp, c[p], c[q], L[p]); tri2(Erp, c[q], Eqr, L[p]);
    }
    for (let qq = 0; qq < cells.length; qq += 2) {
      const i = cells[qq], j = cells[qq + 1], i1 = i + 1 === NF ? 0 : i + 1;
      ci = i; cj = j;
      A[0] = j * NF + i; A[1] = j * NF + i1; A[2] = A[1] + NF; A[3] = A[0] + NF;
      let X = 0, Y = 255;
      for (let k = 0; k < 4; k++) { L[k] = lab[A[k]]; c[k] = A[k] << 3; if (L[k] > X) X = L[k]; if (L[k] < Y) Y = L[k]; }
      // Kanten: 0 unten (c0–c1), 1 rechts (c1–c2), 2 oben (c3–c2), 3 links (c0–c3)
      e[0] = (A[0] << 3) | 1; e[1] = (A[1] << 3) | 2; e[2] = (A[3] << 3) | 1; e[3] = (A[0] << 3) | 2;
      if (L[0] !== X && L[0] !== Y || L[1] !== X && L[1] !== Y || L[2] !== X && L[2] !== Y || L[3] !== X && L[3] !== Y) {
        mtri(0, 1, 2, 4); mtri(0, 2, 3, 5);
        continue;
      }
      for (let k = 0; k < 4; k++) s[k] = L[k] === X ? 1 : 0;
      const cnt = s[0] + s[1] + s[2] + s[3];
      if (cnt === 2 && s[0] === s[2]) {
        // Sattel: der Mittelwert entscheidet, welche Diagonale verbunden ist
        const centerIn = vis(A[0], X) + vis(A[1], X) + vis(A[2], X) + vis(A[3], X) > 0;
        const k = (centerIn ? s[0] : !s[0]) ? 0 : 1;      // k: eine Ecke der zusammenhängenden Seite
        const lc = centerIn ? X : Y, lo = centerIn ? Y : X;
        pl[0] = c[k]; pl[1] = e[k]; pl[2] = e[(k + 1) & 3]; pl[3] = c[(k + 2) & 3]; pl[4] = e[(k + 2) & 3]; pl[5] = e[(k + 3) & 3];
        fan(6, lc);
        pl[0] = e[k]; pl[1] = c[(k + 1) & 3]; pl[2] = e[(k + 1) & 3]; fan(3, lo);
        pl[0] = e[(k + 2) & 3]; pl[1] = c[(k + 3) & 3]; pl[2] = e[(k + 3) & 3]; fan(3, lo);
        continue;
      }
      // genau ein zusammenhängender Lauf von X-Ecken: a … a+cnt−1
      let a = 0; while (!(s[a] && !s[(a + 3) & 3])) a++;
      const before = e[(a + 3) & 3], after = e[(a + cnt - 1) & 3];
      let n = 0; pl[n++] = before;
      for (let k = 0; k < cnt; k++) pl[n++] = c[(a + k) & 3];
      pl[n++] = after; fan(n, X);
      n = 0; pl[n++] = after;
      for (let k = cnt; k < 4; k++) pl[n++] = c[(a + k) & 3];
      pl[n++] = before; fan(n, Y);
    }
    Z.trisRaw = T.alive;

    // --- Ausdünnen
    if (ctx.simplify) T.decimate(BX * cw * 1.001, BY * Z.ch * 1.001, ctx.tol);

    // --- Ausgabe auf die radialen Lagen
    function layer(mesh, off, useRing) {
      const map = new Int32Array(T.nv).fill(-1);
      return function (k) {
        let id = map[k];
        if (id >= 0) return id;
        if (useRing && T.vring[k] >= 0) return (map[k] = T.vring[k]);
        const ref = T.vref[k], idx = ref >>> 3, j = (idx / NF) | 0;
        if ((ref & 7) === 0) {
          const i = idx - j * NF, rho = Rf[j] + off;
          id = mesh.vert(rho * cosT[i], rho * sinT[i], zf[j]);
        } else {
          const y = T.vy[k], s = j < NJ ? (y - zf[j]) / (zf[j + 1] - zf[j]) : 0;
          const rho = Rf[j] + (j < NJ ? s * (Rf[j + 1] - Rf[j]) : 0) + off, th = T.vx[k] / cw * dTheta;
          id = mesh.vert(rho * Math.cos(th), rho * Math.sin(th), y);
        }
        return (map[k] = id);
      };
    }
    const bR = layer(body, 0, true), bD = layer(body, -depth, false);
    const lays = [];
    function lay(l) {
      let o = lays[l];
      if (!o) {
        const mesh = slots[l].mesh, iT = layer(mesh, raise, false);
        o = lays[l] = { mesh, iT, iD: layer(mesh, -depth, false), iM: raise > 0 ? layer(mesh, 0, false) : iT };
      }
      return o;
    }
    const tv = T.tv, tl = T.tl;
    // Etikett des Dreiecks jenseits der gerichteten Kante a→b (0 = Rand des Streifens)
    function across(a, b) {
      for (let cn = T.vhead[b]; cn >= 0; cn = T.cnext[cn]) {
        const t = (cn / 3) | 0;
        if (tv[3 * t + (cn - 3 * t + 1) % 3] === a) return tl[t];
      }
      return 0;
    }
    let nIn = 0;
    for (let t = 0; t < T.nt; t++) {
      const l = tl[t];
      if (!l) continue;
      const a = tv[3 * t], b = tv[3 * t + 1], cc = tv[3 * t + 2];
      if (l === 1) { body.face(bR(a), bR(b), bR(cc), G_SKIN); continue; }
      nIn++;
      const o = lay(l), inlay = o.mesh;
      body.face(bD(a), bD(b), bD(cc), G_POCKET);
      inlay.face(o.iT(a), o.iT(b), o.iT(cc), G_SKIN);
      inlay.face(o.iD(cc), o.iD(b), o.iD(a), G_POCKET);
      for (let k = 0; k < 3; k++) {
        const u = tv[3 * t + k], w = tv[3 * t + (k + 1) % 3];      // Kante u→w, die Farbe liegt links
        const nl = across(u, w);
        if (nl === l) continue;
        if (nl < 2) {                                               // Grenze zum Körper: Taschenwand
          const uD = bD(u), wD = bD(w), uR = bR(u), wR = bR(w);
          body.face(uD, wR, wD, G_WALL); body.face(uD, uR, wR, G_WALL);
        }
        // Wand der Einlage (an einer anderen Farbe liegt die Nachbareinlage mit gegenläufiger Wand an)
        const u0 = o.iD(u), w0 = o.iD(w), u1 = o.iM(u), w1 = o.iM(w);
        inlay.face(u0, w0, w1, G_WALL); inlay.face(u0, w1, u1, G_WALL);
        if (raise > 0) {
          const u2 = o.iT(u), w2 = o.iT(w);
          inlay.face(u1, w1, w2, G_WALL); inlay.face(u1, w2, u2, G_WALL);
        }
      }
    }
    Z.trisFinal = T.alive;
    return nIn;
  }

  /* ------------------------------------------------------------- Hauptaufbau */

  /**
   * params: {
   *   H, profile: [{v, r}], wall, floor, depth, raise, cell, minArea, simplify,
   *   bands: [{ kind, color, name, pos (0..1), height, reps, rot, ... }]
   * }
   * Ergebnis: { parts: [{key, name, color, positions, indices, groups, volume}], stats, warnings, zones }
   */
  function build(params) {
    const warnings = [];
    const H = params.H;
    const wall = clamp(params.wall, 0.8, 20), floor = clamp(params.floor, 0.4, H * 0.5);
    const depth = clamp(params.depth, 0.2, wall - 0.4), raise = Math.max(0, params.raise || 0);
    const prof = makeProfile(params.profile, H, wall);
    const cellSize = clamp(params.cell || 0.4, 0.15, 2);
    const eps = clamp(0.05 * cellSize, 0.01, 0.04);          // zulässige Sehnenabweichung der glatten Flächen
    // Ringauflösung aus der Sehnentoleranz, Feinraster aus der Zellgröße; beide über BX gekoppelt
    const nfT = TAU * prof.rmax / cellSize, ncT = Math.PI * Math.sqrt(prof.rmax / (2 * eps));
    const BX = 1 << clamp(Math.round(Math.log2(nfT / ncT)), 2, 4);
    const NC = clamp(Math.round(nfT / BX / 4) * 4, 32, 720), NF = NC * BX, dTheta = TAU / NF;
    const cosT = new Float64Array(NF), sinT = new Float64Array(NF);
    for (let i = 0; i < NF; i++) { cosT[i] = Math.cos(i * dTheta); sinT[i] = Math.sin(i * dTheta); }
    const ctx = { NF, NC, BX, dTheta, cosT, sinT, depth, raise, prof, simplify: params.simplify !== false, tol: clamp(0.05 * cellSize, 0.008, 0.04) };

    const zones = layoutBands(params.bands || [], H, warnings);
    const body = new Mesh();

    // --- Außenhaut: Ringe
    const ringZ = [0], seg = [];      // seg[k]: Zone zwischen Ring k und k+1 (oder null = glatt)
    function plainTo(zTo) {
      for (const z of rowsBetween(prof.R, ringZ[ringZ.length - 1], zTo, eps, H)) { ringZ.push(z); seg.push(null); }
    }
    for (const Z of zones) { plainTo(Z.zLo); ringZ.push(Z.zHi); seg.push(Z); }
    plainTo(H);
    const ringBase = new Int32Array(ringZ.length);
    for (let k = 0; k < ringZ.length; k++) {
      const z = ringZ[k], rho = prof.R(z);
      ringBase[k] = body.nv;
      for (let I = 0; I < NC; I++) body.vert(rho * cosT[I * BX], rho * sinT[I * BX], z);
    }

    // --- Außenhaut: Flächen
    const inlays = new Map(), slots = [];    // Farbe → { mesh, names, color, top, label }; slots[label]
    function slotFor(color) {
      let slot = inlays.get(color);
      if (!slot) {
        slot = { mesh: new Mesh(), names: [], color, top: 0, label: 2 + inlays.size };
        inlays.set(color, slot); slots[slot.label] = slot;
      }
      return slot;
    }
    const minArea = params.minArea == null ? 0.5 : params.minArea;
    for (let k = 0; k < seg.length; k++) {
      const a = ringBase[k], b = ringBase[k + 1], Z = seg[k];
      if (!Z) {
        for (let I = 0; I < NC; I++) {
          const I1 = I + 1 === NC ? 0 : I + 1;
          body.face(a + I, a + I1, b + I1, G_SKIN); body.face(a + I, b + I1, b + I, G_SKIN);
        }
        continue;
      }
      // feines Raster der Zone; Blockhöhe BY folgt der Profilkrümmung
      Z.Rref = prof.R(Z.zc);
      const cz = TAU * Z.Rref / NF;
      const kMax = rowsBetween(prof.R, Z.zLo, Z.zHi, eps, H).maxCurvature, slope = Math.abs(prof.dR(Z.zc));
      const lv = Math.sqrt(8 * eps / Math.max(kMax, 1e-9)) / Math.sqrt(1 + slope * slope);
      let BY = BX; while (BY > 2 && BY * cz > lv) BY >>= 1;
      const NB = Math.max(1, Math.round((Z.zB - Z.zA) / (BY * cz))), NJ = (NB + 2) * BY;
      Z.BY = BY; Z.ch = (Z.zB - Z.zA) / (NB * BY);
      Z.zf = new Float64Array(NJ + 1); Z.Rf = new Float64Array(NJ + 1);
      for (let j = 0; j <= NJ; j++) {
        let z;
        if (j <= BY) z = Z.zLo + (Z.zA - Z.zLo) * j / BY;
        else if (j < NJ - BY) z = Z.zA + (Z.zB - Z.zA) * (j - BY) / (NB * BY);
        else z = Z.zB + (Z.zHi - Z.zB) * (j - (NJ - BY)) / BY;
        Z.zf[j] = z; Z.Rf[j] = prof.R(z);
      }
      // Felder der Bänder (nach Ebene aufsteigend), jedes in seinen eigenen Maßen
      const nN = (NJ + 1) * NF, mem = Z.members, nb = mem.length;
      const fields = [], colLab = new Uint8Array(nb), hits = new Int32Array(nb);
      for (let q = 0; q < nb; q++) {
        const m = mem[q], V = Object.create(Z);
        V.f = new Float32Array(nN); V.lo = m.lo; V.hi = m.hi; V.zc = m.zc; V.Rref = prof.R(m.zc);
        let j0 = BY, j1 = NJ - BY;
        while (j0 < j1 && Z.zf[j0 + 1] <= m.lo - 1) j0++;
        while (j1 > j0 && Z.zf[j1 - 1] >= m.hi + 1) j1--;
        V.j0 = j0; V.j1 = j1;
        computeField(V, ctx, m.band);
        fields.push(V.f);
        colLab[q] = slotFor(m.band.color || '#1d2f8f').label;
      }
      // Etiketten: das oberste Band mit positivem Feld bestimmt die Farbe. Randreihen bleiben Körper.
      const lab = new Uint8Array(nN).fill(1);
      for (let n = (BY + 1) * NF, end = (NJ - BY) * NF; n < end; n++) {
        let top = -1;
        for (let q = 0; q < nb; q++) if (fields[q][n] > 0) { top = q; hits[q]++; }
        if (top >= 0) lab[n] = colLab[top];
      }
      const cellArea = (TAU * Z.Rref / NF) * ((Z.zB - Z.zA) / (NJ - 2 * BY));
      Z.removed = despeckle(lab, NF, NJ, minArea / cellArea);
      // Sichtbarkeit der Farbe c: ein Band dieser Farbe ist positiv und kein darüberliegendes Band anderer Farbe
      const vis = (n, c) => {
        let best = -Infinity;
        for (let q = 0; q < nb; q++) {
          if (colLab[q] !== c) continue;
          let v = fields[q][n];
          for (let r = q + 1; r < nb; r++) if (colLab[r] !== c) { const w = -fields[r][n]; if (w < v) v = w; }
          if (v > best) best = v;
        }
        return best;
      };
      // Anteil auf der Strecke a→b, an dem das Etikett wechselt (Nullstelle der Sichtbarkeit der höheren Farbe)
      const edgeT = (na, nb2) => {
        const X = Math.max(lab[na], lab[nb2]), ga = vis(na, X), gb = vis(nb2, X);
        return clamp((ga > 0) !== (gb > 0) ? ga / (ga - gb) : 0.5, TMIN, 1 - TMIN);
      };
      Z.inTris = meshBand(Z, ctx, body, slots, a, b, lab, edgeT, vis);
      const present = new Uint8Array(256);
      for (let n = 0; n < nN; n++) present[lab[n]] = 1;
      for (let q = 0; q < nb; q++) {
        const m = mem[q], slot = slots[colLab[q]];
        if (hits[q] && present[colLab[q]]) { slot.names.push({ z: m.zc, name: m.band.name || m.band.kind }); slot.top = Math.max(slot.top, m.hi); }
        else warnings.push({ code: 'band_empty', band: m.idx });
      }
    }

    // --- Boden außen (z = 0)
    {
      const c = body.vert(0, 0, 0), a = ringBase[0];
      for (let I = 0; I < NC; I++) body.face(c, a + (I + 1 === NC ? 0 : I + 1), a + I, G_BOTTOM);
    }
    // --- Innenhaut
    const inZ = [floor].concat(rowsBetween(prof.Rin, floor, H, eps, H)), nIn = inZ.length - 1;
    const inBase = new Int32Array(nIn + 1);
    for (let k = 0; k <= nIn; k++) {
      const z = inZ[k], rho = prof.Rin(z);
      inBase[k] = body.nv;
      for (let I = 0; I < NC; I++) body.vert(rho * cosT[I * BX], rho * sinT[I * BX], z);
    }
    for (let k = 0; k < nIn; k++) {
      const a = inBase[k], b = inBase[k + 1];
      for (let I = 0; I < NC; I++) {
        const I1 = I + 1 === NC ? 0 : I + 1;
        body.face(a + I, b + I1, a + I1, G_INNER); body.face(a + I, b + I, b + I1, G_INNER);
      }
    }
    {
      const c = body.vert(0, 0, floor), a = inBase[0];
      for (let I = 0; I < NC; I++) body.face(c, a + I, a + (I + 1 === NC ? 0 : I + 1), G_FLOOR);
    }
    // --- Rand oben
    {
      const o = ringBase[ringZ.length - 1], n = inBase[nIn];
      for (let I = 0; I < NC; I++) {
        const I1 = I + 1 === NC ? 0 : I + 1;
        body.face(n + I, o + I, o + I1, G_RIM); body.face(n + I, o + I1, n + I1, G_RIM);
      }
    }

    // --- Ergebnis
    const parts = [];
    parts.push(Object.assign(body.finish(), { key: 'body', name: 'Körper', color: params.bodyColor || '#f1eee6', volume: body.volume() }));
    let k = 0;
    for (const slot of [...inlays.values()].sort((a, b) => b.top - a.top)) {      // von oben nach unten, wie in der Bandliste
      if (!slot.mesh.nt) continue;
      k++;
      const names = [...new Set(slot.names.sort((a, b) => b.z - a.z).map(x => x.name))];
      parts.push(Object.assign(slot.mesh.finish(), {
        key: 'inlay' + k, name: names.join(' + '), color: slot.color, volume: slot.mesh.volume(),
      }));
    }
    // Fassungsvermögen
    let cap = 0;
    { const n = 400, dz = (H - floor) / n; for (let i = 0; i < n; i++) { const r = prof.Rin(floor + (i + 0.5) * dz); cap += Math.PI * r * r * dz; } }
    const stats = {
      H, dMax: 2 * prof.rmax, dMin: 2 * prof.rmin, dTop: 2 * prof.R(H), dBase: 2 * prof.R(0), zAtMax: prof.zAtMax,
      wall, floor, depth, raise,
      overhangDeg: prof.overhangDeg, zAtOverhang: prof.zAtOverhang,
      capacity: cap / 1000,                                  // ml
      segments: NC, cell: TAU * prof.rmax / NF, chord: eps,
      triangles: parts.reduce((s, p) => s + p.indices.length / 3, 0),
      volume: parts.reduce((s, p) => s + p.volume, 0) / 1000,  // cm³
    };
    return {
      parts, stats, warnings,
      zones: zones.map(Z => ({ bands: Z.members.map(m => m.idx), lo: Z.lo, hi: Z.hi, zLo: Z.zLo, zHi: Z.zHi, removed: Z.removed || 0, empty: !Z.inTris, trisRaw: Z.trisRaw, trisFinal: Z.trisFinal })),
      profile: prof,
    };
  }

  /* ---------------------------------------------------------------- Export */

  /** Binäres STL (Millimeter, Z nach oben, Boden auf z = 0). */
  function toSTL(part, title) {
    const p = part.positions, t = part.indices, n = t.length / 3;
    const buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf), u8 = new Uint8Array(buf);
    const head = ('Motivvasen-Generator ' + (title || '')).replace(/[^\x20-\x7e]/g, '?').slice(0, 79);
    for (let i = 0; i < head.length; i++) u8[i] = head.charCodeAt(i);
    dv.setUint32(80, n, true);
    let o = 84;
    for (let i = 0; i < n; i++) {
      const a = 3 * t[3 * i], b = 3 * t[3 * i + 1], c = 3 * t[3 * i + 2];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true);
      dv.setFloat32(o + 12, p[a], true); dv.setFloat32(o + 16, p[a + 1], true); dv.setFloat32(o + 20, p[a + 2], true);
      dv.setFloat32(o + 24, p[b], true); dv.setFloat32(o + 28, p[b + 1], true); dv.setFloat32(o + 32, p[b + 2], true);
      dv.setFloat32(o + 36, p[c], true); dv.setFloat32(o + 40, p[c + 1], true); dv.setFloat32(o + 44, p[c + 2], true);
      o += 50;
    }
    return buf;
  }

  let crcTable = null;
  function crc32(u8) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
    }
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  async function deflateRaw(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const stream = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch (err) { return null; }
  }
  /** ZIP-Archiv aus [{name, data: Uint8Array}] – komprimiert, wenn der Browser es kann. Liefert die Teilstücke für einen Blob. */
  async function makeZip(files, date) {
    const enc = new TextEncoder(), d = date || new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const chunks = [], central = [];
    let offset = 0;
    for (const file of files) {
      const name = enc.encode(file.name), raw = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
      const crc = crc32(raw), packed = await deflateRaw(raw);
      const useDeflate = packed && packed.length < raw.length, data = useDeflate ? packed : raw;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, useDeflate ? 8 : 0, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, raw.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, useDeflate ? 8 : 0, true); ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, raw.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    }
    let cdSize = 0; for (const c of central) cdSize += c.length;
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return [...chunks, ...central, new Uint8Array(end.buffer)];
  }

  return {
    build, makeProfile, prepareImage, detectMode, toSTL, makeZip, crc32, bandWindowHeight, bandSpan,
    GROUPS: { G_SKIN, G_POCKET, G_WALL, G_INNER, G_BOTTOM, G_RIM, G_FLOOR },
    PADZ, MARG,
  };
});
