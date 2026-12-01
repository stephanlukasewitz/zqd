"use client";

import { useEffect } from "react";

// Die schwarze Projekt-Sektion wächst beim Scrollen von der Fläche mit Rand auf volle Breite.
export default function DropMotion({ target }) {
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.45)));
      el.style.setProperty("--hp", p.toFixed(4));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [target]);
  return null;
}
