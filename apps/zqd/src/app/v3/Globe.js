"use client";

import { useEffect, useRef } from "react";

// Bilderkugel (WebGL): Die Projektbilder beider Büros liegen als gewölbte Kacheln in sieben Ringen
// um eine Kugel. Die Ringe drehen sich langsam gegeneinander. Die Seite selbst scrollt nicht –
// Mausrad, Wischen und Pfeiltasten beschleunigen die Drehung, dabei heben die Kacheln kurz nach
// außen ab und die Kugel öffnet sich. Die Kugel neigt sich leicht zur Maus.
const BASE = 0.045; // Grundtempo (Radiant pro Sekunde)
const SX = 8; // Unterteilungen je Kachel (Länge)
const SY = 6; // Unterteilungen je Kachel (Breite)
const DEG = Math.PI / 180;
// Ringe: Breitengrad der Mitte, Anzahl Kacheln, Drehrichtung/-tempo
const BAND = 25 * DEG;
const ROWS = [
  { lat: 75, count: 5, spin: 0.9 },
  { lat: 50, count: 8, spin: -0.7 },
  { lat: 25, count: 11, spin: 1.15 },
  { lat: 0, count: 12, spin: -1 },
  { lat: -25, count: 11, spin: 0.85 },
  { lat: -50, count: 8, spin: -1.3 },
  { lat: -75, count: 5, spin: 0.6 },
];

const VERT = `
attribute vec2 a; // 0…1 über die Kachel (x: Länge, y: Breite von unten nach oben)
uniform mat4 uProj;
uniform mat4 uModel;
uniform float uDist;    // Abstand der Kugelmitte zur Kamera
uniform float uR;       // Radius
uniform float uLon0;    // Länge der linken Kante (inkl. Drehung)
uniform float uDLon;    // Länge einer Kachel
uniform float uLat0;    // Breite der unteren Kante
uniform float uDLat;    // Höhe einer Kachel
uniform float uGap;     // Fuge in Bogenmaß (am Äquator)
uniform float uLift;    // 0 = geschlossen, 1 = geöffnet
uniform float uSeed;    // Zufallswert je Kachel
uniform float uAspect;  // Seitenverhältnis des Fotos (B/H)
varying vec2 vUv;
varying float vDepth;
void main() {
  float latC = uLat0 + uDLat * 0.5;
  // geöffnet: Kachel wird etwas kleiner und rückt nach außen
  float shrink = uLift * (0.16 + 0.2 * uSeed);
  vec2 b = (a - 0.5) * (1.0 - shrink) + 0.5;
  float gLon = uGap / max(cos(latC), 0.2);
  float lon = uLon0 + mix(gLon, uDLon - gLon, b.x);
  float lat = uLat0 + mix(uGap, uDLat - uGap, b.y);
  float r = uR * (1.0 + uLift * (0.1 + 0.3 * uSeed));
  vec3 p = r * vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
  vec4 world = uModel * vec4(p, 1.0);
  vDepth = clamp((world.z + uDist) / r * 0.5 + 0.5, 0.0, 1.0);
  gl_Position = uProj * world;
  // Foto füllt die Kachel (beschnitten, nicht verzerrt)
  float box = cos(latC) * uDLon / uDLat;
  vec2 s = uAspect > box ? vec2(box / uAspect, 1.0) : vec2(1.0, uAspect / box);
  vUv = (vec2(a.x, 1.0 - a.y) - 0.5) * s + 0.5;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uShow; // Einblenden nach dem Laden
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  // Tiefe: vorne klar, die Rückseite der Kugel ins Weiß zurückgenommen
  float keep = (0.1 + 0.9 * vDepth * vDepth) * uShow;
  gl_FragColor = vec4(mix(vec3(1.0), c, keep), 1.0);
}`;

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  // prettier-ignore
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
// 4×4-Matrizen spaltenweise: a · b
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
// prettier-ignore
const rotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
// prettier-ignore
const rotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
// prettier-ignore
const rotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
// prettier-ignore
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

