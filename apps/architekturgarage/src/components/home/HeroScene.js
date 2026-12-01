"use client";

import { useEffect, useRef } from "react";
import { BOX, BOX_T, WORD, WORD_T } from "@/components/brand/paths";
import styles from "./HeroScene.module.css";

// Einstieg nach dem Prinzip von PaperDrops: Der schwarze Kasten hinter „GARAGE“ löst sich
// beim Scrollen aus dem Logo, wächst und wird zur schwarzen Projekt-Sektion. „GARAGE“ bleibt
// als schwarze Schrift stehen, die Wortmarke wandert nach oben an den Platz in der Leiste.
const BOX_X = 1171 / 1886;
const BOX_W = 715 / 1886;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

export default function HeroScene({ lines, latest, teaser, children }) {
  const scene = useRef(null);
  const logo = useRef(null);
  const black = useRef(null);
  const claim = useRef(null);
  const content = useRef(null);
  const tease = useRef(null);

  useEffect(() => {
    const h = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    h.setAttribute("data-scene", "");
    let raf = 0;
    let geo = null;

    // Lage der Wortmarke ohne Transformation (Start) und ihr Ziel in der Leiste
    const measure = () => {
      const el = logo.current;
      const stage = el.offsetParent;
      const header = document.querySelector("header a");
      const w = el.offsetWidth;
      const hh = (w * 177) / 1886;
      const endW = header ? header.offsetWidth : 244;
      const endH = (endW * 177) / 1886;
      geo = {
        x: el.offsetLeft,
        y: el.offsetTop,
        w,
        h: hh,
        endX: header ? header.offsetLeft : 40,
        endY: (82 - endH) / 2,
        endW,
        vw: stage.clientWidth,
        vh: stage.clientHeight,
      };
    };

    const update = () => {
      raf = 0;
      if (!geo) measure();
      const g = geo;
      const vh = window.innerHeight;
      const grow = vh * 0.85;
      // Szene so lang, dass man nach dem Aufgehen durch alle Projekte scrollen kann
      const extra = Math.max(0, content.current.offsetHeight - (g.vh - 82)) + 72;
      const want = Math.round(vh + grow + extra);
      if (scene.current.offsetHeight !== want) scene.current.style.height = `${want}px`;

      const sc = -scene.current.getBoundingClientRect().top;
      const p = clamp(sc / grow);

      // Wortmarke: nach oben links an den Platz in der Leiste
      const m = ease(clamp(p / 0.75));
      const s = lerp(1, g.endW / g.w, m);
      logo.current.style.transform = `translate(${lerp(0, g.endX - g.x, m)}px, ${lerp(0, g.endY - g.y, m)}px) scale(${s})`;

      // Kasten: aus dem Logo heraus bis auf die Fläche unter der Leiste
      const b = ease(p);
      const x0 = g.x + g.w * BOX_X;
      const top = lerp(g.y, 82, b);
      const left = lerp(x0, 0, b);
      const width = lerp(g.w * BOX_W, g.vw, b);
      const height = lerp(g.h, g.vh - 82, b);
      black.current.style.clipPath = `inset(${top}px ${g.vw - left - width}px ${g.vh - top - height}px ${left}px)`;
      // in der Fläche liegen die Projekte; nach dem Aufgehen scrollt man durch sie
      content.current.style.transform = `translateY(${-Math.min(extra, Math.max(0, sc - grow))}px)`;
      // erst schwarz, dann erscheinen die Projekte im wachsenden Kasten
      content.current.style.opacity = clamp((p - 0.12) / 0.18);

      // Übergabe: Kasten mit weißem „GARAGE“ → schwarze Fläche + schwarzes „GARAGE“;
      // sobald der Kasten das Logo verlassen hat, ist das Logo wieder vollständig
      const f = clamp(p / 0.012);
      black.current.style.opacity = f;
      const box = Math.max(1 - f, clamp((p - 0.22) / 0.12));
      logo.current.style.setProperty("--box", box);
      logo.current.style.setProperty("--letters", 1 - box);
      claim.current.style.opacity = 1 - clamp(p / 0.35);
      tease.current.style.opacity = 1 - clamp(p / 0.3);
    };

    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      logo.current.style.transform = "";
      geo = null;
      on();
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      h.removeAttribute("data-scene");
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={scene} className={styles.scene}>
      <div className={styles.stage}>
        <div ref={logo} className={styles.logo}>
          <svg viewBox="0 0 1886 177" role="img" aria-label="Architekturgarage">
            <defs>
              <mask id="ag-garage" maskUnits="userSpaceOnUse" x="1171" y="0" width="715" height="177">
                <rect x="1171" y="0" width="715" height="177" fill="#fff" />
                <g transform="translate(1171 0) scale(0.25)">
                  <g transform={BOX_T} fill="#000">
                    {BOX.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </g>
                </g>
              </mask>
            </defs>
            <g transform="scale(0.25)">
              <g transform={WORD_T}>
                {WORD.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
            </g>
            {/* „GARAGE“ als schwarze Schrift (bleibt stehen, wenn der Kasten geht) */}
            <rect x="1171" y="0" width="715" height="177" mask="url(#ag-garage)" className={styles.letters} />
            {/* Originalkasten mit weißer Schrift */}
            <g transform="translate(1171 0) scale(0.25)" className={styles.box}>
              <g transform={BOX_T}>
                {BOX.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
            </g>
          </svg>
        </div>

        <h1 ref={claim} className={styles.claim}>
          {lines.map((l, i) => (
            <span key={i} data-rise="" className={i === lines.length - 1 ? styles.grey : undefined}>
              <span style={{ "--l": i }}>{l}</span>
            </span>
          ))}
        </h1>

        {/* schon im ersten Bildschirm: drei Projekte */}
        <div ref={tease} className={styles.teaser}>
          {teaser}
        </div>

        {/* der wachsende Kasten */}
        <div ref={black} className={styles.black}>
          <div ref={content} className={styles.content}>
            <div className={styles.marquee} aria-hidden="true">
              <div>
                {Array.from({ length: 8 }, (_, i) => (
                  <span key={i}>{latest} ·&nbsp;</span>
                ))}
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
