/* Motivvasen-Generator – Oberfläche */
(function () {
  'use strict';
  const Core = window.VaseCore, Motifs = window.VaseMotifs;
  const $ = (s, el) => (el || document).querySelector(s);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const Lang = window.VaseText, _t = Lang.t;
  const nf = d => new Intl.NumberFormat(Lang.lang === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  let F0, F1, F2;
  const setFormats = () => { F0 = nf(0); F1 = nf(1); F2 = nf(2); };
  setFormats();
  const f0 = v => F0.format(v), f1 = v => F1.format(v), f2 = v => F2.format(v);

  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;                 // nur für feste Symbol-Markups
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) {
      const kid = arguments[i];
      if (Array.isArray(kid)) kid.forEach(c => c != null && c !== false && el.append(c));
      else if (kid != null && kid !== false) el.append(kid);
    }
    return el;
  }
  const ICON = {
    up: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 14V4M5.5 8 10 3.5 14.5 8M4 16.5h12"/></svg>',
    trash: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6M8.5 9v4.5M11.5 9v4.5"/></svg>',
    plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>',
    down: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 9 10 13.5 14.5 9M4 16.5h12"/></svg>',
  };

  /* ---------------------------------------------------------------- Zustand */

  const QUALITY = { draft: { cell: 0.6, label: 'Entwurf · 0,6 mm' }, normal: { cell: 0.4, label: 'Normal · 0,4 mm' }, fine: { cell: 0.28, label: 'Fein · 0,28 mm' } };
  const MATERIALS = { PLA: 1.24, PETG: 1.27, ABS: 1.04, ASA: 1.07, TPU: 1.21 };
  const KIND = { image: 'Motiv', dots: 'Punkte', ring: 'Ring', zigzag: 'Zickzack', wave: 'Welle', meander: 'Mäander' };
  // Jede Vorlage bringt eine Verteilung der drei Startbänder mit (t = Punkte oben, m = Motiv, l = Punkte unten)
  const PRESETS = [
    { id: 'bauch', name: 'Bauchvase', H: 135, pts: [[0, 31], [0.06, 38], [0.17, 46.5], [0.33, 53], [0.52, 55], [0.7, 52.5], [0.82, 46], [0.895, 38], [0.94, 33.5], [1, 36.2]],
      t: { pos: 0.835, reps: 26, dotW: 7.4, dotH: 6 }, m: { pos: 0.44, height: 46, reps: 4 }, l: { pos: 0.105, reps: 24, rows: 2, dotW: 4.4, dotH: 5.4, gap: 2.6 } },
    { id: 'zylinder', name: 'Zylinder', H: 120, pts: [[0, 40], [1, 40]],
      t: { pos: 0.86, reps: 22, dotW: 6.4, dotH: 5.6 }, m: { pos: 0.5, height: 44, reps: 4 }, l: { pos: 0.13, reps: 20, rows: 2, dotW: 4.2, dotH: 5.2, gap: 2.4 } },
    { id: 'flasche', name: 'Flasche', H: 180, pts: [[0, 33], [0.05, 37.5], [0.44, 38], [0.6, 30], [0.72, 17], [0.9, 13.5], [1, 17]],
      t: { pos: 0.535, reps: 20, dotW: 6, dotH: 5.4 }, m: { pos: 0.255, height: 44, reps: 3 }, l: { pos: 0.07, reps: 20, rows: 2, dotW: 4.2, dotH: 5.2, gap: 2.4 } },
    { id: 'kelch', name: 'Kelch', H: 150, pts: [[0, 27], [0.1, 24], [0.34, 31], [0.7, 46], [1, 52]],
      t: { pos: 0.9, reps: 28, dotW: 6.8, dotH: 5.6 }, m: { pos: 0.62, height: 44, reps: 4 }, l: { pos: 0.22, reps: 16, rows: 2, dotW: 4.2, dotH: 5.2, gap: 2.4 } },
    { id: 'amphore', name: 'Amphore', H: 190, pts: [[0, 21], [0.05, 26], [0.3, 46], [0.48, 50], [0.66, 44], [0.8, 25], [0.9, 19.5], [1, 26]],
      t: { pos: 0.715, reps: 22, dotW: 6.4, dotH: 5.6 }, m: { pos: 0.46, height: 48, reps: 4 }, l: { pos: 0.15, reps: 18, rows: 2, dotW: 4.2, dotH: 5.2, gap: 2.4 } },
    { id: 'kugel', name: 'Kugel', H: 110, pts: [[0, 33], [0.11, 43], [0.3, 53], [0.5, 56], [0.7, 52], [0.88, 39.5], [1, 31]],
      t: { pos: 0.83, reps: 24, dotW: 6.6, dotH: 5.4 }, m: { pos: 0.47, height: 40, reps: 4 }, l: { pos: 0.12, reps: 22, rows: 2, dotW: 4, dotH: 4.8, gap: 2.2 } },
    { id: 'schale', name: 'Schale', H: 70, pts: [[0, 36], [0.22, 49], [0.6, 64], [1, 70]],
      t: { pos: 0.86, reps: 36, dotW: 7, dotH: 5.6 }, m: { pos: 0.5, height: 26, reps: 6 }, l: { pos: 0.15, reps: 26, rows: 1, dotW: 4.6, dotH: 4.6 } },
  ];
  const FONTS = {
    serif: { label: 'Serif', css: '700 240px Georgia, "Times New Roman", "DejaVu Serif", serif' },
    grotesk: { label: 'Grotesk', css: '600 240px "Barlow", "Bahnschrift", Arial, sans-serif' },
    schmal: { label: 'Schmal', css: '600 240px "Barlow Condensed", "Bahnschrift", "Arial Narrow", sans-serif' },
    schreib: { label: 'Schreibschrift', css: 'italic 600 240px "Segoe Script", "Snell Roundhand", "Brush Script MT", cursive' },
  };
  let uid = 0;
  const newId = p => p + (++uid);

  const state = {
    H: 135, profile: [], preset: 'bauch', bodyColor: '#f1efe9',
    wall: 2.4, floor: 2, depth: 0.8, raise: 0, quality: 'normal', minArea: 0.5, material: 'PLA',
    bands: [], selBand: null, selPoint: -1, tab: 'bands',
    starter: null, bandsTouched: false,          // Kennungen der drei Startbänder; ob schon an den Bändern gedreht wurde
  };
  const images = new Map();     // id → { id, name, sample, mode, threshold, auto, used, mask, w, h, coverage }
  let model = null;             // letztes Ergebnis { parts, stats, warnings, zones }
  let prof = null;              // Profil zum aktuellen Zustand (für Zeichnung und Kennwerte)

  function bandDefaults(kind) {
    const b = { id: newId('b'), kind, on: true, pos: 0.5, rot: 0 };
    if (kind === 'image') Object.assign(b, { color: '#1b2f8a', height: 46, reps: 4, images: [], selImage: null, fit: 'contain', size: 100, mirrorAlt: false, invert: false, grow: 0, smooth: 1 });
    if (kind === 'dots') Object.assign(b, { color: '#59b9e6', reps: 24, rows: 1, dotW: 6, dotH: 6, gap: 2.5, stagger: false });
    if (kind === 'ring') Object.assign(b, { color: '#1b2f8a', height: 1.6 });
    if (kind === 'zigzag') Object.assign(b, { color: '#1b2f8a', height: 12, reps: 18, line: 1.6 });
    if (kind === 'wave') Object.assign(b, { color: '#1b2f8a', height: 10, reps: 12, line: 1.6 });
    if (kind === 'meander') Object.assign(b, { color: '#1b2f8a', height: 12, line: 1.4 });
    return b;
  }
  function setPreset(p) {
    state.preset = p.id; state.H = p.H; state.selPoint = -1;
    state.profile = p.pts.map(q => ({ v: q[0], r: q[1] }));
    // Solange die Startbänder unberührt sind, wandern sie mit der Form an passende Stellen
    if (state.starter && !state.bandsTouched) {
      for (const k of ['t', 'm', 'l']) { const b = state.bands.find(x => x.id === state.starter[k]); if (b) Object.assign(b, p[k]); }
    }
  }
  const imgName = im => im.sample ? _t(im.name) : im.name;      // eigene Dateinamen bleiben, wie sie sind
  function bandLabel(b) {
    const same = state.bands.filter(x => x.kind === b.kind);
    return _t(KIND[b.kind]) + (same.length > 1 ? ' ' + (same.indexOf(b) + 1) : '');
  }
  function bandSummary(b) {
    const z = f0(b.pos * state.H) + ' mm';
    if (b.kind === 'image') return _t('{0} · {1}× · {2} mm hoch · Mitte {3}', !b.images.length ? _t('kein Bild') : b.images.length === 1 ? _t('1 Bild') : _t('{0} Bilder', b.images.length), b.reps, f0(b.height), z);
    if (b.kind === 'dots') return _t('{0} Stück · {1} × {2} mm · Mitte {3}', b.reps * b.rows, f1(b.dotW), f1(b.dotH), z);
    if (b.kind === 'ring') return _t('{0} mm breit · Mitte {1}', f1(b.height), z);
    if (b.kind === 'meander') return _t('{0} mm hoch · Linie {1} mm · Mitte {2}', f0(b.height), f1(b.line), z);
    return _t('{0}× · {1} mm hoch · Mitte {2}', b.reps, f0(b.height), z);
  }

  /* -------------------------------------------- Rechenkern (Worker mit Rückfall) */

  function makeHandler(Core) {
    const raw = new Map(), ready = new Map();
    function prep(id, opts) {
      const r = raw.get(id);
      if (!r) return null;
      const p = Core.prepareImage(r.rgba, r.w, r.h, opts);
      ready.set(id, p);
      return { id, w: p.w, h: p.h, mode: p.mode, threshold: p.threshold, autoThreshold: p.autoThreshold, coverage: p.coverage, bbox: p.bbox, mask: p.mask };
    }
    return function (msg) {
      if (msg.type === 'image') { raw.set(msg.id, { rgba: msg.rgba, w: msg.w, h: msg.h }); return prep(msg.id, msg.opts); }
      if (msg.type === 'image-opts') return prep(msg.id, msg.opts);
      if (msg.type === 'drop') { raw.delete(msg.id); ready.delete(msg.id); return true; }
      if (msg.type === 'build') {
        const P = msg.params;
        for (const b of P.bands) if (b.kind === 'image') b.images = (b.imageIds || []).map(id => ready.get(id)).filter(Boolean);
        const r = Core.build(P);
        return { parts: r.parts, stats: r.stats, warnings: r.warnings, zones: r.zones };
      }
      return null;
    };
  }
  function workerMain(makeHandler) {
    const handle = makeHandler(self.VaseCore);
    self.onmessage = function (e) {
      let out = null, err = null;
      try { out = handle(e.data.msg); } catch (ex) { err = String((ex && ex.stack) || ex); }
      const tr = [];
      if (out && out.parts) for (const p of out.parts) tr.push(p.positions.buffer, p.indices.buffer, p.groups.buffer);
      self.postMessage({ id: e.data.id, out, err }, tr);
    };
  }
  const Engine = (function () {
    let worker = null, seq = 0, local = null;
    const waiting = new Map();
    function fallback() {
      if (worker) { try { worker.terminate(); } catch (e) { /* egal */ } }
      worker = null;
      if (!local) local = makeHandler(Core);
      // offene Aufträge können nicht nachgeholt werden (Bilddaten wurden übergeben) → neu anstoßen
      for (const w of waiting.values()) w.reject(new Error('Rechenkern neu gestartet'));
      waiting.clear();
    }
    try {
      const src = $('#core-src').textContent + '\n(' + workerMain.toString() + ')(' + makeHandler.toString() + ');';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = e => {
        const w = waiting.get(e.data.id);
        if (!w) return;
        waiting.delete(e.data.id);
        if (e.data.err) w.reject(new Error(e.data.err)); else w.resolve(e.data.out);
      };
      worker.onerror = () => { fallback(); document.dispatchEvent(new Event('engine-restart')); };
    } catch (e) { worker = null; local = makeHandler(Core); }
    return {
      threaded: () => !!worker,
      call(msg, transfer) {
        if (worker) {
          return new Promise((resolve, reject) => {
            const id = ++seq; waiting.set(id, { resolve, reject });
            worker.postMessage({ id, msg }, transfer || []);
          });
        }
        return new Promise((resolve, reject) => setTimeout(() => { try { resolve(local(msg)); } catch (e) { reject(e); } }, 0));
      },
    };
  })();

  /* ------------------------------------------------------------ 3D-Vorschau */

  function createView(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in float aOcc;
uniform mat4 uVP; out vec3 vN; out vec3 vP; out float vO;
void main(){ vP=aPos; vN=aNrm; vO=aOcc; gl_Position=uVP*vec4(aPos,1.0); }`;
    const FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in float vO;
uniform vec3 uColor, uEye, uKey, uFill;
out vec4 o;
void main(){
  vec3 N=normalize(vN), V=normalize(uEye-vP);
  float ndl=dot(N,uKey), wrap=max((ndl+0.45)/1.45,0.0);
  vec3 amb=mix(vec3(0.30,0.30,0.33),vec3(0.43,0.45,0.49),N.z*0.5+0.5);
  vec3 lit=amb+vec3(1.0,0.975,0.93)*(0.56*wrap*wrap)+vec3(0.6,0.68,0.9)*(0.2*max(dot(N,uFill),0.0));
  vec3 c=uColor*lit*vO;
  float spec=pow(max(dot(N,normalize(uKey+V)),0.0),70.0)*0.22*step(0.0,ndl);
  float rim=pow(1.0-max(dot(N,V),0.0),4.0)*0.08;
  c+=(spec+rim)*vO;
  o=vec4(pow(clamp(c,0.0,1.0),vec3(1.0/2.2)),1.0);
}`;
    const SVS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform float uR; out vec2 vQ;
void main(){ vQ=aQ; gl_Position=uVP*vec4(aQ*uR*3.2,-0.03,1.0); }`;
    const SFS = `#version 300 es
precision highp float;
in vec2 vQ; uniform float uA; out vec4 o;
void main(){ float r=length(vQ)*3.2; float a=uA*exp(-pow(max(r-0.8,0.0)/0.75,2.0))*smoothstep(3.2,2.3,r); o=vec4(0.0,0.0,0.0,a); }`;
    let prog, sprog, quad, loc = {}, sloc = {};
    let meshes = [];
    function compile(vs, fs) {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    function init() {
      prog = compile(VS, FS); sprog = compile(SVS, SFS);
      for (const n of ['uVP', 'uColor', 'uEye', 'uKey', 'uFill']) loc[n] = gl.getUniformLocation(prog, n);
      for (const n of ['uVP', 'uR', 'uA']) sloc[n] = gl.getUniformLocation(sprog, n);
      quad = gl.createVertexArray(); gl.bindVertexArray(quad);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    init();

    const cam = { az: 0.72, el: 0.2, zoom: 1, H: 100, R: 50 };
    let spin = false, dirty = true, raf = 0, last = 0, lastParts = null;
    const lin = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };

    // Glatte Normalen je Glättungsgruppe; Taschenwände bleiben kantig
    function toBuffers(part) {
      const P = part.positions, T = part.indices, G = part.groups, nv = P.length / 3, nt = G.length, NG = 7, G_WALL = 2;
      const map = new Int32Array(nv * NG).fill(-1);
      const pos = new Float32Array(nt * 9), nrm = new Float32Array(nt * 9), occ = new Float32Array(nt * 3), idx = new Uint32Array(nt * 3);
      const Hh = cam.H || 1;
      let n = 0;
      for (let t = 0; t < nt; t++) {
        const g = G[t], a = 3 * T[3 * t], b = 3 * T[3 * t + 1], c = 3 * T[3 * t + 2];
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (let k = 0; k < 3; k++) {
          const v = T[3 * t + k];
          let rv;
          if (g === G_WALL) rv = -1; else rv = map[v * NG + g];
          if (rv < 0) {
            rv = n++;
            if (g !== G_WALL) map[v * NG + g] = rv;
            pos[3 * rv] = P[3 * v]; pos[3 * rv + 1] = P[3 * v + 1]; pos[3 * rv + 2] = P[3 * v + 2];
            const zr = clamp(P[3 * v + 2] / Hh, 0, 1);
            occ[rv] = (g === 3 || g === 6) ? 0.3 + 0.7 * zr * zr * zr : (g === 1 || g === 2) ? 0.82 : 1;
          }
          nrm[3 * rv] += nx; nrm[3 * rv + 1] += ny; nrm[3 * rv + 2] += nz;
          idx[3 * t + k] = rv;
        }
      }
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(nrm[3 * i], nrm[3 * i + 1], nrm[3 * i + 2]) || 1;
        nrm[3 * i] /= l; nrm[3 * i + 1] /= l; nrm[3 * i + 2] /= l;
      }
      return { pos: pos.subarray(0, 3 * n), nrm: nrm.subarray(0, 3 * n), occ: occ.subarray(0, n), idx };
    }
    function setParts(parts) {
      lastParts = parts;
      for (const m of meshes) { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); }
      meshes = [];
      for (const part of parts) {
        const B = toBuffers(part), vao = gl.createVertexArray(), bufs = [];
        gl.bindVertexArray(vao);
        const attr = (i, data, size) => { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0); };
        attr(0, B.pos, 3); attr(1, B.nrm, 3); attr(2, B.occ, 1);
        const ib = gl.createBuffer(); bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, B.idx, gl.STATIC_DRAW);
        meshes.push({ vao, bufs, count: B.idx.length, part });
      }
      gl.bindVertexArray(null);
      request();
    }
    function mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    }
    const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, Math.round(canvas.clientWidth * dpr)), hh = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
      gl.viewport(0, 0, w, hh);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const aspect = w / hh, fovy = 26 * Math.PI / 180, fovx = 2 * Math.atan(Math.tan(fovy / 2) * aspect);
      const rad = Math.hypot(cam.H / 2, cam.R) * 1.04;
      const dist = rad / Math.sin(Math.min(fovy, fovx) / 2) / cam.zoom;
      const tz = cam.H * 0.47, ce = Math.cos(cam.el), se = Math.sin(cam.el);
      const eye = [dist * ce * Math.cos(cam.az), dist * ce * Math.sin(cam.az), tz + dist * se];
      const zax = norm([eye[0], eye[1], eye[2] - tz]), xax = norm(cross([0, 0, 1], zax)), yax = cross(zax, xax);
      const view = new Float32Array([xax[0], yax[0], zax[0], 0, xax[1], yax[1], zax[1], 0, xax[2], yax[2], zax[2], 0,
        -(xax[0] * eye[0] + xax[1] * eye[1] + xax[2] * eye[2]), -(yax[0] * eye[0] + yax[1] * eye[1] + yax[2] * eye[2]), -(zax[0] * eye[0] + zax[1] * eye[1] + zax[2] * eye[2]), 1]);
      const near = Math.max(1, dist - rad * 1.6), far = dist + rad * 4, f = 1 / Math.tan(fovy / 2), nfi = 1 / (near - far);
      const proj = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nfi, -1, 0, 0, 2 * far * near * nfi, 0]);
      const vp = mul(proj, view);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      // weicher Schatten auf der Standfläche
      gl.useProgram(sprog); gl.uniformMatrix4fv(sloc.uVP, false, vp); gl.uniform1f(sloc.uR, cam.R); gl.uniform1f(sloc.uA, 0.3);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
      gl.useProgram(prog); gl.uniformMatrix4fv(loc.uVP, false, vp); gl.uniform3fv(loc.uEye, eye);
      gl.uniform3fv(loc.uKey, norm([-0.55 * xax[0] + 0.7 * yax[0] + 0.62 * zax[0], -0.55 * xax[1] + 0.7 * yax[1] + 0.62 * zax[1], -0.55 * xax[2] + 0.7 * yax[2] + 0.62 * zax[2]]));
      gl.uniform3fv(loc.uFill, norm([0.85 * xax[0] + 0.1 * yax[0] + 0.45 * zax[0], 0.85 * xax[1] + 0.1 * yax[1] + 0.45 * zax[1], 0.85 * xax[2] + 0.1 * yax[2] + 0.45 * zax[2]]));
      for (const m of meshes) {
        gl.uniform3fv(loc.uColor, lin(m.part.color));
        gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(null);
    }
    function frame(t) {
      raf = 0;
      if (spin) { const dt = Math.min(0.05, (t - last) / 1000 || 0); cam.az += dt * 0.32; dirty = true; }
      last = t;
      if (dirty) { dirty = false; draw(); }
      if (spin) raf = requestAnimationFrame(frame);
    }
    function request() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }

    // Bedienung: ziehen dreht, Mausrad oder zwei Finger zoomen
    const ptrs = new Map(); let pinch = 0, onTouch = null;
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0;
      if (onTouch) onTouch();
    });
    canvas.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (ptrs.size === 1) { cam.az -= dx * 0.0085; cam.el = clamp(cam.el + dy * 0.006, -0.12, 1.45); }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) cam.zoom = clamp(cam.zoom * d / pinch, 0.45, 4);
        pinch = d;
      }
      request();
    });
    const up = e => { ptrs.delete(e.pointerId); pinch = 0; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = clamp(cam.zoom * Math.exp(-e.deltaY * 0.0012), 0.45, 4); if (onTouch) onTouch(); request(); }, { passive: false });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
    canvas.addEventListener('webglcontextrestored', () => { meshes = []; init(); if (lastParts) setParts(lastParts); });
    new ResizeObserver(request).observe(canvas);

    return {
      setParts, request,
      fit(H, R) { cam.H = H; cam.R = R; request(); },
      setSpin(on) { spin = on; last = performance.now(); request(); },
      home() { cam.az = 0.72; cam.el = 0.2; cam.zoom = 1; request(); },
      onTouch(fn) { onTouch = fn; },
      recolor: request,
    };
  }

  /* ---------------------------------------------------------- Bilder laden */

  async function decodeFile(file) {
    let src, w, hgt;
    try { src = await createImageBitmap(file); w = src.width; hgt = src.height; }
    catch (e) {
      src = await new Promise((resolve, reject) => {
        const img = new Image(), url = URL.createObjectURL(file);
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unlesbar')); };
        img.src = url;
      });
      w = src.naturalWidth || 600; hgt = src.naturalHeight || 600;
    }
    const big = Math.max(w, hgt), s = big > 900 ? 900 / big : big < 420 ? 420 / big : 1;
    const cw = Math.max(8, Math.round(w * s)), ch = Math.max(8, Math.round(hgt * s));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, cw, ch);
    if (src.close) src.close();
    return { rgba: ctx.getImageData(0, 0, cw, ch).data, w: cw, h: ch };
  }
  function sampleImage(id) {
    const def = Motifs.LIST.find(m => m.id === id), m = def.make(), s = 760 / Math.max(m.w, m.h);
    const c = document.createElement('canvas'); c.width = Math.round(m.w * s); c.height = Math.round(m.h * s);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    Motifs.paint(ctx, m, s);
    return { rgba: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, name: def.name, tile: !!m.tile };
  }
  let imageWork = 0;                                            // laufende Bildaufträge
  async function textImage(text, key) {
    const font = (FONTS[key] || FONTS.serif).css;
    try { await document.fonts.load(font, text); } catch (e) { /* Ersatzschrift */ }
    const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.font = font;
    const m = ctx.measureText(text), pad = 26;
    const left = Math.max(0, m.actualBoundingBoxLeft || 0), right = Math.max(m.actualBoundingBoxRight || 0, m.width);
    const asc = m.actualBoundingBoxAscent || 180, desc = m.actualBoundingBoxDescent || 60;
    const w = Math.ceil(left + right) + 2 * pad, hh = Math.ceil(asc + desc) + 2 * pad, k = Math.min(1, 1500 / w);
    c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(hh * k));
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(k, k); ctx.font = font; ctx.fillStyle = '#000'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, pad + left, pad + asc);
    return { rgba: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
  }
  async function registerImage(band, data, name, sampleId, choice) {
    const id = newId('img');
    let info;
    choice = choice || 'auto';
    imageWork++;
    try {
      info = await Engine.call({ type: 'image', id, rgba: data.rgba, w: data.w, h: data.h, opts: { mode: choice, threshold: null, smooth: band.smooth } },
        Engine.threaded() ? [data.rgba.buffer] : undefined);
    } finally { imageWork--; }
    // choice: was der Mensch gewählt hat ('auto' …), mode: welche Regel tatsächlich gilt
    images.set(id, { id, name, sample: sampleId || null, choice, mode: info.mode, threshold: null, auto: info.autoThreshold, used: info.threshold, mask: info.mask, w: info.w, h: info.h, coverage: info.coverage });
    band.images.push(id); band.selImage = id;
    return id;
  }
  const imageJobs = new Map();
  let imageUI = null;                                           // Anzeige zum gerade aufgeklappten Bild
  function refreshImage(id) {
    const band = state.bands.find(b => b.kind === 'image' && b.images.includes(id)), im = images.get(id);
    if (!band || !im) return;
    const job = imageJobs.get(id) || { running: false, again: false };
    imageJobs.set(id, job);
    if (job.running) { job.again = true; return; }
    job.running = true; imageWork++;
    (async () => {
      do {
        job.again = false;
        try {
          const info = await Engine.call({ type: 'image-opts', id, opts: { mode: im.choice, threshold: im.threshold, smooth: band.smooth } });
          if (info) { im.mask = info.mask; im.mode = info.mode; im.used = info.threshold; im.auto = info.autoThreshold; im.coverage = info.coverage; }
          if (imageUI && imageUI.id === id) imageUI.sync();
        } catch (e) { /* wird beim nächsten Durchlauf erneut versucht */ }
        paintThumbs(); requestBuild();
      } while (job.again);
      job.running = false; imageWork--;
    })();
  }
  function drawThumb(canvas, im, color) {
    const n = parseInt(color.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    const tmp = document.createElement('canvas'); tmp.width = im.w; tmp.height = im.h;
    const tctx = tmp.getContext('2d'), id = tctx.createImageData(im.w, im.h), d = id.data, m = im.mask;
    for (let i = 0, o = 0; i < m.length; i++, o += 4) if (m[i]) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; }
    tctx.putImageData(id, 0, 0);
    const ctx = canvas.getContext('2d'), S = canvas.width, k = Math.min((S - 10) / im.w, (S - 10) / im.h);
    ctx.clearRect(0, 0, S, S); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tmp, (S - im.w * k) / 2, (S - im.h * k) / 2, im.w * k, im.h * k);
  }
  function paintThumbs() {
    document.querySelectorAll('canvas[data-img]').forEach(c => {
      const im = images.get(c.dataset.img), band = state.bands.find(b => b.kind === 'image' && b.images.includes(c.dataset.img));
      if (im && band) drawThumb(c, im, band.color);
    });
  }

  /* --------------------------------------------------------- Rechenschleife */

  let view = null, building = false, pending = false, busyTimer = 0, lastFit = '';
  function snapshot() {
    return {
      H: state.H, profile: state.profile.map(p => ({ v: p.v, r: p.r })),
      wall: state.wall, floor: state.floor, depth: state.depth, raise: state.raise,
      cell: QUALITY[state.quality].cell, minArea: state.minArea, bodyColor: state.bodyColor,
      bands: state.bands.map(b => {
        const o = Object.assign({}, b, { off: !b.on, name: bandLabel(b) });
        if (b.kind === 'image') { o.imageIds = b.images.slice(); delete o.images; }
        return o;
      }),
    };
  }
  function requestBuild() { pending = true; if (!building) runBuild(); }
  async function runBuild() {
    building = true;
    while (pending) {
      pending = false;
      clearTimeout(busyTimer); busyTimer = setTimeout(() => { $('#busy').hidden = false; }, 260);
      try {
        const res = await Engine.call({ type: 'build', params: snapshot() });
        if (res) applyModel(res);
      } catch (e) {
        console.error(e);
        showStatus(_t('Die Geometrie konnte nicht berechnet werden: ') + e.message, true);
      }
      clearTimeout(busyTimer); $('#busy').hidden = true;
    }
    building = false;
  }
  function applyModel(res) {
    model = res;
    model.parts[0].color = state.bodyColor; model.parts[0].name = _t('Körper');
    if (view) {
      const key = res.stats.H.toFixed(1) + '/' + res.stats.dMax.toFixed(1);
      if (key !== lastFit) { lastFit = key; view.fit(res.stats.H, res.stats.dMax / 2); }
      view.setParts(res.parts);
    }
    renderTitleBlock(); renderNotes(); renderFiles();
  }
  function changed(what) {
    // what: 'shape' → Zeichnung neu, 'band' → Kopfzeilen neu
    if (what === 'shape') { prof = null; drawEditor(); syncShapeFields(); }
    if (what === 'band') { updateBandHeads(); drawEditor(); }
    requestBuild();
  }

  /* -------------------------------------------------------------- Bausteine */

  function digitsOf(step) { const s = String(step); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }
  /** Schieberegler mit Zahlenfeld. o: { min, max, step, unit, get, set } – min/max dürfen Funktionen sein. */
  function field(id, label, o) {
    const val = k => typeof o[k] === 'function' ? o[k]() : o[k], dg = digitsOf(o.step);
    const range = h('input', { type: 'range', id: id + '-r', step: o.step, 'aria-label': label, tabindex: '-1' });
    const num = h('input', { type: 'number', id, step: o.step, inputmode: 'decimal' });
    const show = v => (+v).toFixed(dg);
    function limits() { range.min = num.min = val('min'); range.max = num.max = val('max'); }
    range.addEventListener('input', () => { const v = +range.value; num.value = show(v); o.set(v); });
    num.addEventListener('change', () => {
      let v = parseFloat(String(num.value).replace(',', '.'));
      if (!isFinite(v)) v = o.get();
      v = clamp(v, val('min'), val('max'));
      range.value = v; num.value = show(v); o.set(v);
    });
    const el = h('div', { class: 'field' }, h('label', { for: id, text: label }), range, h('span', { class: 'num' }, num, h('span', { text: o.unit || '' })));
    el.update = () => { limits(); const v = clamp(o.get(), val('min'), val('max')); range.value = v; num.value = show(v); };
    el.update();
    return el;
  }
  function seg(id, label, options, get, set) {
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': label, id });
    for (const [value, text] of options) {
      wrap.append(h('button', { type: 'button', text, 'aria-pressed': String(get() === value), onclick: () => {
        set(value); wrap.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value)));
      } }));
    }
    return wrap;
  }
  function check(id, label, get, set) {
    const input = h('input', { type: 'checkbox', id });
    input.checked = !!get();
    input.addEventListener('change', () => set(input.checked));
    return h('label', { class: 'check', for: id }, input, h('span', { text: label }));
  }
  function group(title) {
    const g = h('div', { class: 'group' }, title ? h('h2', { text: title }) : null);
    for (let i = 1; i < arguments.length; i++) if (arguments[i]) g.append(arguments[i]);
    return g;
  }

  /* ------------------------------------------------------- Reiter „Form“ */

  let shapeFields = [];
  function currentProfile() { return prof || (prof = Core.makeProfile(state.profile, state.H, state.wall)); }
  function maxR() { return Math.max.apply(null, state.profile.map(p => p.r)); }
  function syncShapeFields() { shapeFields.forEach(f => f.update()); renderPoints(); }

  function renderForm() {
    const p = $('#p-form'); p.textContent = '';
    const presets = h('div', { class: 'chips', id: 'presets' }, PRESETS.map(pr => h('button', {
      class: 'chip', type: 'button', text: _t(pr.name), 'aria-pressed': String(state.preset === pr.id),
      onclick: () => { setPreset(pr); renderForm(); renderBands(); changed('shape'); },
    })));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'drawing'); svg.setAttribute('id', 'editor'); svg.setAttribute('viewBox', '0 0 360 300');
    svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', _t('Halbschnitt der Vase. Stützpunkte ziehen; mit den Pfeiltasten wird der gewählte Punkt verschoben.'));
    // ed-dyn wird bei jeder Änderung neu gezeichnet; in ed-keep parkt der gerade gezogene Griff, damit die Berührung nicht abreißt
    for (const gid of ['ed-dyn', 'ed-keep']) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('id', gid); svg.append(g); }
    bindEditor(svg);
    const fH = field('f-height', _t('Höhe'), { min: 30, max: 320, step: 1, unit: 'mm', get: () => state.H, set: v => { state.H = v; state.preset = null; markPreset(); changed('shape'); } });
    const fD = field('f-dia', _t('Durchmesser'), { min: 24, max: 280, step: 1, unit: 'mm', get: () => 2 * maxR(), set: v => {
      const k = v / (2 * maxR()); state.profile.forEach(q => { q.r = Math.max(6, q.r * k); }); state.preset = null; markPreset(); changed('shape');
    } });
    shapeFields = [fH, fD];
    const color = h('input', { type: 'color', id: 'f-bodycolor', value: state.bodyColor, 'aria-label': _t('Farbe des Körpers') });
    color.addEventListener('input', () => {
      state.bodyColor = color.value;
      if (model) { model.parts[0].color = color.value; if (view) view.recolor(); renderFiles(); }
      document.querySelectorAll('.thumb .pick').forEach(b => { b.style.background = color.value; });
      drawEditor();
    });
    p.append(
      group(_t('Grundform'), presets),
      group(_t('Halbschnitt'), svg,
        h('p', { class: 'help', text: _t('Punkte ziehen formt die Kontur. Doppelklick auf die Kontur setzt einen Punkt, Doppelklick auf einen Punkt löscht ihn.') }),
        fH, fD),
      group(_t('Stützpunkte'), h('div', { id: 'points' }),
        h('div', { class: 'chips' }, h('button', { class: 'chip', type: 'button', id: 'pt-add', html: ICON.plus, onclick: addPointInGap }, h('span', { text: _t('Punkt hinzufügen') })))),
      group(_t('Körper'), h('div', { class: 'rowline' }, color, h('label', { for: 'f-bodycolor', class: 'help', text: _t('Farbe in der Vorschau. Das Filament weist du im Slicer zu.') })))
    );
    drawEditor(); renderPoints();
  }
  function markPreset() { document.querySelectorAll('#presets .chip').forEach((c, i) => c.setAttribute('aria-pressed', String(PRESETS[i].id === state.preset))); }

  function renderPoints() {
    const box = $('#points'); if (!box) return;
    const order = state.profile.map((q, i) => i).sort((a, b) => state.profile[b].v - state.profile[a].v);
    const rows = order.map(i => {
      const q = state.profile[i], end = q.v === 0 || q.v === 1, last = state.profile.length <= 2;
      const zIn = h('input', { type: 'number', id: 'pt-z-' + i, step: '1', min: '0', max: String(state.H), 'aria-label': _t('Höhe des Stützpunkts'), value: (q.v * state.H).toFixed(0) });
      zIn.disabled = end;
      zIn.addEventListener('change', () => { const v = parseFloat(zIn.value); if (isFinite(v)) movePoint(i, clamp(v / state.H, 0, 1), null); else renderPoints(); });
      const dIn = h('input', { type: 'number', id: 'pt-d-' + i, step: '0.5', min: '12', max: '320', 'aria-label': _t('Durchmesser am Stützpunkt'), value: (2 * q.r).toFixed(1) });
      dIn.addEventListener('change', () => { const v = parseFloat(dIn.value); if (isFinite(v)) movePoint(i, null, v / 2); else renderPoints(); });
      const del = h('button', { class: 'x', type: 'button', title: _t('Punkt löschen'), 'aria-label': _t('Punkt löschen'), text: '×', onclick: () => removePoint(i) });
      del.disabled = end || last;
      const tr = h('tr', { class: i === state.selPoint ? 'sel' : null },
        h('td', { text: q.v === 1 ? _t('Rand') : q.v === 0 ? _t('Fuß') : '' }),
        h('td', null, h('span', { class: 'num' }, zIn, h('span', { text: 'mm' }))),
        h('td', null, h('span', { class: 'num' }, dIn, h('span', { text: 'mm' }))),
        h('td', null, del));
      tr.addEventListener('focusin', () => { if (state.selPoint !== i) { state.selPoint = i; drawEditor(); box.querySelectorAll('tr').forEach(r => r.classList.remove('sel')); tr.classList.add('sel'); } });
      return tr;
    });
    box.textContent = '';
    box.append(h('table', { class: 'pts' }, h('thead', null, h('tr', null, h('th'), h('th', { text: _t('Höhe') }), h('th', { text: _t('Ø außen') }), h('th'))), h('tbody', null, rows)));
  }
  function sortProfile() {
    const sel = state.profile[state.selPoint];
    state.profile.sort((a, b) => a.v - b.v);
    state.selPoint = sel ? state.profile.indexOf(sel) : -1;
  }
  function movePoint(i, v, r) {
    const q = state.profile[i]; if (!q) return;
    if (r != null) q.r = clamp(r, 6, 160);
    if (v != null && q.v !== 0 && q.v !== 1) {
      const taken = state.profile.filter(x => x !== q).map(x => x.v);
      v = clamp(v, 0.015, 0.985);
      while (taken.some(t => Math.abs(t - v) < 0.012)) v += 0.012;
      q.v = clamp(v, 0.015, 0.985);
    }
    state.preset = null; markPreset(); sortProfile(); changed('shape');
  }
  function removePoint(i) {
    const q = state.profile[i];
    if (!q || q.v === 0 || q.v === 1 || state.profile.length <= 2) return;
    state.profile.splice(i, 1); state.selPoint = -1; state.preset = null; markPreset(); changed('shape');
  }
  function addPoint(v) {
    v = clamp(v, 0.02, 0.98);
    if (state.profile.some(q => Math.abs(q.v - v) < 0.02)) return;
    const q = { v, r: currentProfile().R(v * state.H) };
    state.profile.push(q); state.profile.sort((a, b) => a.v - b.v);
    state.selPoint = state.profile.indexOf(q); state.preset = null; markPreset(); changed('shape');
  }

  function addPointInGap() {
    let best = 0, at = 0.5;
    for (let i = 0; i + 1 < state.profile.length; i++) { const g = state.profile[i + 1].v - state.profile[i].v; if (g > best) { best = g; at = (state.profile[i].v + state.profile[i + 1].v) / 2; } }
    if (best > 0.05) addPoint(at);
  }

  // --- Halbschnitt-Zeichnung
  const ED = { W: 360, Hh: 300, fit: null, drag: null };
  function editorFit() {
    if (ED.drag) return ED.drag.fit;
    const padL = 16, padR = 48, padT = 16, padB = 42, P = currentProfile();
    const s = Math.min((ED.W - padL - padR) / (2 * P.rmax), (ED.Hh - padT - padB) / state.H);
    return (ED.fit = { s, cx: padL + (ED.W - padL - padR) / 2, y0: padT + ((ED.Hh - padT - padB) - state.H * s) / 2 });
  }
  function drawEditor() {
    const svg = $('#editor'); if (!svg) return;
    const P = currentProfile(), H = state.H, F = editorFit(), s = F.s, cx = F.cx;
    const X = r => cx + r * s, Xl = r => cx - r * s, Y = z => F.y0 + (H - z) * s, n = 90, q = v => v.toFixed(1);
    const outer = [], inner = [], left = [], floor = clamp(state.floor, 0.4, H * 0.5);
    for (let k = 0; k <= n; k++) { const z = H * k / n, r = P.R(z); outer.push(q(X(r)) + ' ' + q(Y(z))); left.push(q(Xl(r)) + ' ' + q(Y(z))); }
    for (let k = n; k >= 0; k--) { const z = floor + (H - floor) * k / n; inner.push(q(X(P.Rin(z))) + ' ' + q(Y(z))); }
    let o = '<defs><pattern id="hatch" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="d-hatch" x1="0" y1="0" x2="0" y2="4.6"/></pattern>'
      + `<clipPath id="clipL"><path d="M${q(cx)} ${q(Y(0))}L${left.join('L')}L${q(cx)} ${q(Y(H))}Z"/></clipPath></defs>`;
    // linke Hälfte: Ansicht mit Bändern
    o += `<path d="M${q(cx)} ${q(Y(0))}L${left.join('L')}L${q(cx)} ${q(Y(H))}Z" fill="${state.bodyColor}" stroke="none"/>`;
    o += '<g clip-path="url(#clipL)">';
    for (const b of state.bands) {
      if (!b.on) continue;
      const hh = Core.bandWindowHeight(b), c = clamp(b.pos * H, hh / 2, H - hh / 2);
      const y1 = Y(c + hh / 2), y2 = Y(c - hh / 2), x1 = Xl(P.rmax) - 2;
      o += `<rect x="${q(x1)}" y="${q(y1)}" width="${q(P.rmax * s + 2)}" height="${q(hh * s)}" fill="${b.color}" opacity="${b === selectedBand() ? 0.62 : 0.34}"/>`;
      o += `<path d="M${q(x1)} ${q(y1)}H${q(cx)}M${q(x1)} ${q(y2)}H${q(cx)}" stroke="${b.color}" stroke-width="1" fill="none"/>`;
    }
    o += '</g>';
    o += `<path class="d-ink" d="M${q(cx)} ${q(Y(0))}L${left.join('L')}L${q(cx)} ${q(Y(H))}"/>`;
    // rechte Hälfte: Schnitt mit Schraffur
    const sect = `M${q(cx)} ${q(Y(0))}L${outer.join('L')}L${inner.join('L')}L${q(cx)} ${q(Y(floor))}Z`;
    o += `<path d="${sect}" fill="url(#hatch)" stroke="none"/>`;
    // Einlagen im Schnitt
    const depth = clamp(state.depth, 0.2, state.wall - 0.4);
    for (const b of state.bands) {
      if (!b.on) continue;
      const hh = Core.bandWindowHeight(b), c = clamp(b.pos * H, hh / 2, H - hh / 2), a = [], bck = [];
      for (let k = 0; k <= 12; k++) { const z = c - hh / 2 + hh * k / 12, r = P.R(z); a.push(q(X(r + state.raise)) + ' ' + q(Y(z))); bck.push(q(X(r - depth)) + ' ' + q(Y(z))); }
      o += `<path d="M${a.join('L')}L${bck.reverse().join('L')}Z" fill="${b.color}" stroke="none"/>`;
    }
    o += `<path class="d-ink" d="${sect}"/>`;
    // zu steile Abschnitte hervorheben
    let run = [];
    const flush = () => { if (run.length > 1) o += `<path class="d-warn" d="M${run.join('L')}"/>`; run = []; };
    for (let k = 0; k <= n; k++) { const z = H * k / n; if (Math.atan(Math.abs(P.dR(z))) * 180 / Math.PI > 55) run.push(q(X(P.R(z))) + ' ' + q(Y(z))); else flush(); }
    flush();
    // Mittellinie
    o += `<path class="d-axis" d="M${q(cx)} ${q(Y(H) - 9)}V${q(Y(0) + 9)}"/>`;
    // Bemaßung: Höhe rechts, größter Durchmesser unten
    const xd = X(P.rmax) + 22, yT = Y(H), yB = Y(0);
    o += `<path class="d-thin" d="M${q(X(P.R(H)) + 3)} ${q(yT)}H${q(xd + 5)}M${q(X(P.R(0)) + 3)} ${q(yB)}H${q(xd + 5)}M${q(xd)} ${q(yT)}V${q(yB)}"/>`;
    o += `<path class="d-arrow" d="M${q(xd)} ${q(yT)}l-2.3 8h4.6ZM${q(xd)} ${q(yB)}l-2.3 -8h4.6Z"/>`;
    o += `<text x="${q(xd - 4)}" y="${q((yT + yB) / 2)}" text-anchor="middle" transform="rotate(-90 ${q(xd - 4)} ${q((yT + yB) / 2)})">${f0(H)}</text>`;
    const yd = yB + 22, zm = P.zAtMax, xl = Xl(P.rmax), xr = X(P.rmax);
    o += `<path class="d-thin" d="M${q(xl)} ${q(Y(zm) + 3)}V${q(yd + 5)}M${q(xr)} ${q(Y(zm) + 3)}V${q(yd + 5)}M${q(xl)} ${q(yd)}H${q(xr)}"/>`;
    o += `<path class="d-arrow" d="M${q(xl)} ${q(yd)}l8 -2.3v4.6ZM${q(xr)} ${q(yd)}l-8 -2.3v4.6Z"/>`;
    o += `<text x="${q(cx)} " y="${q(yd - 4)}" text-anchor="middle">⌀${f0(2 * P.rmax)}</text>`;
    // Stützpunkte
    state.profile.forEach((pt, i) => {
      const x = X(pt.r), y = Y(pt.v * H);
      o += `<circle class="d-handle${i === state.selPoint ? ' sel' : ''}" cx="${q(x)}" cy="${q(y)}" r="5"/><circle class="d-hit" data-pt="${i}" cx="${q(x)}" cy="${q(y)}" r="15"/>`;
    });
    svg.querySelector('#ed-dyn').innerHTML = o;
  }
  function bindEditor(svg) {
    const toView = e => { const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
    const fromView = (p, F) => ({ r: (p.x - F.cx) / F.s, v: (F.y0 + state.H * F.s - p.y) / (state.H * F.s) });
    // Die Zeichnung wird bei jedem Druck neu aufgebaut; dadurch entfallen click/dblclick des Browsers.
    // Getroffen wird deshalb nach Ort, und der Doppelklick (Doppeltipp) wird selbst erkannt.
    const hitPoint = p => {
      const F = editorFit(); let best = -1, bd = 15;
      state.profile.forEach((pt, i) => { const d = Math.hypot(p.x - (F.cx + pt.r * F.s), p.y - (F.y0 + (state.H - pt.v * state.H) * F.s)); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    let lastTap = { t: 0, x: 0, y: 0, onPoint: false };
    svg.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const p = toView(e), i = hitPoint(p), now = performance.now();
      const dbl = now - lastTap.t < 420 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 10 && lastTap.onPoint === (i >= 0);
      lastTap = { t: dbl ? 0 : now, x: p.x, y: p.y, onPoint: i >= 0 };
      if (dbl) {
        e.preventDefault(); ED.drag = null; svg.querySelector('#ed-keep').textContent = '';
        if (i >= 0) removePoint(i);
        else { const g = fromView(p, editorFit()); if (g.v > 0.02 && g.v < 0.98 && g.r > 0) addPoint(g.v); }
        return;
      }
      if (i < 0) { if (state.selPoint !== -1) { state.selPoint = -1; drawEditor(); renderPoints(); } return; }
      e.preventDefault(); svg.setPointerCapture(e.pointerId); svg.focus({ preventScroll: true });
      const keep = svg.querySelector('#ed-keep');
      if (e.target && e.target.classList && e.target.classList.contains('d-hit')) keep.append(e.target);
      state.selPoint = i; ED.drag = { id: e.pointerId, pt: state.profile[i], fit: Object.assign({}, editorFit()), moved: false };
      drawEditor();
    });
    svg.addEventListener('pointermove', e => {
      const d = ED.drag; if (!d || d.id !== e.pointerId) return;
      const g = fromView(toView(e), d.fit), pt = d.pt, i = state.profile.indexOf(pt);
      pt.r = clamp(Math.round(g.r * 4) / 4, 6, 160);
      if (pt.v !== 0 && pt.v !== 1) {
        const lo = state.profile[i - 1].v + 0.02, hi = state.profile[i + 1].v - 0.02;
        if (hi > lo) pt.v = clamp(g.v, lo, hi);
      }
      d.moved = true; state.preset = null; prof = null; drawEditor(); requestBuild();
    });
    const end = e => {
      const d = ED.drag; if (!d || d.id !== e.pointerId) return;
      ED.drag = null; svg.querySelector('#ed-keep').textContent = '';
      markPreset(); drawEditor(); syncShapeFields();
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', e => {
      const i = state.selPoint, pt = state.profile[i]; if (!pt) return;
      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') movePoint(i, null, pt.r - 0.5 * step);
      else if (e.key === 'ArrowRight') movePoint(i, null, pt.r + 0.5 * step);
      else if (e.key === 'ArrowUp') movePoint(i, pt.v + step / state.H, null);
      else if (e.key === 'ArrowDown') movePoint(i, pt.v - step / state.H, null);
      else if (e.key === 'Delete' || e.key === 'Backspace') removePoint(i);
      else return;
      e.preventDefault();
    });
  }

  /* ----------------------------------------------------- Reiter „Bänder“ */

  function selectedBand() { return state.bands.find(b => b.id === state.selBand) || null; }
  function updateBandHeads() {
    for (const b of state.bands) {
      const el = document.getElementById('bh-' + b.id);
      if (el) { el.querySelector('b').textContent = bandLabel(b); el.querySelector('span').textContent = bandSummary(b); }
      const box = document.getElementById(b.id + '-ovl');
      if (box && box.sync) box.sync();
    }
  }
  function topLayer() { return state.bands.reduce((m, b) => Math.max(m, b.layer || 0), 0); }
  /** Bänder, deren Fenster sich mit dem von b überschneidet (wie im Rechenkern bestimmt). */
  function overlapsOf(b) {
    const H = state.H, sb = b.on && Core.bandSpan(b, H);
    if (!sb || sb.tooSmall) return [];
    return state.bands.filter(o => {
      if (o === b || !o.on) return false;
      const so = Core.bandSpan(o, H);
      return so && !so.tooSmall && so.lo < sb.hi - 0.05 && so.hi > sb.lo + 0.05;
    });
  }
  // Hinweis und Ebene, sobald sich das Band mit anderen überschneidet
  function layerBox(b) {
    const txt = h('p', { class: 'help' });
    const fld = field(b.id + '-layer', _t('Ebene'), { min: 1, max: () => Math.max(9, state.bands.length), step: 1, unit: '', get: () => b.layer || 1, set: v => { b.layer = v; changed('band'); } });
    const box = h('div', { class: 'sub', id: b.id + '-ovl' }, txt, fld);
    box.sync = () => {
      const others = overlapsOf(b), key = c => String(c || '').toLowerCase();
      box.hidden = !others.length;
      if (!others.length) return;
      const same = others.filter(o => key(o.color) === key(b.color)), diff = others.filter(o => key(o.color) !== key(b.color));
      const list = a => a.map(bandLabel).join(', ');
      const t = [];
      if (same.length) t.push(_t('Überschneidet sich mit {0}: gleiche Farbe, die Flächen verschmelzen zu einem Teil.', list(same)));
      if (diff.length) t.push(_t('Überschneidet sich mit {0}: wo sich verschiedene Farben decken, liegt die höhere Ebene oben.', diff.map(o => _t('{0} (Ebene {1})', bandLabel(o), o.layer || 1)).join(', ')));
      txt.textContent = t.join(' ');
      fld.hidden = !diff.length;
      fld.update();
    };
    box.sync();
    return box;
  }
  function freeSpot(height) {
    // Mitte der größten Lücke zwischen den vorhandenen Bändern
    const H = state.H, spans = state.bands.filter(b => b.on).map(b => { const hh = Core.bandWindowHeight(b); return [b.pos * H - hh / 2 - 1.5, b.pos * H + hh / 2 + 1.5]; }).sort((a, b) => a[0] - b[0]);
    let best = [0, 0], prev = 2;
    for (const sp of spans.concat([[H - 2, H]])) { if (sp[0] - prev > best[1] - best[0]) best = [prev, sp[0]]; prev = Math.max(prev, sp[1]); }
    return { pos: clamp((best[0] + best[1]) / 2 / H, 0.03, 0.97), room: best[1] - best[0] };
  }
  function addBand(kind) {
    const b = bandDefaults(kind), need = Core.bandWindowHeight(b), spot = freeSpot(need);
    b.pos = spot.pos; b.layer = topLayer() + 1;           // neue Bänder liegen bei Überschneidung oben
    if (b.height && spot.room > 4 && b.height > spot.room - 2) b.height = Math.max(kind === 'ring' ? 0.8 : 4, Math.floor(spot.room - 2));
    state.bands.push(b); state.selBand = b.id; state.bandsTouched = true;
    renderBands(); changed('band');
    return b;
  }
  function removeBand(b) {
    if (b.kind === 'image') b.images.forEach(id => { images.delete(id); Engine.call({ type: 'drop', id }).catch(() => {}); });
    state.bands.splice(state.bands.indexOf(b), 1); state.bandsTouched = true;
    if (state.selBand === b.id) state.selBand = state.bands.length ? state.bands[0].id : null;
    renderBands(); changed('band');
  }
  async function addFiles(band, files) {
    let bad = 0;
    // Das erste eigene Bild ersetzt die Beispiele; weitere Bilder wechseln sich dann reihum ab
    const samples = band.images.filter(id => (images.get(id) || {}).sample);
    const replace = samples.length > 0 && samples.length === band.images.length;
    for (const file of files) {
      try { await registerImage(band, await decodeFile(file), (file.name || _t('Bild')).replace(/\.[^.]+$/, '').slice(0, 40), null); }
      catch (e) { bad++; }
    }
    if (replace && band.images.length > samples.length) {
      for (const id of samples) { band.images.splice(band.images.indexOf(id), 1); images.delete(id); Engine.call({ type: 'drop', id }).catch(() => {}); }
      if (!band.images.includes(band.selImage)) band.selImage = band.images[band.images.length - 1];
    }
    if (bad) showStatus(bad === 1 ? _t('Ein Bild konnte der Browser nicht lesen. PNG, JPG, WebP und SVG funktionieren.') : _t('{0} Bilder konnte der Browser nicht lesen. PNG, JPG, WebP und SVG funktionieren.', bad), true);
    renderBands(); changed('band');
  }
  async function addSample(band, sampleId) {
    try {
      const d = sampleImage(sampleId);
      await registerImage(band, d, d.name, sampleId, 'dark');
      if (d.tile && band.images.length === 1) { band.fit = 'fill'; band.reps = 12; band.height = Math.min(band.height, 26); }
    } catch (e) { showStatus(_t('Das Beispiel konnte nicht geladen werden.'), true); }
    renderBands(); changed('band');
  }
  async function addText(band, text, fontKey) {
    text = text.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!text) return;
    try { await registerImage(band, await textImage(text, fontKey), text, null, 'dark'); }
    catch (e) { showStatus(_t('Der Schriftzug konnte nicht gezeichnet werden.'), true); }
    renderBands(); changed('band');
  }
  function removeImage(band, id) {
    band.images.splice(band.images.indexOf(id), 1); images.delete(id);
    Engine.call({ type: 'drop', id }).catch(() => {});
    if (band.selImage === id) band.selImage = band.images[0] || null;
    renderBands(); changed('band');
  }

  function renderBands() {
    const p = $('#p-bands'); p.textContent = '';
    const list = h('div', { class: 'group' });
    const order = state.bands.slice().sort((a, b) => b.pos - a.pos);
    for (const b of order) {
      const open = b.id === state.selBand;
      const color = h('input', { type: 'color', id: 'bc-' + b.id, value: b.color, 'aria-label': _t('Farbe für {0}', bandLabel(b)) });
      color.addEventListener('input', () => { b.color = color.value; paintThumbs(); changed('band'); });
      const head = h('div', { class: 'band-head' }, color,
        h('button', { class: 'band-title', type: 'button', id: 'bh-' + b.id, 'aria-expanded': String(open), onclick: () => { state.selBand = open ? null : b.id; renderBands(); drawEditor(); } },
          h('b', { text: bandLabel(b) }), h('span', { text: bandSummary(b) })),
        check('bon-' + b.id, _t('an'), () => b.on, v => { b.on = v; card.classList.toggle('off', !v); changed('band'); }),
        h('button', { class: 'icon', type: 'button', title: _t('Band entfernen'), 'aria-label': _t('{0} entfernen', bandLabel(b)), html: ICON.trash, onclick: () => removeBand(b) }));
      const card = h('div', { class: 'band' + (open ? ' sel' : '') + (b.on ? '' : ' off') }, head);
      if (open) card.append(bandBody(b));
      list.append(card);
    }
    if (!state.bands.length) list.append(h('p', { class: 'help', text: _t('Noch kein Band. Füge unten ein Motiv oder ein Muster hinzu.') }));
    const add = h('div', { class: 'chips' }, Object.keys(KIND).map(k => h('button', { class: 'chip', type: 'button', html: ICON.plus, onclick: () => addBand(k) }, h('span', { text: k === 'image' ? _t('Bild') : _t(KIND[k]) }))));
    p.append(list, group(_t('Band hinzufügen'), add,
      h('p', { class: 'help', text: _t('Jedes Band läuft einmal um die Vase. Bänder gleicher Farbe landen in derselben STL-Datei, jede weitere Farbe bekommt eine eigene. Bänder dürfen sich überschneiden: So lassen sich Ringe, Punkte und Motive verbinden. Bilder lassen sich auch auf die Seite ziehen oder einfügen.') })));
    paintThumbs();
  }

  function bandBody(b) {
    const body = h('div', { class: 'band-body' }), id = k => b.id + '-' + k;
    const LAYOUT = ['height', 'reps', 'rows', 'dotW', 'dotH', 'gap'];        // wer das anfasst, legt die Bandverteilung selbst fest
    const F = (key, label, o) => field(id(key), label, Object.assign({ get: () => b[key], set: v => { b[key] = v; if (LAYOUT.includes(key)) state.bandsTouched = true; changed('band'); } }, o));
    const posField = field(id('pos'), _t('Mitte auf Höhe'), { min: 1, max: () => state.H - 1, step: 0.5, unit: 'mm', get: () => b.pos * state.H, set: v => { b.pos = v / state.H; state.bandsTouched = true; changed('band'); } });
    const rotField = F('rot', _t('Verdrehen'), { min: 0, max: 360, step: 1, unit: '°' });
    if (b.kind === 'image') {
      // Bilder
      const thumbs = h('div', { class: 'thumbs' });
      for (const imId of b.images) {
        const im = images.get(imId); if (!im) continue;
        const cv = h('canvas', { width: '132', height: '132', 'data-img': imId });
        thumbs.append(h('div', { class: 'thumb' + (imId === b.selImage ? ' sel' : '') },
          h('button', { class: 'pick', type: 'button', style: 'background:' + state.bodyColor, 'aria-label': _t('Bild {0} wählen', imgName(im)), 'aria-pressed': String(imId === b.selImage), onclick: () => { b.selImage = imId; renderBands(); } }, cv),
          h('span', { class: 'cap', text: imgName(im) }),
          im.sample ? h('span', { class: 'tagx', text: _t('Beispiel') }) : null,
          h('button', { class: 'rm', type: 'button', title: _t('Bild entfernen'), 'aria-label': _t('Bild {0} entfernen', imgName(im)), text: '×', onclick: () => removeImage(b, imId) })));
      }
      const fileIn = h('input', { type: 'file', id: id('file'), accept: 'image/*', multiple: true, title: _t('Bild hochladen'), 'aria-label': _t('Bild hochladen') });
      // Öffnet der Browser nach dem Antippen keine Dateiauswahl (die Seite bleibt im Vordergrund, es kommt weder
      // eine Auswahl noch ein Abbruch), erscheint ein Hinweis mit dem Ausweg.
      const noPicker = h('p', { class: 'help warnline', id: id('nopicker'), hidden: true, text: /Android.*Firefox/.test(navigator.userAgent)
        ? _t('Keine Dateiauswahl erschienen? Dann blockiert Firefox sie. Das passiert, wenn für Firefox die Berechtigungen Kamera, Mikrofon oder „Musik und Audio“ abgelehnt wurden. Erlaube sie in den Android-Einstellungen unter Apps → Firefox → Berechtigungen, oder kopiere das Bild und füge es in das Feld darunter ein.')
        : _t('Keine Dateiauswahl erschienen? Dann blockiert der Browser sie. Kopiere das Bild und füge es in das Feld darunter ein, oder öffne die Seite in einem anderen Browser.') });
      let pickTimer = 0, pickSeen = true;
      const seen = () => { pickSeen = true; clearTimeout(pickTimer); };
      const takeFiles = () => { seen(); noPicker.hidden = true; const fs = [...fileIn.files]; fileIn.value = ''; if (fs.length) addFiles(b, fs); };
      fileIn.addEventListener('change', takeFiles); fileIn.addEventListener('input', takeFiles);
      fileIn.addEventListener('cancel', () => { seen(); noPicker.hidden = true; });
      fileIn.addEventListener('click', () => {
        pickSeen = false; clearTimeout(pickTimer);
        window.addEventListener('blur', seen, { once: true }); document.addEventListener('visibilitychange', seen, { once: true });
        pickTimer = setTimeout(() => { if (!pickSeen && document.visibilityState === 'visible' && document.body.contains(noPicker)) noPicker.hidden = false; }, 2500);
      });
      thumbs.append(h('div', { class: 'drop' }, h('span', { html: ICON.up }), h('span', { text: _t('Bild hochladen') }), fileIn));
      // Zweiter Weg ohne Dateidialog: Bild aus der Zwischenablage (Strg+V oder lange drücken → Einfügen)
      const paste = h('div', { class: 'pastebox', id: id('paste'), contenteditable: 'true', role: 'textbox', spellcheck: 'false',
        'aria-label': _t('Bild aus der Zwischenablage einfügen'), 'data-ph': window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? _t('Oder Bild kopieren, hier lange drücken und einfügen') : _t('Oder Bild kopieren und hier einfügen (Strg+V)') });
      paste.addEventListener('paste', e => {
        e.preventDefault(); e.stopPropagation();
        const cd = e.clipboardData, fs = cd ? [...cd.files].filter(f => /^image\//.test(f.type)) : [];
        if (!fs.length && cd) for (const it of cd.items || []) { if (it.kind === 'file' && /^image\//.test(it.type)) { const f = it.getAsFile(); if (f) fs.push(f); } }
        if (fs.length) addFiles(b, fs);
        else showStatus(_t('In der Zwischenablage liegt kein Bild. Im Bildprogramm oder Browser „Bild kopieren“ wählen und noch einmal einfügen.'), true);
      });
      paste.addEventListener('input', () => {
        // manche Tastaturen fügen das Bild als <img> ein statt ein Ereignis mit Datei zu schicken
        const img = paste.querySelector('img'), src = img && img.src;
        paste.textContent = '';
        if (src && /^(data|blob):/.test(src)) fetch(src).then(r => r.blob()).then(bl => addFiles(b, [new File([bl], _t('Eingefügt'), { type: bl.type || 'image/png' })])).catch(() => {});
      });
      paste.addEventListener('drop', () => setTimeout(() => { paste.textContent = ''; }, 0));
      body.append(h('div', { class: 'lbl', text: b.images.length > 1 ? _t('Bilder wechseln sich reihum ab') : _t('Bild') }), thumbs, noPicker, paste);
      body.append(h('div', { class: 'chips' }, h('span', { class: 'lbl', text: _t('Beispiele') }), Motifs.LIST.map(m => h('button', { class: 'chip', type: 'button', text: _t(m.name), onclick: () => addSample(b, m.id) }))));
      const txt = h('input', { type: 'text', id: id('text'), maxlength: '60', placeholder: _t('Schriftzug als Motiv'), 'aria-label': _t('Schriftzug als Motiv') });
      const fontSel = h('select', { id: id('font'), 'aria-label': _t('Schriftart') }, Object.keys(FONTS).map(k => { const o = h('option', { value: k, text: _t(FONTS[k].label) }); o.selected = k === b.font; return o; }));
      fontSel.addEventListener('change', () => { b.font = fontSel.value; });
      const addTxt = () => { const v = txt.value; txt.value = ''; b.font = fontSel.value; addText(b, v, fontSel.value); };
      txt.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addTxt(); } });
      body.append(h('div', { class: 'textrow' }, txt, fontSel, h('button', { class: 'chip', type: 'button', html: ICON.plus, onclick: addTxt }, h('span', { text: _t('Text') }))));
      const im = images.get(b.selImage);
      if (im) {
        const RULE = { alpha: _t('Alles, was im Bild nicht durchsichtig ist, wird Motiv.'), bg: _t('Motiv wird alles, was sich vom Hintergrund abhebt. Der Hintergrund wird am Bildrand abgelesen.'), dark: _t('Dunkle Flächen werden Motiv.'), light: _t('Helle Flächen werden Motiv.') };
        const ruleText = () => (im.choice === 'auto' ? _t('Erkannt: ') : '') + RULE[im.mode] + (im.mode === 'alpha' ? '' : _t(' Die Schwelle verschiebt die Grenze.'));
        const rule = h('p', { class: 'help', id: id('rule'), text: ruleText() });
        const thr = field(id('thr'), _t('Schwelle'), { min: 2, max: 98, step: 1, unit: '%', get: () => 100 * (im.threshold == null ? im.used : im.threshold), set: v => { im.threshold = v / 100; refreshImage(im.id); } });
        const sub = h('div', { class: 'sub' },
          h('div', { class: 'rowline' }, h('span', { class: 'lbl', text: _t('Motiv ist') }),
            seg(id('mode'), _t('Woran das Motiv erkannt wird'), [['auto', _t('Auto')], ['dark', _t('dunkel')], ['light', _t('hell')], ['alpha', _t('deckend')]], () => im.choice, v => { im.choice = v; im.threshold = null; refreshImage(im.id); })),
          thr, rule);
        imageUI = { id: im.id, sync() { rule.textContent = ruleText(); if (im.threshold == null) thr.update(); } };
        body.append(sub);
      } else {
        body.append(h('p', { class: 'help', text: _t('Lade ein Bild hoch oder nimm ein Beispiel. Dunkle Flächen werden zum Motiv; bei durchsichtigem Hintergrund zählt alles Deckende.') }));
      }
      body.append(
        F('reps', _t('Wiederholungen'), { min: 1, max: 24, step: 1, unit: '×' }),
        F('height', _t('Bandhöhe'), { min: 5, max: () => Math.max(6, state.H - 4), step: 0.5, unit: 'mm' }),
        posField,
        h('div', { class: 'rowline' }, h('span', { class: 'lbl', text: _t('Einpassung') }),
          seg(id('fit'), _t('Einpassung'), [['contain', _t('Proportional')], ['fill', _t('Füllen (nahtlos)')]], () => b.fit, v => { b.fit = v; renderBands(); changed('band'); })),
        ...(b.fit === 'contain' ? [F('size', _t('Größe'), { min: 20, max: 200, step: 1, unit: '%' })] : []),
        rotField,
        F('grow', _t('Kontur verstärken'), { min: -0.6, max: 1.2, step: 0.05, unit: 'mm' }),
        field(id('smooth'), _t('Glätten'), { min: 0, max: 8, step: 0.5, unit: '', get: () => b.smooth, set: v => { b.smooth = v; b.images.forEach(refreshImage); } }),
        check(id('mirror'), _t('Jedes zweite Motiv spiegeln'), () => b.mirrorAlt, v => { b.mirrorAlt = v; changed('band'); }),
        check(id('invert'), _t('Negativ: Band füllen, Motiv aussparen'), () => b.invert, v => { b.invert = v; changed('band'); }));
    } else if (b.kind === 'dots') {
      body.append(
        F('reps', _t('Punkte je Reihe'), { min: 3, max: 96, step: 1, unit: '×' }),
        F('rows', _t('Reihen'), { min: 1, max: 5, step: 1, unit: '' }),
        F('dotW', _t('Breite'), { min: 1, max: 30, step: 0.1, unit: 'mm' }),
        F('dotH', _t('Höhe'), { min: 1, max: 30, step: 0.1, unit: 'mm' }),
        F('gap', _t('Reihenabstand'), { min: 0.8, max: 20, step: 0.1, unit: 'mm' }),
        posField, rotField,
        check(id('stagger'), _t('Reihen versetzen'), () => b.stagger, v => { b.stagger = v; changed('band'); }));
    } else if (b.kind === 'ring') {
      body.append(F('height', _t('Breite'), { min: 0.6, max: 30, step: 0.1, unit: 'mm' }), posField);
    } else {
      body.append(
        ...(b.kind === 'meander' ? [] : [F('reps', _t('Wiederholungen'), { min: 2, max: 72, step: 1, unit: '×' })]),
        F('height', _t('Bandhöhe'), { min: 3, max: 80, step: 0.5, unit: 'mm' }),
        F('line', _t('Linienstärke'), { min: 0.6, max: 8, step: 0.1, unit: 'mm' }),
        posField, rotField);
      if (b.kind === 'meander') body.append(h('p', { class: 'help', text: _t('Die Anzahl der Mäander ergibt sich aus der Bandhöhe, damit die Felder quadratisch bleiben.') }));
    }
    body.append(layerBox(b));
    return body;
  }

  /* ------------------------------------------------------ Reiter „Druck“ */

  function renderPrint() {
    const p = $('#p-print'); p.textContent = '';
    const depthField = field('f-depth', _t('Einlegetiefe'), { min: 0.4, max: () => Math.max(0.4, +(state.wall - 0.4).toFixed(1)), step: 0.1, unit: 'mm', get: () => Math.min(state.depth, state.wall - 0.4), set: v => { state.depth = v; changed('shape'); } });
    const quality = h('select', { id: 'f-quality', 'aria-label': _t('Auflösung') }, Object.keys(QUALITY).map(k => { const o = h('option', { value: k, text: _t(QUALITY[k].label) }); o.selected = k === state.quality; return o; }));
    quality.addEventListener('change', () => { state.quality = quality.value; requestBuild(); });
    const mat = h('select', { id: 'f-material', 'aria-label': _t('Material') }, Object.keys(MATERIALS).map(k => { const o = h('option', { value: k, text: `${k} · ${f2(MATERIALS[k])} g/cm³` }); o.selected = k === state.material; return o; }));
    mat.addEventListener('change', () => { state.material = mat.value; renderTitleBlock(); });
    p.append(
      group(_t('Wand'),
        field('f-wall', _t('Wandstärke'), { min: 1.2, max: 8, step: 0.1, unit: 'mm', get: () => state.wall, set: v => { state.wall = v; if (state.depth > v - 0.4) state.depth = +(v - 0.4).toFixed(1); depthField.update(); changed('shape'); } }),
        field('f-floor', _t('Bodenstärke'), { min: 0.6, max: 10, step: 0.1, unit: 'mm', get: () => state.floor, set: v => { state.floor = v; changed('shape'); } }),
        h('p', { class: 'help', text: _t('Die Wand ist überall mindestens so dick, senkrecht zur Oberfläche gemessen. An schrägen Stellen fällt sie waagrecht entsprechend breiter aus.') })),
      group(_t('Motiv'),
        depthField,
        field('f-raise', _t('Überstand'), { min: 0, max: 2, step: 0.1, unit: 'mm', get: () => state.raise, set: v => { state.raise = v; changed('shape'); } }),
        field('f-minarea', _t('Kleinteile entfernen'), { min: 0, max: 6, step: 0.1, unit: 'mm²', get: () => state.minArea, set: v => { state.minArea = v; requestBuild(); } }),
        h('p', { class: 'help', html: _t('<b>Bündig eingelegt</b> (Überstand 0) entspricht dem Mehrfarbdruck. 0,8 mm Tiefe sind zwei Wandlinien einer 0,4-mm-Düse und decken auch dunkel auf hell. <b>Mit Überstand</b> steht das Motiv als Relief vor – für den einfarbigen Druck beiden Teilen dasselbe Filament geben.') })),
      group(_t('Netz'),
        h('div', { class: 'rowline' }, h('label', { class: 'lbl', for: 'f-quality', text: _t('Auflösung') }), quality),
        h('p', { class: 'help', text: _t('Die Zahl ist die kleinste Kantenlänge am Motiv. „Normal“ passt zur 0,4-mm-Düse.') })),
      group(_t('Material'),
        h('div', { class: 'rowline' }, h('label', { class: 'lbl', for: 'f-material', text: _t('Dichte für die Masse') }), mat)));
  }

  /* ----------------------------------------------------- Reiter „Export“ */

  // Speichern: in der Claude-Ansicht über deren Schnittstelle (nur ZIP), als eigenständige Seite direkt
  const hasClaude = !!(window.claude && typeof window.claude.use === 'function');
  const framed = (function () { try { return window.top !== window.self; } catch (e) { return true; } })();
  let downloads = null, downloadsAsked = false;
  async function getDownloads() {
    if (hasClaude && !downloadsAsked) { try { downloads = await window.claude.use('downloads'); } catch (e) { downloads = null; } downloadsAsked = true; }
    return downloads;
  }
  function slug(s) { return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function fileList() {
    if (!model) return [];
    return model.parts.map((p, i) => ({ part: p, name: `vase-${i + 1}-${slug(p.name) || _t('teil')}.stl`, tris: p.indices.length / 3, bytes: 84 + 50 * p.indices.length / 3 }));
  }
  function renderExport() {
    const p = $('#p-export'); p.textContent = '';
    const btn = h('button', { class: 'btn primary', id: 'dl-zip', type: 'button', html: ICON.down, onclick: exportZip }, h('span', { text: _t('Alle STL-Dateien als ZIP') }));
    p.append(
      group(_t('Dateien'), h('ul', { class: 'files', id: 'files' }), h('p', { class: 'sum', id: 'files-sum' }), h('div', { class: 'rowline' }, btn), h('p', { class: 'status', id: 'status', role: 'status' })),
      group(_t('Im Slicer'),
        h('ol', { class: 'steps' },
          h('li', { text: _t('ZIP entpacken und alle STL-Dateien gemeinsam in den Slicer ziehen.') }),
          h('li', { text: _t('Die Rückfrage, ob die Dateien als ein Objekt mit mehreren Teilen geladen werden sollen, mit Ja beantworten. So bleiben die Teile exakt ineinander.') }),
          h('li', { text: _t('In der Objektliste jedem Teil sein Filament zuweisen.') })),
        h('p', { class: 'help', text: _t('So funktioniert es in Bambu Studio, OrcaSlicer und PrusaSlicer. Maße in Millimetern, die Vase steht auf z = 0. Die Dateien sind geschlossene Volumenkörper; Füllung und Wandlinien bestimmt der Slicer.') })));
    // Verweise der selbst gehosteten Fassung (Quelltext, Spenden, Impressum); in der Claude-Ansicht leer
    const L = window.VASE_LINKS || {}, items = [];
    for (const [key, label] of [['spenden', _t('Spenden')], ['quelltext', _t('Quelltext auf GitHub')], ['beispiele', _t('Beispiele')], ['impressum', _t('Impressum')]]) {
      const url = typeof L[key] === 'string' ? L[key].trim() : '';
      if (/^(https?:\/\/|mailto:|\.{0,2}\/)/i.test(url)) items.push(h('a', { class: 'chip', href: url, target: '_blank', rel: 'noopener', text: label }));
    }
    if (items.length) p.append(group(_t('Über das Projekt'),
      h('p', { class: 'help', text: _t('Der Generator ist kostenlos und rechnet vollständig in deinem Browser. Wenn er dir Arbeit abnimmt, freue ich mich über eine kleine Spende.') }),
      h('div', { class: 'chips', id: 'links' }, ...items)));
    renderFiles();
  }
  function renderFiles() {
    const ul = $('#files'); if (!ul) return;
    ul.textContent = '';
    for (const f of fileList()) {
      const li = h('li', null, h('span', { class: 'dot', style: 'background:' + f.part.color }),
        h('span', { class: 'fn', text: f.name }),
        h('span', { class: 'meta', text: `${f0(f.tris)} △ · ${f.bytes > 1e6 ? f1(f.bytes / 1e6) + ' MB' : f0(f.bytes / 1e3) + ' kB'}` }));
      if (!framed) li.append(h('button', { class: 'chip one', type: 'button', text: _t('Einzeln speichern'), onclick: () => saveBlob(new Blob([Core.toSTL(f.part, f.part.name)], { type: 'model/stl' }), f.name) }));
      ul.append(li);
    }
    const sum = $('#files-sum');
    if (sum && model) sum.textContent = _t('Zusammen {0} Dreiecke bei {1} Segmenten am Umfang.', f0(model.stats.triangles), f0(model.stats.segments));
  }
  function showStatus(text, isError) {
    const el = $('#status');
    if (el) { el.textContent = text || ''; el.classList.toggle('err', !!isError); }
    if (isError && text) flashNote(text);
  }
  function readme(files) {
    const s = model.stats, L = [];
    L.push(_t('Motivvase'), '=========', '');
    L.push(_t('Maße: Durchmesser {0} mm, Höhe {1} mm', f1(s.dMax), f1(s.H)), _t('Wand {0} mm, Boden {1} mm, Einlegetiefe {2} mm', f1(s.wall), f1(s.floor), f1(s.depth)) + (s.raise > 0 ? _t(', Überstand {0} mm', f1(s.raise)) : ''), '');
    L.push(_t('Dateien (je Farbe eine):'));
    for (const f of files) L.push(_t('  {0}  –  {1}, Vorschaufarbe {2}, {3} Dreiecke', f.name, f.part.name, f.part.color, f0(f.tris)));
    L.push('', _t('Im Slicer (Bambu Studio, OrcaSlicer, PrusaSlicer):'), _t('  1. Alle STL-Dateien gemeinsam in den Slicer ziehen.'),
      _t('  2. Die Rückfrage, ob sie als ein Objekt mit mehreren Teilen geladen werden sollen, mit Ja beantworten.'),
      _t('  3. In der Objektliste jedem Teil sein Filament zuweisen.'), '',
      _t('Einheit Millimeter, die Vase steht auf z = 0. Alle Teile sind geschlossene Volumenkörper und passen exakt ineinander.'));
    return L.join('\r\n') + '\r\n';
  }
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = h('a', { href: url, download: filename });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  let exporting = false;
  async function exportZip() {
    if (exporting || !model) return;
    exporting = true;
    document.querySelectorAll('#dl-zip, #dl-top').forEach(b => { b.disabled = true; });
    try {
      // erst fertig rechnen lassen, damit der Export dem Stand der Regler entspricht
      while (building || pending) await new Promise(r => setTimeout(r, 60));
      showStatus(_t('Dateien werden gepackt …'));
      const files = fileList(), entries = files.map(f => ({ name: f.name, data: new Uint8Array(Core.toSTL(f.part, f.part.name)) }));
      entries.push({ name: _t('LIESMICH.txt'), data: new TextEncoder().encode(readme(files)) });
      const blob = new Blob(await Core.makeZip(entries), { type: 'application/zip' });
      const size = blob.size > 1e6 ? f1(blob.size / 1e6) + ' MB' : f0(blob.size / 1e3) + ' kB';
      const api = await getDownloads();
      if (api) {
        await api.save({ filename: _t('motivvase.zip'), data: blob });
        showStatus(_t('{0} gespeichert ({1}, {2} STL-Dateien).', _t('motivvase.zip'), size, files.length));
      } else if (!framed) {
        saveBlob(blob, _t('motivvase.zip'));
        showStatus(_t('{0} erzeugt ({1}, {2} STL-Dateien).', _t('motivvase.zip'), size, files.length));
      } else {
        showStatus(_t('Diese Ansicht erlaubt kein Speichern von Dateien.'), true);
      }
    } catch (e) {
      const code = e && e.code;
      if (code === 'declined') showStatus(_t('Speichern abgebrochen.'));
      else if (code === 'rate_limited') showStatus(_t('Es ist noch ein Speichern-Dialog offen. Kurz warten und erneut versuchen.'), true);
      else if (code === 'too_large') showStatus(_t('Die Datei ist zu groß für dieses Ziel. Wähle unter „Druck“ die Auflösung „Entwurf“.'), true);
      else if (code === 'rejected_extension' || code === 'extension_not_enabled') showStatus(_t('ZIP-Dateien lassen sich in dieser Ansicht gerade nicht speichern.'), true);
      else if (code === 'bad_request' || code === 'transform_error' || !code) showStatus(_t('Speichern hat nicht geklappt') + (e && e.message ? ': ' + e.message : '.'), true);
      else showStatus(_t('Diese Ansicht erlaubt kein Speichern von Dateien.'), true);
    } finally {
      exporting = false;
      document.querySelectorAll('#dl-zip, #dl-top').forEach(b => { b.disabled = false; });
    }
  }

  /* --------------------------------------------- Schriftfeld und Hinweise */

  function renderTitleBlock() {
    if (!model) return;
    const s = model.stats, P = currentProfile(), set = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
    set('#tb-size', `⌀${f0(s.dMax)} × ${f0(s.H)} <small>mm</small>`);
    set('#tb-top', `⌀${f0(2 * P.Rin(s.H))} <small>${_t('mm innen')}</small>`);
    set('#tb-wall', `${f1(s.wall)} / ${f1(s.floor)} <small>mm</small>`);
    set('#tb-cap', s.capacity >= 1000 ? `${f2(s.capacity / 1000)} <small>l</small>` : `${f0(s.capacity)} <small>ml</small>`);
    $('#tb-mat').textContent = state.material;
    set('#tb-mass', `${f0(s.volume * MATERIALS[state.material])} <small>${_t('g massiv')}</small>`);
    const ov = $('#tb-over'); ov.innerHTML = `${f0(s.overhangDeg)}° <small>${_t('bei {0} mm', f0(s.zAtOverhang))}</small>`; ov.classList.toggle('warn', s.overhangDeg > 55);
  }
  let flash = null, flashTimer = 0, booting = true;        // beim Start fehlen die Beispielbilder noch kurz
  function flashNote(text) { flash = text; renderNotes(); clearTimeout(flashTimer); flashTimer = setTimeout(() => { flash = null; renderNotes(); }, 7000); }
  function renderNotes() {
    const box = $('#notes'), notes = [];
    if (flash) notes.push(flash);
    if (model) {
      const s = model.stats;
      if (s.overhangDeg > 55) notes.push(_t('Überhang bis {0}° auf {1} mm Höhe. Das braucht Stützen oder eine flachere Kontur.', f0(s.overhangDeg), f0(s.zAtOverhang)));
      for (const w of model.warnings) {
        const b = state.bands[w.band]; if (!b) continue;
        const name = bandLabel(b);
        if (w.code === 'band_dropped') notes.push(_t('{0} ist zu schmal und wird weggelassen.', name));
        else if (w.code === 'band_empty' && !booting) notes.push(b.kind === 'image' && !b.images.length ? _t('{0}: noch kein Bild gewählt.', name) : _t('{0} ergibt keine druckbare Fläche. Schwelle, Größe oder Linienstärke prüfen.', name));
      }
    }
    box.textContent = '';
    notes.slice(0, 2).forEach(t => box.append(h('p', { class: 'note', text: t })));
    if (notes.length > 2) box.append(h('p', { class: 'note', text: notes.length === 3 ? _t('Ein weiterer Hinweis.') : _t('{0} weitere Hinweise.', notes.length - 2) }));
  }

  /* ---------------------------------------------------------------- Start */

  function setTab(t) {
    state.tab = t;
    document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
    for (const k of ['form', 'bands', 'print', 'export']) $('#p-' + k).hidden = k !== t;
    if (t === 'form') drawEditor();
    if (t === 'bands') paintThumbs();
    const panels = $('#panels'); if (panels) panels.scrollTop = 0;
  }
  function targetImageBand() {
    let b = selectedBand();
    if (!b || b.kind !== 'image') b = state.bands.find(x => x.kind === 'image');
    if (!b) b = addBand('image');
    state.selBand = b.id;
    return b;
  }
  function serialize() {
    const s = JSON.parse(JSON.stringify(state));
    s.bands.forEach((b, i) => { if (b.kind === 'image') { b.samples = state.bands[i].images.map(id => (images.get(id) || {}).sample).filter(Boolean); b.images = []; b.selImage = null; } });
    return s;
  }
  async function start(saved) {
    const canvas = $('#gl');
    try { view = createView(canvas); } catch (e) { view = null; }
    if (!view) { canvas.hidden = true; $('#stage').append(h('p', { class: 'nogl', text: _t('Die 3D-Vorschau braucht WebGL 2. Die Zeichnung im Reiter „Form“ und der Export funktionieren trotzdem.') })); }

    let sampleSets = null;
    const restored = !!(saved && saved.profile && saved.bands);
    if (restored) {
      try {
        sampleSets = saved.bands.map(b => b.samples || []);
        Object.assign(state, saved, { selPoint: -1 });
        state.bands.forEach(b => { delete b.samples; uid = Math.max(uid, parseInt(String(b.id).slice(1), 10) || 0); });
      } catch (e) { sampleSets = null; }
    }
    if (!sampleSets) {
      setPreset(PRESETS.find(p => p.id === 'amphore'));
      const top = Object.assign(bandDefaults('zigzag'), { color: '#c4623a', pos: 0.715, height: 9, reps: 22, line: 2 });
      const motif = Object.assign(bandDefaults('image'), { color: '#3f6b57', pos: 0.46, height: 48, reps: 4 });
      const low = Object.assign(bandDefaults('wave'), { color: '#c4623a', pos: 0.15, height: 8, reps: 18, line: 2 });
      state.bands = [top, motif, low]; state.selBand = motif.id;
      state.bands.forEach((b, i) => { b.layer = i + 1; });
      state.starter = { t: top.id, m: motif.id, l: low.id }; state.bandsTouched = false;
      sampleSets = [[], ['ginkgo', 'zweig'], []];
    }

    state.bands.forEach((b, i) => { if (!(b.layer >= 1)) b.layer = i + 1; });   // ältere Stände kennen keine Ebenen
    document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
    $('#dl-top').addEventListener('click', () => { setTab('export'); exportZip(); });
    const spinBtn = $('#btn-spin'), reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setSpin = on => { spinBtn.setAttribute('aria-pressed', String(on)); if (view) view.setSpin(on); };
    spinBtn.addEventListener('click', () => setSpin(spinBtn.getAttribute('aria-pressed') !== 'true'));
    $('#btn-home').addEventListener('click', () => { if (view) view.home(); });
    if (view) view.onTouch(() => { $('#hint').style.opacity = '0'; if (spinBtn.getAttribute('aria-pressed') === 'true') setSpin(false); });

    const langBtn = $('#btn-lang');
    const applyLang = (l, keep) => {
      Lang.set(l, keep); setFormats();
      langBtn.textContent = Lang.lang === 'en' ? 'DE' : 'EN';
      langBtn.lang = Lang.lang === 'en' ? 'de' : 'en';
      langBtn.title = Lang.lang === 'en' ? 'Auf Deutsch umschalten' : 'Switch to English'; langBtn.setAttribute('aria-label', langBtn.title);
      renderForm(); renderBands(); renderPrint(); renderExport();
    };
    langBtn.addEventListener('click', () => { applyLang(Lang.lang === 'en' ? 'de' : 'en', true); setTab(state.tab); renderTitleBlock(); renderNotes(); requestBuild(); });
    Lang.collect($('#app')); applyLang(Lang.detect()); setTab(state.tab || 'bands');
    requestBuild();                                            // sofort die leere Vase zeigen …
    for (let i = 0; i < state.bands.length; i++) {             // … dann die Beispielmotive nachladen
      const b = state.bands[i];
      if (b.kind !== 'image') continue;
      for (const sid of sampleSets[i] || []) { try { const d = sampleImage(sid); await registerImage(b, d, d.name, sid, 'dark'); } catch (e) { /* Beispiel fehlt */ } }
    }
    booting = false;
    renderBands(); changed('band');
    if (!reduce && !restored) setSpin(true);

    // Bilder per Ziehen oder Einfügen
    const app = $('#app');
    let depthDrag = 0;
    app.addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { depthDrag++; app.classList.add('dragover'); } });
    app.addEventListener('dragleave', () => { depthDrag = Math.max(0, depthDrag - 1); if (!depthDrag) app.classList.remove('dragover'); });
    app.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
    app.addEventListener('drop', e => {
      depthDrag = 0; app.classList.remove('dragover');
      const fs = e.dataTransfer ? [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)) : [];
      if (!fs.length) return;
      e.preventDefault(); setTab('bands'); addFiles(targetImageBand(), fs);
    });
    document.addEventListener('paste', e => {
      const fs = e.clipboardData ? [...e.clipboardData.files].filter(f => /^image\//.test(f.type)) : [];
      if (!fs.length) return;
      e.preventDefault(); setTab('bands'); addFiles(targetImageBand(), fs);
    });
    document.addEventListener('engine-restart', async () => {
      // Der Hintergrund-Rechner ist ausgefallen: Beispielbilder neu anlegen, hochgeladene müssen erneut gewählt werden
      for (const b of state.bands) {
        if (b.kind !== 'image') continue;
        const keep = b.images.map(id => images.get(id)).filter(im => im && im.sample);
        b.images.forEach(id => images.delete(id)); b.images = []; b.selImage = null;
        for (const im of keep) { const d = sampleImage(im.sample); await registerImage(b, d, d.name, im.sample, 'dark'); }
      }
      renderBands(); changed('band');
    });
    getDownloads();
    try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(serialize); } catch (e) { /* nur in der Claude-Ansicht */ }
    window.__vase = { state, images, get model() { return model; }, get busy() { return building || pending || imageWork > 0; }, exportZip, Engine };
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : null);
})();
