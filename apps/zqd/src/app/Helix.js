"use client";

import { useEffect, useRef } from "react";

// Bilderspirale: Die Projektbilder beider Büros wandern langsam auf einer Helix nach oben.
// Die Seite selbst scrollt nicht – Mausrad, Wischen und Pfeiltasten beschleunigen die Spirale
// (auch rückwärts), danach kommt sie wieder zur Ruhe. Pro Frame wird je Bild nur transform und
// opacity geschrieben.
const BASE = 0.0045; // Grundtempo: Anteil der Strecke pro Sekunde

export default function Helix({ items }) {
  const stage = useRef(null);
  const tiles = useRef([]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = items.length;
    let R = 0;
    let H = 0;
    let turns = 4; // Windungen über die ganze Höhe
    let t = 0; // Lage entlang der Spirale
    let v = reduce ? 0 : 0.5; // zusätzlicher Schwung (Start: die Spirale dreht sich ein)
    let last = performance.now();
    let raf = 0;
    let running = true;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const narrow = w < 760;
      // Karten je Windung: so viele, dass benachbarte Karten fast aneinanderstoßen (ein Band)
      const per = narrow ? 9 : 12;
      turns = n / per;
      R = narrow ? w * 0.3 : Math.min(w * 0.19, h * 0.33, 300);
      H = turns * h * (narrow ? 0.27 : 0.4);
      const chord = 2 * R * Math.sin(Math.PI / per);
      el.style.setProperty("--tile", `${Math.round(chord * 0.94)}px`);
    };

    const place = () => {
      for (let i = 0; i < n; i++) {
        const tile = tiles.current[i];
        if (!tile) continue;
        // s: Lage auf der Spirale 0…1 (unten → oben), läuft endlos um
        let s = (i / n + t) % 1;
        if (s < 0) s += 1;
        const angle = s * turns * 360;
        const y = (0.5 - s) * H;
        // Tiefe: vorne klar, hinten zurückgenommen
        const front = (Math.cos((angle * Math.PI) / 180) + 1) / 2;
        // an beiden Enden weich ein- und ausblenden (dort springen die Bilder um)
        const edge = Math.min(1, s / 0.06, (1 - s) / 0.06);
        tile.style.transform = `translate(-50%, -50%) translateY(${y.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg) translateZ(${R.toFixed(1)}px)`;
        tile.style.opacity = ((0.14 + 0.86 * front * front) * edge).toFixed(3);
      }
    };

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += (BASE + v) * dt;
      // Schwung klingt ab
      v *= Math.exp(-dt * 1.6);
      if (Math.abs(v) < 0.0002) v = 0;
      place();
      if (running && !reduce) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && running && !reduce) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    // Schwung geben: positiv = schneller vorwärts
    const push = (d) => {
      v = Math.max(-1.4, Math.min(1.4, v + d));
      if (reduce) {
        t += d * 0.2;
        place();
      }
    };
    const onWheel = (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : 1;
      push((e.deltaY + e.deltaX) * unit * 0.00045);
    };
    let touchY = null;
    const onTouchStart = (e) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e) => {
      if (touchY == null) return;
      const y = e.touches[0].clientY;
      push((touchY - y) * 0.0022);
      touchY = y;
      // die Seite bleibt stehen (kein Gummiband-Scrollen)
      if (e.cancelable) e.preventDefault();
    };
    const onTouchEnd = () => (touchY = null);
    const onKey = (e) => {
      if (["ArrowDown", "PageDown", " "].includes(e.key)) push(0.25);
      else if (["ArrowUp", "PageUp"].includes(e.key)) push(-0.25);
    };
    const onVisible = () => {
      running = !document.hidden;
      if (running) start();
    };
    const onResize = () => {
      measure();
      place();
    };

    measure();
    place();
    el.setAttribute("data-ready", "");
    start();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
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
    <div ref={stage} className="stage" aria-hidden="true">
      <div className="helix">
        {items.map((im, i) => (
          <div
            key={i}
            ref={(node) => (tiles.current[i] = node)}
            className="tile"
            data-brand={im.brand}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.src} alt="" width={im.w} height={im.h} decoding="async" draggable={false} />
          </div>
        ))}
      </div>
    </div>
  );
}
