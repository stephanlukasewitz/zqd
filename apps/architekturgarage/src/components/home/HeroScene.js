"use client";

import { useEffect, useRef } from "react";
import { BOX, BOX_T, WORD, WORD_T } from "@/components/brand/paths";
import styles from "./HeroScene.module.css";

// Einstieg nach dem Prinzip von PaperDrops – ohne Pinnen, die Seite scrollt normal weiter:
// Der schwarze Kasten hinter „GARAGE“ löst sich aus dem Logo und wächst, an die Scrollposition
// gekoppelt, bis er die Projekt-Sektion ausfüllt. „GARAGE“ bleibt als schwarze Schrift stehen.
const BOX_X = 1171 / 1886;
const BOX_W = 715 / 1886;

// sanfte Kurve ohne steilen Mittelteil
const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const clamp = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

export default function HeroScene({ lines, latest, teaser, children }) {
  const wrap = useRef(null);
  const logo = useRef(null);
  const black = useRef(null);
  const work = useRef(null);
  const claim = useRef(null);
  const tease = useRef(null);

  useEffect(() => {
    const h = document.documentElement;
    // solange die große Wortmarke sichtbar ist, zeigt die Leiste keine zweite
    const io = new IntersectionObserver(([e]) => h.toggleAttribute("data-hero-logo", e.isIntersecting), {
      rootMargin: "-82px 0px 0px 0px",
    });
    io.observe(logo.current);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let cur = null; // geglätteter Fortschritt (gleitet dem Scrollen hinterher)

    const update = () => {
      raf = 0;
      const W = wrap.current;
      const L = logo.current;
      const S = work.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const wrapTop = W.getBoundingClientRect().top + scrollY;
      const lw = L.offsetWidth;
      const lh = (lw * 177) / 1886;
      // Kasten im Logo, in Bildschirmkoordinaten bei Scroll 0
      const from = { x: L.offsetLeft + lw * BOX_X, y: wrapTop + L.offsetTop, w: lw * BOX_W, h: lh };
      // voll aufgezogen, kurz bevor die Projekte unten hereinkommen
      const dist = Math.max(1, wrapTop + S.offsetTop - 82 + vh * 0.6);
      const target = reduce ? 1 : clamp(scrollY / dist);
      cur = cur === null ? target : cur + (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      else raf = requestAnimationFrame(update);
      const p = cur;
      const e = ease(p);

      // Kasten fest am Bildschirm – hängt nur vom (geglätteten) Fortschritt ab, nicht vom Scrollen
      const x = lerp(from.x, 0, e);
      const y = lerp(from.y, 0, e);
      const w = lerp(from.w, vw, e);
      const h = lerp(from.h, vh, e);
      const full = p >= 0.999;
      black.current.style.clipPath = `inset(${y}px ${vw - x - w}px ${vh - y - h}px ${x}px)`;
      black.current.style.visibility = full ? "hidden" : "visible";
      // voll aufgezogen: die schwarze Sektion übernimmt
      S.toggleAttribute("data-full", full);

      // Übergabe: Kasten mit weißem „GARAGE“ → schwarze Fläche + schwarzes „GARAGE“
      const f = reduce ? 1 : clamp(p / 0.02);
      black.current.style.opacity = f;
      L.style.setProperty("--box", 1 - f);
      L.style.setProperty("--letters", f);
      claim.current.style.opacity = 1 - clamp((p - 0.1) / 0.4);
      tease.current.style.opacity = 1 - clamp((p - 0.05) / 0.35);
    };

    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    const ro = new ResizeObserver(on);
    ro.observe(wrap.current);
    return () => {
      io.disconnect();
      ro.disconnect();
      h.removeAttribute("data-hero-logo");
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={wrap} className={styles.wrap}>
      {/* der wachsende Kasten */}
      <div ref={black} className={styles.black} aria-hidden="true" />

      <section className={styles.intro}>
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
            <rect x="1171" y="0" width="715" height="177" mask="url(#ag-garage)" className={styles.letters} />
            <g transform="translate(1171 0) scale(0.25)" className={styles.box}>
              <g transform={BOX_T}>
                {BOX.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
            </g>
          </svg>
        </div>

        <div className={styles.bottom}>
          <h1 ref={claim} className={styles.claim}>
            {lines.map((l, i) => (
              <span key={i} data-rise="" className={i === lines.length - 1 ? styles.grey : undefined}>
                <span style={{ "--l": i }}>{l}</span>
              </span>
            ))}
          </h1>
          <div ref={tease} className={styles.teaser}>
            {teaser}
          </div>
        </div>
      </section>

      <section ref={work} className={styles.work} aria-label={latest}>
        <div className={styles.marquee} aria-hidden="true">
          <div>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>{latest} ·&nbsp;</span>
            ))}
          </div>
        </div>
        {children}
      </section>
    </div>
  );
}
