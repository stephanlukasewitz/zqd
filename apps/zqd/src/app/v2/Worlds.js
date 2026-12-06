"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./v2.module.css";
import ArrowUpRight from "../ArrowUpRight";

// „Zwei Welten“: links Zooquariumdesign, rechts Architekturgarage – jede Hälfte vollflächig mit
// Projektbildern. Die Hälfte unter der Maus wächst (die Trennlinie folgt weich), das Logo sitzt
// auf der Trennlinie. Die Seite scrollt nicht: Mausrad, Wischen und Pfeiltasten blättern die
// Bilder beider Hälften gegenläufig weiter; ohne Eingabe wechselt das Bild alle paar Sekunden.
const HOLD = 6500; // ms bis zum automatischen Wechsel
const DUR = 1300; // ms Bildwechsel
const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

function Panel({ side, href, name, logo, list, index, dir }) {
  const refs = useRef([]);
  const prev = useRef(index);

  useEffect(() => {
    const from = prev.current;
    if (from === index) return;
    prev.current = index;
    const out = refs.current[from];
    const inn = refs.current[index];
    if (!inn || !out) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Links schiebt sich das neue Bild von unten herein, rechts von oben (bei „zurück“ umgekehrt)
    const up = (side === "left") === dir > 0;
    refs.current.forEach((el, i) => {
      if (!el) return;
      el.style.zIndex = i === index ? 2 : i === from ? 1 : 0;
      el.style.visibility = i === index || i === from ? "visible" : "hidden";
    });
    if (reduce) return;
    const hidden = up ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)";
    inn.animate([{ clipPath: hidden }, { clipPath: "inset(0 0 0 0)" }], { duration: DUR, easing: EASE });
    inn.firstElementChild.animate(
      [{ transform: `translateY(${up ? 14 : -14}%) scale(1.12)` }, { transform: "translateY(0) scale(1)" }],
      { duration: DUR, easing: EASE },
    );
    out.firstElementChild.animate(
      [{ transform: "translateY(0) scale(1)" }, { transform: `translateY(${up ? -10 : 10}%) scale(1.04)` }],
      { duration: DUR, easing: EASE },
    );
  }, [index, dir, side]);

  const cur = list[index];
  return (
    <a className={styles.panel} data-side={side} href={href}>
      {list.map((s, i) => (
        <span
          key={s.src}
          ref={(el) => (refs.current[i] = el)}
          className={styles.slide}
          style={{ zIndex: i === 0 ? 2 : 0, visibility: i === 0 ? "visible" : "hidden" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt="" width={s.w} height={s.h} loading={i < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />
        </span>
      ))}
      <span className={styles.shade} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.name}>
          <span className={styles.word}>{name}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.mark} src={logo.src} alt={name} width={logo.w} height={logo.h} data-invert={logo.invert || undefined} />
          <ArrowUpRight className={styles.arrow} size="0.9em" />
        </span>
      </span>
      <span className={styles.caption} aria-hidden="true">
        <span key={cur.src} className={styles.captionIn}>
          <span>{String(index + 1).padStart(2, "0")}</span> {cur.title}
          {cur.place ? `, ${cur.place}` : ""}
        </span>
      </span>
    </a>
  );
}

export default function Worlds({ slides, links, contact }) {
  const root = useRef(null);
  const [step, setStep] = useState({ i: 0, dir: 1 });

  // Blättern (Mausrad, Wischen, Tasten) und automatischer Wechsel
  useEffect(() => {
    let lock = 0;
    let timer = 0;
    const go = (dir) => {
      const now = performance.now();
      if (now < lock) return;
      lock = now + DUR * 0.85;
      setStep((s) => ({ i: s.i + dir, dir }));
      schedule();
    };
    const modal = () => document.documentElement.hasAttribute("data-modal"); // Impressum/Datenschutz offen
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => (document.hidden || modal() ? schedule() : go(1)), HOLD);
    };
    const onWheel = (e) => {
      if (modal()) return;
      e.preventDefault();
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(d) > 6) go(d > 0 ? 1 : -1);
    };
    let start = null;
    const onTouchStart = (e) => (start = e.touches[0].clientY);
    const onTouchMove = (e) => {
      if (modal()) return;
      if (e.cancelable) e.preventDefault();
      if (start == null) return;
      const d = start - e.touches[0].clientY;
      if (Math.abs(d) > 36) {
        go(d > 0 ? 1 : -1);
        start = null;
      }
    };
    const onKey = (e) => {
      if (modal()) return;
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) go(1);
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) go(-1);
    };
    const onVisible = () => !document.hidden && schedule();
    schedule();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Trennlinie folgt der Maus: die Hälfte unter dem Zeiger wächst
  useEffect(() => {
    const el = root.current;
    if (!el || !window.matchMedia("(hover: hover) and (min-width: 761px)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let target = 50;
    let cur = 50;
    let raf = 0;
    const tick = () => {
      cur += (target - cur) * 0.07;
      if (Math.abs(target - cur) < 0.02) cur = target;
      el.style.setProperty("--split", `${cur.toFixed(3)}%`);
      raf = cur === target ? 0 : requestAnimationFrame(tick);
    };
    const aim = (v) => {
      target = v;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => aim(50 + (0.5 - e.clientX / window.innerWidth) * 26);
    const onLeave = () => aim(50);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const mod = (n, m) => ((n % m) + m) % m;
  return (
    <div ref={root} className={styles.page}>
      <Panel
        side="left"
        href={links.zooquariumdesign}
        name="Zooquariumdesign"
        logo={{ src: "/brands/zooquariumdesign-light.svg", w: 1408, h: 114 }}
        list={slides.zoo}
        index={mod(step.i, slides.zoo.length)}
        dir={step.dir}
      />
      <Panel
        side="right"
        href={links.architekturgarage}
        name="Architekturgarage"
        logo={{ src: "/brands/architekturgarage.svg", w: 1886, h: 177, invert: true }}
        list={slides.ag}
        index={mod(step.i, slides.ag.length)}
        dir={step.dir}
      />

      <h1 className={styles.logo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/zqd-mark-light.svg" alt="ZQD GmbH" width="352" height="360" />
      </h1>

      <footer className={styles.foot}>
        <span>
          {contact.legal} · {contact.street}, {contact.city}
        </span>
        <nav aria-label="Rechtliches">
          <a href="#impressum" data-legal="impressum">
            Impressum
          </a>
          <a href="#datenschutz" data-legal="datenschutz">
            Datenschutz
          </a>
        </nav>
      </footer>
    </div>
  );
}
