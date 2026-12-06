"use client";

import { useEffect, useRef } from "react";

// Bilderspirale (WebGL): Die Projektbilder beider Büros sind auf ein glatt gebogenes Band
// gewickelt, das sich als Helix um eine leicht geneigte Achse windet und langsam nach unten läuft.
// Die Seite selbst scrollt nicht – Mausrad, Wischen und Pfeiltasten beschleunigen die Spirale
// (auch rückwärts), danach kommt sie wieder zur Ruhe.
// Ein Klick auf ein Bild holt es groß nach vorn: Es wächst aus seiner Lage im Band heraus (die
// Spirale hält solange an) und kehrt beim Schließen dorthin zurück. Das geschieht im selben
// 3D-Modell: Die Bildfläche selbst formt sich vom gebogenen Stück Band zum geraden Rechteck
// (uMorph) – es wird nichts ausgetauscht, also springt auch nichts. Die große Fassung des Fotos
// lädt erst beim Öffnen.
const BASE = 0.11; // Grundtempo: Bilder pro Sekunde
const SEG = 10; // Unterteilungen je Bild entlang der Krümmung (rundes Band)
const TILT_Z = (-2.5 * Math.PI) / 180;
const TILT_X = (5 * Math.PI) / 180;

const VERT = `
attribute vec2 a; // x: 0…1 entlang des Bildes, y: -0.5…0.5 über die Bandhöhe
uniform mat4 uProj;
uniform mat4 uModel;
uniform float uJ;       // Lage des Bildes auf der Spirale (in Bildern, mit Lauf)
uniform float uStep;    // Winkel je Bild
uniform float uRise;    // Höhenversatz je Bild
uniform float uR;       // Radius
uniform float uBand;    // Bandhöhe
uniform float uGap;     // Fuge (Anteil der Bildbreite)
uniform float uAspect;  // Seitenverhältnis des Fotos (B/H)
uniform float uMorph;   // 0 = im Band, 1 = große Vorschau
uniform vec4 uRect;     // Vorschau: Mitte (x, y) und halbe Größe (w, h) in Bildschirmkoordinaten −1…1
varying vec2 vUv;
varying float vKeep; // Tiefe: vorne klar, hinten zurückgenommen
varying float vY;    // Höhe auf dem Bildschirm (−1…1) für das Auslaufen ins Weiß
varying float vFree; // 1 = Vorschau: kein Auslaufen
void main() {
  float u = mix(uGap, 1.0 - uGap, a.x);
  float pos = uJ + u;
  float ang = pos * uStep;
  vec3 p = vec3(sin(ang) * uR, -(pos * uRise + a.y * uBand), cos(ang) * uR);
  vec4 clip = uProj * (uModel * vec4(p, 1.0));
  // Motiv bleibt gerade: Lage im (abgewickelten) Rechteck, das die schräge Karte umschließt
  float w = uR * uStep;
  float boxH = uBand + uRise;
  vec2 q = vec2(u, (a.y * uBand + (u - 0.5) * uRise) / boxH + 0.5);
  float box = w / boxH;
  vec2 s = uAspect > box ? vec2(box / uAspect, 1.0) : vec2(1.0, uAspect / box);
  vec2 uv = (q - 0.5) * s + 0.5;
  // Tiefe relativ zur Achse (vorne klar, hinten zurückgenommen)
  float depth = clamp(cos(ang) * 0.5 + 0.5, 0.0, 1.0);
  float keep = 0.13 + 0.87 * depth * depth;
  // Vorschau: dieselbe Fläche wandert zum geraden Rechteck in der Bildmitte und zeigt das ganze
  // Foto. Bei uMorph = 0 ist das exakt die Lage im Band (auch die perspektivische Verteilung des
  // Motivs, w), bei 1 eine ebene Fläche – dazwischen stufenlos, ohne Umschalten.
  vec3 from = clip.xyz / clip.w;
  vec3 to = vec3(uRect.x + (a.x - 0.5) * 2.0 * uRect.z, uRect.y - a.y * 2.0 * uRect.w, -0.98);
  float wm = mix(clip.w, 1000.0, uMorph);
  gl_Position = vec4(mix(from, to, uMorph) * wm, wm);
  vUv = mix(uv, vec2(a.x, a.y + 0.5), uMorph);
  vFree = min(1.0, uMorph * 3.0);
  vKeep = mix(keep, 1.0, vFree);
  vY = gl_Position.y / gl_Position.w;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform sampler2D uBigTex; // große Fassung des geöffneten Fotos
uniform float uBig;        // Anteil der großen Fassung (0 im Band, 1 in der Vorschau)
uniform float uShow; // Einblenden nach dem Laden; bei offener Vorschau treten die übrigen Bilder zurück
uniform vec4 uFade;  // Auslaufen ins Weiß oben/unten: y-Werte (oben aus, oben voll, unten voll, unten aus)
varying vec2 vUv;
varying float vKeep;
varying float vY;
varying float vFree;
void main() {
  float fade = (1.0 - smoothstep(uFade.y, uFade.x, vY)) * smoothstep(uFade.w, uFade.z, vY);
  fade = mix(fade, 1.0, vFree);
  vec3 c = texture2D(uTex, vUv).rgb;
  if (uBig > 0.0) c = mix(c, texture2D(uBigTex, vUv).rgb, uBig);
  gl_FragColor = vec4(mix(vec3(1.0), c, vKeep * uShow * fade), 1.0);
}`;

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  // prettier-ignore
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