export default function Globe({ items }) {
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
    const names = ["uProj", "uModel", "uDist", "uR", "uLon0", "uDLon", "uLat0", "uDLat", "uGap", "uLift", "uSeed", "uAspect", "uTex", "uShow"];
    const U = Object.fromEntries(names.map((k) => [k, gl.getUniformLocation(prog, k)]));

    // ---- eine Kachel = Gitter aus SX × SY Vierecken (folgt der Kugelwölbung)
    const verts = [];
    for (let y = 0; y < SY; y++)
      for (let x = 0; x < SX; x++) {
        const x0 = x / SX;
        const x1 = (x + 1) / SX;
        const y0 = y / SY;
        const y1 = (y + 1) / SY;
        verts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(1, 1, 1, 1);
    gl.uniform1i(U.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);

    // ---- Kacheln: Ring, Platz im Ring, Foto, Zufallswert
    const tiles = [];
    ROWS.forEach((row, k) => {
      for (let i = 0; i < row.count; i++) {
        const id = tiles.length;
        // Fotos so verteilen, dass Nachbarn (auch übereinander) verschieden sind
        tiles.push({ row: k, i, img: (id * 7 + k * 3) % n, seed: (Math.sin(id * 12.9898) * 43758.5453) % 1 });
      }
    });
    tiles.forEach((t) => (t.seed = Math.abs(t.seed)));

    // ---- Maße und Kamera
    const g = { R: 1, dist: 1500, offsetY: 0, narrow: false };
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      g.narrow = w < 760;
      g.R = g.narrow ? Math.min(w * 0.36, h * 0.2) : Math.min(w * 0.19, h * 0.33, 320);
      g.dist = g.narrow ? 900 : 1500;
      g.offsetY = g.narrow ? h * 0.15 : h * 0.015;
      const fov = 2 * Math.atan(h / 2 / g.dist);
      gl.uniformMatrix4fv(U.uProj, false, perspective(fov, w / h, g.dist - g.R * 3, g.dist + g.R * 3));
      gl.uniform1f(U.uDist, g.dist);
      gl.uniform1f(U.uR, g.R);
      gl.uniform1f(U.uDLat, BAND);
      gl.uniform1f(U.uGap, 2.5 / g.R); // 5 px Fuge
    };

    // ---- Zustand
    let t = 0; // Drehwinkel
    let v = reduce ? 0 : 2.4; // zusätzlicher Schwung (Start: die Kugel dreht sich ein)
    let lift = reduce ? 0 : 1.5; // Öffnung (Start: die Kacheln fliegen zusammen)
    let mx = 0; // Maus −1…1 (geglättet)
    let my = 0;
    let tmx = 0;
    let tmy = 0;
    let last = performance.now();
    let raf = 0;
    let running = true;
    let alive = true;
    const tex = items.map((im) => ({ tex: null, show: 0, aspect: im.w / im.h }));

    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Achse leicht geneigt; die Kugel wendet sich etwas der Maus zu
      const m = mul(move(0, g.offsetY, -g.dist), mul(rotX(10 * DEG + my * 0.14), mul(rotY(mx * 0.3), rotZ(-9 * DEG))));
      gl.uniformMatrix4fv(U.uModel, false, m);
      gl.uniform1f(U.uLift, lift);
      for (const tile of tiles) {
        const im = tex[tile.img];
        if (!im.tex) continue;
        const row = ROWS[tile.row];
        const dLon = (Math.PI * 2) / row.count;
        gl.bindTexture(gl.TEXTURE_2D, im.tex);
        gl.uniform1f(U.uLon0, tile.i * dLon + t * row.spin + tile.row * 0.37);
        gl.uniform1f(U.uDLon, dLon);
        gl.uniform1f(U.uLat0, row.lat * DEG - BAND / 2);
        gl.uniform1f(U.uSeed, tile.seed);
        gl.uniform1f(U.uAspect, im.aspect);
        gl.uniform1f(U.uShow, im.show);
        gl.drawArrays(gl.TRIANGLES, 0, SX * SY * 6);
      }
    };
    // ohne Bewegung (reduzierte Bewegung): einmal zeichnen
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

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += (BASE + v) * dt;
      v *= Math.exp(-dt * 1.5); // Schwung klingt ab
      if (Math.abs(v) < 0.0005) v = 0;
      // Öffnung folgt dem Tempo (weich nachlaufend)
      const want = Math.min(1, Math.abs(v) / 2.2);
      lift += (want - lift) * Math.min(1, dt * (want > lift ? 7 : 2.2));
      mx += (tmx - mx) * Math.min(1, dt * 3);
      my += (tmy - my) * Math.min(1, dt * 3);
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

    // Schwung geben
    const push = (d) => {
      v = Math.max(-5, Math.min(5, v + d));
      if (reduce) {
        t += d * 0.3;
        still();
      }
    };
    const onWheel = (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : 1;
      push((e.deltaY + e.deltaX) * unit * 0.0022);
    };
    let touch = null;
    const onTouchStart = (e) => (touch = [e.touches[0].clientX, e.touches[0].clientY]);
    const onTouchMove = (e) => {
      if (!touch) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      // Wischen nach rechts oder unten dreht vorwärts
      push((x - touch[0] + (y - touch[1])) * 0.011);
      touch = [x, y];
      if (e.cancelable) e.preventDefault(); // die Seite bleibt stehen
    };
    const onTouchEnd = () => (touch = null);
    const onKey = (e) => {
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) push(1.2);
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) push(-1.2);
    };
    const onPointer = (e) => {
      if (e.pointerType === "touch") return;
      tmx = (e.clientX / window.innerWidth) * 2 - 1;
      tmy = (e.clientY / window.innerHeight) * 2 - 1;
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

    measure();
    if (reduce) still();
    cv.setAttribute("data-ready", "");
    start();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [items]);

  return <canvas ref={canvas} className="stage globe" aria-hidden="true" />;
}
