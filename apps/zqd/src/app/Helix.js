"use client";

import { useEffect, useRef } from "react";

// Bilderspirale (WebGL): Die Projektbilder beider Büros sind auf ein glatt gebogenes Band
// gewickelt, das sich als Helix um eine leicht geneigte Achse windet und langsam nach unten läuft.
// Die Seite selbst scrollt nicht – Mausrad, Wischen und Pfeiltasten beschleunigen die Spirale
// (auch rückwärts), danach kommt sie wieder zur Ruhe. Über einem Büronamen treten die Bilder des
// anderen Büros zurück (focus).
const BASE = 0.11; // Grundtempo: Bilder pro Sekunde
const SEG = 10; // Unterteilungen je Bild entlang der Krümmung (rundes Band)
const TILT_Z = (-7 * Math.PI) / 180;
const TILT_X = (6 * Math.PI) / 180;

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
uniform float uDim;  // 0 = normal, 1 = zurückgenommen (anderes Büro im Fokus)
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  float g = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(g), uDim);
  // Tiefe: vorne klar, hinten ins Weiß zurückgenommen
  float keep = (0.13 + 0.87 * vDepth * vDepth) * uShow * (1.0 - 0.9 * uDim);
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

export default function Helix({ items }) {
  const canvas = useRef(null);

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
      ["uProj", "uModel", "uJ", "uStep", "uRise", "uR", "uBand", "uGap", "uAspect", "uTex", "uShow", "uDim"].map((k) => [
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
    const g = { R: 1, step: 1, rise: 1, band: 1, reach: 1 };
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
      gl.uniformMatrix4fv(U.uProj, false, perspective(fov, w / h, dist - g.R * 3, dist + g.R * 3));
      gl.uniformMatrix4fv(U.uModel, false, model(dist, narrow ? h * 0.12 : h * 0.02));
      gl.uniform1f(U.uStep, g.step);
      gl.uniform1f(U.uRise, g.rise);
      gl.uniform1f(U.uR, g.R);
      gl.uniform1f(U.uBand, g.band);
      gl.uniform1f(U.uGap, 1 / width); // 2 px Fuge zwischen den Bildern
    };

    // ---- Lauf
    let t = 0; // Lage in Bildern
    let v = reduce ? 0 : 9; // zusätzlicher Schwung (Start: die Spirale dreht sich ein)
    let focus = null; // "zoo" | "ag" | null
    let last = performance.now();
    let raf = 0;
    let running = true;
    let alive = true;

    // ---- Fotos als Texturen (werden einzeln eingeblendet, sobald sie geladen sind)
    const tex = items.map((im) => ({ tex: null, show: 0, dim: 0, aspect: im.w / im.h, brand: im.brand }));

    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const first = Math.floor(-t) - g.reach;
      for (let j = first; j <= first + g.reach * 2 + 1; j++) {
        const im = tex[((j % n) + n) % n];
        if (!im.tex) continue;
        gl.bindTexture(gl.TEXTURE_2D, im.tex);
        gl.uniform1f(U.uJ, j + t);
        gl.uniform1f(U.uAspect, im.aspect);
        gl.uniform1f(U.uShow, im.show);
        gl.uniform1f(U.uDim, im.dim);
        gl.drawArrays(gl.TRIANGLES, 0, SEG * 6);
      }
    };
    // ohne Bewegung (reduzierte Bewegung): Zustand direkt setzen und einmal zeichnen
    const still = () => {
      for (const im of tex) {
        if (im.tex) im.show = 1;
        im.dim = focus && im.brand !== focus ? 1 : 0;
      }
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

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += (BASE + v) * dt;
      v *= Math.exp(-dt * 1.6); // Schwung klingt ab
      if (Math.abs(v) < 0.003) v = 0;
      // weiche Übergänge: Einblenden nach dem Laden, Zurücknehmen des anderen Büros
      for (const im of tex) {
        if (im.tex && im.show < 1) im.show = Math.min(1, im.show + dt / 1.2);
        const want = focus && im.brand !== focus ? 1 : 0;
        im.dim += (want - im.dim) * Math.min(1, dt * 6);
      }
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
      if (["ArrowDown", "PageDown", " "].includes(e.key)) push(5);
      else if (["ArrowUp", "PageUp"].includes(e.key)) push(-5);
    };
    const onVisible = () => {
      running = !document.hidden;
      if (running) start();
    };
    const onResize = () => {
      measure();
      if (reduce) still();
      else draw();
    };
    // Büro im Fokus (Maus oder Tastatur auf einem der beiden Links)
    const offs = [...document.querySelectorAll("[data-brand-link]")].map((a) => {
      const on = () => {
        focus = a.dataset.brandLink;
        if (reduce) still();
      };
      const off = () => {
        focus = null;
        if (reduce) still();
      };
      a.addEventListener("pointerenter", on);
      a.addEventListener("pointerleave", off);
      a.addEventListener("focus", on);
      a.addEventListener("blur", off);
      return () => {
        a.removeEventListener("pointerenter", on);
        a.removeEventListener("pointerleave", off);
        a.removeEventListener("focus", on);
        a.removeEventListener("blur", off);
      };
    });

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
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      running = false;
      cancelAnimationFrame(raf);
      offs.forEach((f) => f());
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [items]);

  return <canvas ref={canvas} className="stage" aria-hidden="true" />;
}