// Modell: Achse neigen (erst um X, dann um Z), dann von der Kamera wegschieben und vertikal versetzen
function model(dist, offsetY) {
  const cx = Math.cos(TILT_X);
  const sx = Math.sin(TILT_X);
  const cz = Math.cos(TILT_Z);
  const sz = Math.sin(TILT_Z);
  // M = T · Rz · Rx (spaltenweise)
  // prettier-ignore
  return new Float32Array([
    cz, sz, 0, 0,
    -sz * cx, cz * cx, sx, 0,
    sz * sx, -cz * sx, cx, 0,
    0, offsetY, -dist, 1,
  ]);
}

const BRANDS = { zoo: "Zooquariumdesign", ag: "Architekturgarage" };
// Bilder in passender Größe über die Bildoptimierung von Next.js (content/helix.json enthält die
// große Fassung): klein für die Spirale, groß für die Vorschau
const sized = (src, w) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
const MORPH = 780; // ms
const EDGE = 6; // Stützpunkte je Kante für die Umrissform eines Bildes (Treffer-Erkennung)
const ease = (k) => (k < 0.5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2);

export default function Helix({ items }) {
  const canvas = useRef(null);
  const preview = useRef(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const gl = cv.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = items.length;

    // ---- Programm
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const U = Object.fromEntries(
      ["uProj", "uModel", "uJ", "uStep", "uRise", "uR", "uBand", "uGap", "uAspect", "uTex", "uShow", "uMorph", "uRect", "uFade", "uBigTex", "uBig"].map((k) => [
        k,
        gl.getUniformLocation(prog, k),
      ]),
    );

    // ---- ein Bild = Streifen aus SEG Vierecken
    const verts = [];
    for (let i = 0; i < SEG; i++) {
      const u0 = i / SEG;
      const u1 = (i + 1) / SEG;
      verts.push(u0, -0.5, u1, -0.5, u0, 0.5, u0, 0.5, u1, -0.5, u1, 0.5);
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(1, 1, 1, 1);
    gl.uniform1i(U.uTex, 0);
    gl.uniform1i(U.uBigTex, 1);
    gl.activeTexture(gl.TEXTURE0);

    // ---- Maße
    const g = { R: 1, step: 1, rise: 1, band: 1, reach: 1, gap: 0, w: 1, h: 1, proj: null, model: null, top: 0, bottom: 1 };
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      const narrow = w < 760;
      const per = narrow ? 9 : 12; // Bilder je Windung
      g.R = narrow ? w * 0.3 : Math.min(w * 0.19, h * 0.33, 300);
      g.step = (Math.PI * 2) / per;
      g.rise = (h * (narrow ? 0.27 : 0.4)) / per; // Höhe einer Windung / Bilder je Windung
      const width = g.R * g.step; // Bogenlänge eines Bildes
      g.band = width * 1.25;
      g.reach = Math.ceil((h * 0.62 + g.band) / g.rise); // so viele Bilder ober-/unterhalb der Mitte zeichnen
      // Kamera: Abstand 1500 px (schmal 900 px); schmal sitzt die Spirale im oberen Teil
      const dist = narrow ? 900 : 1500;
      const fov = 2 * Math.atan(h / 2 / dist);
      g.w = w;
      g.h = h;
      g.gap = 1 / width;
      g.proj = perspective(fov, w / h, dist - g.R * 3, dist + g.R * 3);
      g.model = model(dist, narrow ? h * 0.12 : h * 0.02);
      // anklickbarer Bereich: dort, wo die Spirale nicht schon ins Weiß ausläuft
      g.top = h * (narrow ? 0.17 : 0.2);
      g.bottom = h * (narrow ? 0.58 : 0.84);
      // Auslaufen ins Weiß (Anteil der Höhe von oben → Bildschirmkoordinate y = 1 − 2·Anteil)
      const fade = narrow ? [0.13, 0.24, 0.5, 0.63] : [0.13, 0.3, 0.72, 0.91];
      gl.uniform4f(U.uFade, ...fade.map((f) => 1 - 2 * f));
      gl.uniformMatrix4fv(U.uProj, false, g.proj);
      gl.uniformMatrix4fv(U.uModel, false, g.model);
      gl.uniform1f(U.uStep, g.step);
      gl.uniform1f(U.uRise, g.rise);
      gl.uniform1f(U.uR, g.R);
      gl.uniform1f(U.uBand, g.band);
      gl.uniform1f(U.uGap, 1 / width); // 2 px Fuge zwischen den Bildern
    };

    // ---- Lauf
    let t = 0; // Lage in Bildern
    let v = reduce ? 0 : 9; // zusätzlicher Schwung (Start: die Spirale dreht sich ein)
    let last = performance.now();
    let raf = 0;
    let running = true;
    let alive = true;
    // Vorschau: geöffnetes Bild (Platz j, Zielrechteck), Stand der Verwandlung 0…1
    let opened = null;
    let morph = 0;
    let morphFrom = 0;
    let morphTo = 0;
    let morphStart = 0;
    let bigTex = null; // große Fassung des geöffneten Fotos
    let bigIn = 0; // weiches Einblenden der großen Fassung nach dem Laden (0…1)

    // ---- Fotos als Texturen (werden einzeln eingeblendet, sobald sie geladen sind)
    const tex = items.map((im) => ({ tex: null, show: 0, aspect: im.width / im.height }));

    const drawTile = (j, im, show) => {
      gl.uniform1f(U.uJ, j + t);
      gl.uniform1f(U.uAspect, im.aspect);
      gl.uniform1f(U.uShow, show);
      gl.drawArrays(gl.TRIANGLES, 0, SEG * 6);
    };
    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U.uMorph, 0);
      gl.uniform1f(U.uBig, 0);
      // offene Vorschau: die übrigen Bilder treten fast ganz ins Weiß zurück
      const veil = 1 - 0.95 * morph;
      const first = Math.floor(-t) - g.reach;
      for (let j = first; j <= first + g.reach * 2 + 1; j++) {
        const im = tex[((j % n) + n) % n];
        if (!im.tex || (opened && j === opened.j)) continue;
        gl.bindTexture(gl.TEXTURE_2D, im.tex);
        drawTile(j, im, im.show * veil);
      }
      // das geöffnete Bild zuletzt und über allem
      if (opened) {
        const im = tex[((opened.j % n) + n) % n];
        gl.bindTexture(gl.TEXTURE_2D, im.tex);
        if (bigTex) {
          // große Fassung stufenlos dazu: im Band (morph → 0) ist wieder genau das Foto aus dem Band zu sehen
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, bigTex);
          gl.activeTexture(gl.TEXTURE0);
          gl.uniform1f(U.uBig, bigIn * Math.min(1, Math.max(0, (morph - 0.04) / 0.4)));
        }
        gl.uniform1f(U.uMorph, morph);
        gl.uniform4f(U.uRect, opened.cx, opened.cy, opened.hw, opened.hh);
        drawTile(opened.j, im, 1);
      }
    };
    // ohne Bewegung (reduzierte Bewegung): Zustand direkt setzen und einmal zeichnen
    const still = () => {
      for (const im of tex) if (im.tex) im.show = 1;
      draw();
    };

    const upload = (img) => {
      const tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tx;
    };
    items.forEach((im, i) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!alive) return;
        tex[i].tex = upload(img);
        if (reduce) still();
      };
      img.src = sized(im.src, 640);
    });

    // ---- Lage eines Bildes auf dem Bildschirm (dieselbe Rechnung wie im Vertex-Shader)
    const project = (j, u, ay) => {
      const pos = j + t + g.gap + (1 - 2 * g.gap) * u;
      const ang = pos * g.step;
      const x = Math.sin(ang) * g.R;
      const y = -(pos * g.rise + ay * g.band);
      const z = Math.cos(ang) * g.R;
      const m = g.model;
      const wx = m[0] * x + m[4] * y + m[8] * z + m[12];
      const wy = m[1] * x + m[5] * y + m[9] * z + m[13];
      const wz = m[2] * x + m[6] * y + m[10] * z + m[14];
      const pr = g.proj;
      const cw = -wz;
      return [((pr[0] * wx) / cw / 2 + 0.5) * g.w, (0.5 - (pr[5] * wy) / cw / 2) * g.h];
    };
    // Umriss eines Bildes: obere Kante von links nach rechts, untere zurück
    const outline = (j) => {
      const pts = [];
      for (let k = 0; k <= EDGE; k++) pts.push(project(j, k / EDGE, -0.5));
      for (let k = EDGE; k >= 0; k--) pts.push(project(j, k / EDGE, 0.5));
      return pts;
    };
    const inside = (pts, x, y) => {
      let hit = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a];
        const [xb, yb] = pts[b];
        if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) hit = !hit;
      }
      return hit;
    };
    // Welches Bild liegt unter dem Zeiger? (nur die Vorderseite der Spirale)
    const pick = (x, y) => {
      if (y < g.top || y > g.bottom) return null;
      let best = null;
      let depth = 0.2;
      const first = Math.floor(-t) - g.reach;
      for (let j = first; j <= first + g.reach * 2 + 1; j++) {
        const front = Math.cos((j + t + 0.5) * g.step);
        if (front <= depth || !tex[((j % n) + n) % n].tex) continue;
        if (inside(outline(j), x, y)) {
          best = j;
          depth = front;
        }
      }
      return best;
    };

    // ---- Vorschau: Bild wächst aus dem Band heraus und kehrt beim Schließen zurück
    const pv = preview.current;
    const cap = pv.querySelector("[data-cap]");
    const root = document.documentElement;
    // Zielrechteck der großen Darstellung (in Bildschirmkoordinaten −1…1)
    const fit = (o) => {
      const W = Math.min(g.w * 0.88, 1500, g.h * 0.74 * o.aspect);
      const H = W / o.aspect;
      const y = (g.h - H) / 2 - g.h * 0.012;
      Object.assign(o, { cx: 0, cy: 1 - ((y + H / 2) / g.h) * 2, hw: W / g.w, hh: H / g.h });
    };
    const animate = (to) => {
      morphFrom = morph;
      morphTo = to;
      morphStart = performance.now();
      if (reduce) {
        morph = to;
        settle();
        draw();
      } else start(true);
    };
    // Verwandlung fertig: geschlossen → Spirale läuft weiter
    const settle = () => {
      if (morphTo === 0 && opened) {
        opened = null;
        if (bigTex) gl.deleteTexture(bigTex);
        bigTex = null;
        bigIn = 0;
        pv.hidden = true;
      }
    };
    const openPreview = (j) => {
      if (opened) return;
      const item = items[((j % n) + n) % n];
      opened = { j, aspect: item.width / item.height };
      fit(opened);
      cap.textContent = [item.title, BRANDS[item.brand]].filter(Boolean).join(" · ");
      pv.hidden = false;
      // data-preview: Logo, Büros und Fußzeile treten zurück; data-open: Bildtitel und „Schließen“
      root.setAttribute("data-preview", "");
      pv.setAttribute("data-open", "");
      document.body.style.cursor = "";
      // große Fassung nachladen; bis dahin zeigt die Vorschau das schon geladene Foto
      const big = new Image();
      big.decoding = "async";
      big.onload = () => {
        if (!alive || !opened || opened.j !== j || morphTo === 0) return;
        bigTex = upload(big);
        if (reduce) bigIn = 1;
        gl.bindTexture(gl.TEXTURE_2D, null);
        start(true);
      };
      big.src = sized(item.src, 1920);
      animate(1);
    };
    const closePreview = () => {
      if (!opened || morphTo === 0) return;
      // Bildtitel und „Schließen“ sofort weg; Logo, Büros und Fußzeile erst, wenn das Bild fast
      // wieder im Band angekommen ist (siehe frame) – so legt sich keine Schrift über das große Bild
      pv.removeAttribute("data-open");
      animate(0);
    };
    // Niedrige Bildschirme (Handy quer): keine Spirale, nur Logo und die beiden Büros (siehe CSS).
    // Dann wird auch nichts gezeichnet oder gerechnet.
    const compactQuery = window.matchMedia("(max-height: 520px)");
    let compact = compactQuery.matches;

    const onClick = (e) => {
      if (compact || document.documentElement.hasAttribute("data-modal")) return;
      if (opened || e.target.closest("a, button")) return;
      const j = pick(e.clientX, e.clientY);
      if (j != null) openPreview(j);
    };
    // Zeiger über einem Bild: Hand
    let hoverRaf = 0;
    const onHover = (e) => {
      if (e.pointerType !== "mouse" || hoverRaf) return;
      const { clientX, clientY, target } = e;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        const over = !compact && !opened && !target.closest?.("a, button") && pick(clientX, clientY) != null;
        document.body.style.cursor = over ? "pointer" : "";
      });
    };
    pv.addEventListener("click", closePreview);

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let again = running && !reduce;
      if (opened) {
        if (bigTex && bigIn < 1) bigIn = Math.min(1, bigIn + dt / 0.35);
        // Vorschau: die Spirale steht, nur die Verwandlung läuft
        const k = Math.min(1, (now - morphStart) / MORPH);
        morph = morphFrom + (morphTo - morphFrom) * ease(k);
        if (morphTo === 0 && morph < 0.22) root.removeAttribute("data-preview");
        if (k >= 1) {
          morph = morphTo;
          settle();
          // offen und fertig: nichts mehr zu rechnen, bis geschlossen wird
          if (opened && (!bigTex || bigIn >= 1)) again = false;
        }
      } else {
        t += (BASE + v) * dt;
        v *= Math.exp(-dt * 1.6); // Schwung klingt ab
        if (Math.abs(v) < 0.003) v = 0;
      }
      // Fotos nach dem Laden weich einblenden
      for (const im of tex) if (im.tex && im.show < 1) im.show = Math.min(1, im.show + dt / 1.2);
      draw();
      if (again) raf = requestAnimationFrame(frame);
    };
    const start = (force) => {
      if (!raf && running && (!reduce || force)) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    // Schwung geben: positiv = schneller nach unten
    const push = (d) => {
      if (opened) return; // Vorschau offen: die Spirale steht
      v = Math.max(-26, Math.min(26, v + d));
      if (reduce) {
        t += d * 0.2;
        still();
      }
    };
    const modal = () => document.documentElement.hasAttribute("data-modal"); // Impressum/Datenschutz offen
    const onWheel = (e) => {
      if (modal()) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : 1;
      push((e.deltaY + e.deltaX) * unit * 0.0085);
    };
    let touchY = null;
    const onTouchStart = (e) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e) => {
      if (touchY == null || modal()) return;
      const y = e.touches[0].clientY;
      // Wischen nach unten zieht das Band nach unten
      push((y - touchY) * 0.045);
      touchY = y;
      if (e.cancelable) e.preventDefault(); // die Seite bleibt stehen
    };
    const onTouchEnd = () => (touchY = null);
    const onKey = (e) => {
      if (modal()) return;
      if (opened) {
        if (e.key === "Escape") closePreview();
        return;
      }
      if (["ArrowDown", "PageDown", " "].includes(e.key)) push(5);
      else if (["ArrowUp", "PageUp"].includes(e.key)) push(-5);
    };
    const onVisible = () => {
      running = !document.hidden && !compact;
      if (running && !(opened && morph === morphTo)) start();
    };
    const onCompact = () => {
      compact = compactQuery.matches;
      // Vorschau offen und Gerät gedreht: sofort schließen (ohne Animation)
      if (compact && opened) {
        root.removeAttribute("data-preview");
        pv.removeAttribute("data-open");
        morph = morphTo = 0;
        settle();
      }
      if (compact) {
        running = false;
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        measure();
        onVisible();
      }
    };
    const onResize = () => {
      measure();
      // Vorschau offen: neu einpassen
      if (opened) fit(opened);
      if (reduce) still();
      else draw();
    };
    measure();
    if (reduce) still();
    cv.setAttribute("data-ready", "");
    if (compact) running = false;
    start();
    compactQuery.addEventListener("change", onCompact);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("click", onClick);
    window.addEventListener("pointermove", onHover, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(hoverRaf);
      document.body.style.cursor = "";
      root.removeAttribute("data-preview");
      compactQuery.removeEventListener("change", onCompact);
      pv.removeEventListener("click", closePreview);
      window.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onHover);
      alive = false;
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [items]);

  return (
    <>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      {/* Vorschau eines Bildes (wird per Skript befüllt und bewegt) */}
      <div ref={preview} className="preview" role="dialog" aria-modal="true" aria-label="Bildvorschau" hidden>
        <p className="previewCap" data-cap="" />
        <button type="button" className="previewClose" data-close="">
          Schließen <span aria-hidden="true">✕</span>
        </button>
      </div>
    </>
  );
}
