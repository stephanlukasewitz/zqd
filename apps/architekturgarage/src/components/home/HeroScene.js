"use client";

import { useEffect, useRef } from "react";
import { BOX, BOX_T, WORD, WORD_T } from "@/components/brand/paths";
import styles from "./HeroScene.module.css";

// Einstieg nach dem Prinzip von PaperDrops: Der schwarze Kasten hinter „GARAGE“ löst sich
// beim Scrollen aus dem Logo und wächst zum Fenster auf die Projekt-Sektion, bis er sie ganz
// ausfüllt. „GARAGE“ bleibt als schwarze Schrift stehen.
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

    // Wie PaperDrops: Der Kasten ist ein Fenster auf die normal scrollende Projekt-Sektion.
    // Er wächst zuerst nach unten (hoher Block), dann in die Breite; seine Oberkante bleibt
    // lange am Bildschirm stehen und kommt erst mit voller Breite oben an.
    const update = () => {
      const W = wrap.current;
      const L = logo.current;
      const S = work.current;
      if (!W) return;
      const vw = W.clientWidth;
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const wrapTop = W.getBoundingClientRect().top + sy;
      const lw = L.offsetWidth;
      const lh = (lw * 177) / 1886;
      const box = { x: L.offsetLeft + lw * BOX_X, y: L.offsetTop, w: lw * BOX_W, h: lh };
      const dist = Math.max(1, wrapTop + S.offsetTop - 82 + vh * 0.25);
      const p = reduce ? 1 : clamp(sy / dist);

      let r;
      if (p >= 1) {
        // übergeben: die ganze Sektion
        r = { x: 0, y: S.offsetTop, w: vw, h: S.offsetHeight };
      } else {
        const eh = 1 - Math.pow(1 - p, 2.2); // Höhe wächst zuerst
        const ew = ease(Math.pow(p, 1.35)); // Breite folgt später
        const et = Math.pow(p, 2.4); // Oberkante bleibt lange stehen
        const startTop = wrapTop + box.y; // am Bildschirm bei Scroll 0
        const topV = lerp(startTop, 0, et);
        const bottomV = lerp(startTop + box.h, vh, eh);
        const y = topV + sy - wrapTop;
        r = {
          x: lerp(box.x, 0, ew),
          y,
          w: lerp(box.w, vw, ew),
          h: Math.max(box.h, bottomV - topV),
        };
      }
      const right = Math.max(0, vw - r.x - r.w);
      black.current.style.clipPath = `inset(${r.y}px ${right}px ${Math.max(0, W.offsetHeight - r.y - r.h)}px ${r.x}px)`;
      // Projekte nur im Fenster sichtbar (gleiche Kanten, Koordinaten der Sektion)
      const t = Math.max(0, r.y - S.offsetTop);
      const bt = Math.max(0, S.offsetTop + S.offsetHeight - r.y - r.h);
      S.style.clipPath = `inset(${t}px ${right}px ${bt}px ${r.x}px)`;

      // Übergabe: Kasten mit weißem „GARAGE“ → schwarzes Fenster + schwarzes „GARAGE“
      const f = reduce ? 1 : clamp(p / 0.02);
      black.current.style.opacity = f;
      L.style.setProperty("--box", 1 - f);
      L.style.setProperty("--letters", f);
      claim.current.style.opacity = 1 - clamp((p - 0.1) / 0.4);
      tease.current.style.opacity = 1 - clamp((p - 0.05) / 0.35);
    };

    // mit Lenis im selben Bild wie die Scrollposition, sonst über das native Scroll-Ereignis
    let raf = 0;
    const onNative = () => {
      if (window.__lenis) return;
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          update();
        });
    };
    update();
    window.addEventListener("ag:scroll", update);
    window.addEventListener("scroll", onNative, { passive: true });
    window.addEventListener("resize", update);
    const ro = new ResizeObserver(update);
    ro.observe(wrap.current);
    return () => {
      io.disconnect();
      ro.disconnect();
      h.removeAttribute("data-hero-logo");
      window.removeEventListener("ag:scroll", update);
      window.removeEventListener("scroll", onNative);
      window.removeEventListener("resize", update);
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
