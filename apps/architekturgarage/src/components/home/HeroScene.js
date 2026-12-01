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
      const lw = L.offsetWidth;
      const lh = (lw * 177) / 1886;
      const from = { x: L.offsetLeft + lw * BOX_X, y: L.offsetTop, w: lw * BOX_W, h: lh };
      const to = { x: 0, y: S.offsetTop, w: W.clientWidth, h: S.offsetHeight };
      // langsam: fertig, wenn der schwarze Vorlauf durchgescrollt ist und die Projekte oben ankommen
      const wrapTop = W.getBoundingClientRect().top + window.scrollY;
      const dist = Math.max(1, wrapTop + S.offsetTop - 82 + window.innerHeight * 0.6);
      const target = reduce ? 1 : clamp(window.scrollY / dist);
      cur = cur === null ? target : cur + (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      else raf = requestAnimationFrame(update);
      const p = cur;
      const e = ease(p);

      // Oberkante am Bildschirm ausgerichtet: sie rückt beim Wachsen nur allmählich nach oben
      // und erreicht den oberen Rand erst, wenn der Kasten volle Breite hat
      const scrollY = window.scrollY;
      const startView = wrapTop + from.y; // Lage des Kastens im Logo bei Scroll 0
      const view = p >= 1 ? to.y + wrapTop - scrollY : lerp(startView, 0, e);
      const y = Math.min(view + scrollY - wrapTop, to.y + to.h - from.h);
      const bottom = lerp(from.y + from.h, to.y + to.h, e);
      const r = {
        x: lerp(from.x, to.x, e),
        y,
        w: lerp(from.w, to.w, e),
        h: Math.max(from.h, bottom - y),
      };
      const right = W.clientWidth - r.x - r.w;
      black.current.style.clipPath = `inset(${r.y}px ${right}px ${W.offsetHeight - r.y - r.h}px ${r.x}px)`;
      // Projekte nur innerhalb des schwarzen Kastens sichtbar (gleiche Kante, eigene Koordinaten)
      const top = Math.max(0, r.y - to.y);
      S.style.clipPath = `inset(${top}px ${right}px ${Math.max(0, to.y + to.h - r.y - r.h)}px ${r.x}px)`;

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
