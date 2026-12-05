"use client";

import { useEffect, useRef } from "react";

// Bilderspirale (WebGL): Die Projektbilder beider Büros sind auf ein glatt gebogenes Band
// gewickelt, das sich als Helix um eine leicht geneigte Achse windet und langsam nach unten läuft.
// Die Seite selbst scrollt nicht – Mausrad, Wischen und Pfeiltasten beschleunigen die Spirale
// (auch rückwärts), danach kommt sie wieder zur Ruhe.
// Ein Klick auf ein Bild holt es groß nach vorn: Es wächst aus seiner Lage im Band heraus (die
// Spirale hält solange an) und kehrt beim Schließen dorthin zurück. Bewegt wird dabei nur ein
// einzelnes Element (transform + clip-path), die große Fassung lädt erst beim Öffnen.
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
varying vec2 vUv;
varying float vDepth;
void main() {
  float u = mix(uGap, 1.0 - uGap, a.x);
  float pos = uJ + u;
  float ang = pos * uStep;
  vec3 p = vec3(sin(ang) * uR, -(pos * uRise + a.y * uBand), cos(ang) * uR);
  vec4 world = uModel * vec4(p, 1.0);
  // Tiefe relativ zur Achse: 1 = vorne, 0 = hinten
  vDepth = clamp(cos(ang) * 0.5 + 0.5, 0.0, 1.0);
  gl_Position = uProj * world;
  // Motiv bleibt gerade: Lage im (abgewickelten) Rechteck, das die schräge Karte umschließt
  float w = uR * uStep;
  float boxH = uBand + uRise;
  vec2 q = vec2(u, (a.y * uBand + (u - 0.5) * uRise) / boxH + 0.5);
  float box = w / boxH;
  vec2 s = uAspect > box ? vec2(box / uAspect, 1.0) : vec2(1.0, uAspect / box);
  vUv = (q - 0.5) * s + 0.5;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uShow; // Einblenden nach dem Laden
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  // Tiefe: vorne klar, hinten ins Weiß zurückgenommen
  float keep = (0.13 + 0.87 * vDepth * vDepth) * uShow;
  gl_FragColor = vec4(mix(vec3(1.0), c, keep), 1.0);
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
const MORPH = 720; // ms
const MORPH_EASE = "cubic-bezier(0.62, 0, 0.16, 1)";
const EDGE = 6; // Stützpunkte je Kante für die Umrissform eines Bildes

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
      ["uProj", "uModel", "uJ", "uStep", "uRise", "uR", "uBand", "uGap", "uAspect", "uTex", "uShow"].map((k) => [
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
    let hidden = null; // Bild (Platz j), das gerade als Vorschau geöffnet ist – im Band ausgespart

    // ---- Fotos als Texturen (werden einzeln eingeblendet, sobald sie geladen sind)
    const tex = items.map((im) => ({ tex: null, show: 0, aspect: im.w / im.h }));

    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const first = Math.floor(-t) - g.reach;
      for (let j = first; j <= first + g.reach * 2 + 1; j++) {
        const im = tex[((j % n) + n) % n];
        if (!im.tex || j === hidden) continue;
        gl.bindTexture(gl.TEXTURE_2D, im.tex);
        gl.uniform1f(U.uJ, j + t);
        gl.uniform1f(U.uAspect, im.aspect);
        gl.uniform1f(U.uShow, im.show);
        gl.drawArrays(gl.TRIANGLES, 0, SEG * 6);
      }
    };
    // ohne Bewegung (reduzierte Bewegung): Zustand direkt setzen und einmal zeichnen
    const still = () => {
      for (const im of tex) if (im.tex) im.show = 1;
      draw();
    };

    items.forEach((im, i) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!alive) return;
        const tx = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        tex[i].tex = tx;
        if (reduce) still();
      };
      img.src = im.src;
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
    const fig = pv.querySelector("[data-fig]");
    const small = pv.querySelector("[data-small]");
    const large = pv.querySelector("[data-large]");
    const cap = pv.querySelector("[data-cap]");
    let opened = null; // { j, W, H, X, Y }
    let busy = false;

    // Start-/Zielzustand der Vorschau: Verschiebung, Maßstab und Umriss des Bildes im Band,
    // umgerechnet in die Fläche der großen Darstellung
    const tileState = (o) => {
      const pts = outline(o.j);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const bx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const by = (Math.min(...ys) + Math.max(...ys)) / 2;
      const bw = Math.max(...xs) - Math.min(...xs);
      const bh = Math.max(...ys) - Math.min(...ys);
      const s = Math.max(bw / o.W, bh / o.H); // Foto füllt das Feld (wie im Band beschnitten)
      const poly = pts.map(([x, y]) => `${((x - bx) / s + o.W / 2).toFixed(1)}px ${((y - by) / s + o.H / 2).toFixed(1)}px`);
      return {
        transform: `translate(${(bx - (o.X + o.W / 2)).toFixed(1)}px, ${(by - (o.Y + o.H / 2)).toFixed(1)}px) scale(${s.toFixed(4)})`,
        clipPath: `polygon(${poly.join(", ")})`,
      };
    };
    const fullState = (o) => {
      const pts = [];
      for (let k = 0; k <= EDGE; k++) pts.push(`${((k / EDGE) * o.W).toFixed(1)}px 0px`);
      for (let k = EDGE; k >= 0; k--) pts.push(`${((k / EDGE) * o.W).toFixed(1)}px ${o.H.toFixed(1)}px`);
      return { transform: "translate(0px, 0px) scale(1)", clipPath: `polygon(${pts.join(", ")})` };
    };

    const openPreview = (j) => {
      if (busy || opened) return;
      const item = items[((j % n) + n) % n];
      const a = item.lw / item.lh;
      const W = Math.min(g.w * 0.88, 1500, g.h * 0.74 * a);
      const H = W / a;
      opened = { j, W, H, X: (g.w - W) / 2, Y: (g.h - H) / 2 - g.h * 0.012 };
      busy = true;
      // Spirale anhalten, das Bild im Band aussparen
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
      hidden = j;
      Object.assign(fig.style, { left: `${opened.X}px`, top: `${opened.Y}px`, width: `${W}px`, height: `${H}px` });
      small.src = item.src;
      large.style.opacity = 0;
      large.onload = () => (large.style.opacity = 1);
      large.src = item.large;
      cap.textContent = `${item.title} · ${BRANDS[item.brand]}`;
      pv.hidden = false;
      document.body.style.cursor = "";
      const from = tileState(opened);
      Object.assign(fig.style, from);
      // erst im nächsten Bild das Original im Band ausblenden – kein Aufblitzen
      requestAnimationFrame(() => {
        draw();
        pv.setAttribute("data-open", "");
        const anim = fig.animate([from, fullState(opened)], { duration: reduce ? 1 : MORPH, easing: MORPH_EASE, fill: "forwards" });
        anim.finished.then(() => {
          Object.assign(fig.style, fullState(opened));
          anim.cancel();
          busy = false;
        });
      });
    };
    const closePreview = () => {
      if (busy || !opened) return;
      busy = true;
      pv.removeAttribute("data-open");
      const to = tileState(opened);
      const anim = fig.animate([fullState(opened), to], { duration: reduce ? 1 : MORPH, easing: MORPH_EASE, fill: "forwards" });
      anim.finished.then(() => {
        // Bild wieder im Band zeigen, dann die Vorschau wegnehmen
        hidden = null;
        draw();
        requestAnimationFrame(() => {
          pv.hidden = true;
          anim.cancel();
          large.onload = null;
          large.removeAttribute("src");
          opened = null;
          busy = false;
          running = !document.hidden;
          start();
        });
      });
    };
    const onClick = (e) => {
      if (opened || busy || e.target.closest("a, button")) return;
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
        const over = !opened && !busy && !target.closest?.("a, button") && pick(clientX, clientY) != null;
        document.body.style.cursor = over ? "pointer" : "";
      });
    };
    pv.addEventListener("click", closePreview);

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += (BASE + v) * dt;
      v *= Math.exp(-dt * 1.6); // Schwung klingt ab
      if (Math.abs(v) < 0.003) v = 0;
      // Fotos nach dem Laden weich einblenden
      for (const im of tex) if (im.tex && im.show < 1) im.show = Math.min(1, im.show + dt / 1.2);
      draw();
      if (running && !reduce) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && running && !reduce) {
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
    const onWheel = (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : 1;
      push((e.deltaY + e.deltaX) * unit * 0.0085);
    };
    let touchY = null;
    const onTouchStart = (e) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e) => {
      if (touchY == null) return;
      const y = e.touches[0].clientY;
      // Wischen nach unten zieht das Band nach unten
      push((y - touchY) * 0.045);
      touchY = y;
      if (e.cancelable) e.preventDefault(); // die Seite bleibt stehen
    };
    const onTouchEnd = () => (touchY = null);
    const onKey = (e) => {
      if (opened) {
        if (e.key === "Escape") closePreview();
        return;
      }
      if (["ArrowDown", "PageDown", " "].includes(e.key)) push(5);
      else if (["ArrowUp", "PageUp"].includes(e.key)) push(-5);
    };
    const onVisible = () => {
      running = !document.hidden && !opened;
      if (running) start();
    };
    const onResize = () => {
      measure();
      // Vorschau offen: neu einpassen
      if (opened && !busy) {
        const a = opened.W / opened.H;
        const W = Math.min(g.w * 0.88, 1500, g.h * 0.74 * a);
        Object.assign(opened, { W, H: W / a, X: (g.w - W) / 2, Y: (g.h - W / a) / 2 - g.h * 0.012 });
        Object.assign(fig.style, { left: `${opened.X}px`, top: `${opened.Y}px`, width: `${opened.W}px`, height: `${opened.H}px` }, fullState(opened));
      }
      if (reduce) still();
      else draw();
    };
    measure();
    if (reduce) still();
    cv.setAttribute("data-ready", "");
    start();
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
        <div className="previewBg" />
        <figure className="previewFig" data-fig="">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-small="" alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-large="" alt="" draggable={false} />
        </figure>
        <p className="previewCap" data-cap="" />
        <button type="button" className="previewClose" data-close="">
          Schließen <span aria-hidden="true">✕</span>
        </button>
      </div>
    </>
  );
}
