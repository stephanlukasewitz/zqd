"use client";

import { useEffect } from "react";

// Bottom Bar: liegt fest unter der Seite und wird am Seitenende freigegeben.
// Blendet ihn aus, solange er vollständig verdeckt ist.
export default function FooterMotion() {
  useEffect(() => {
    const footer = document.getElementById("site-footer");
    const sheet = document.querySelector(".sheet");
    if (!footer || !sheet) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - sheet.getBoundingClientRect().bottom) / footer.offsetHeight));
      footer.toggleAttribute("data-off", p <= 0);
      footer.style.setProperty("--fp", p.toFixed(3));
      document.documentElement.toggleAttribute("data-foot", p > 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = new ResizeObserver(onScroll);
    ro.observe(sheet);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
