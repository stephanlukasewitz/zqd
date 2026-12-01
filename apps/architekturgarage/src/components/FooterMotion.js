"use client";

import { useEffect } from "react";

// F00: fließender Übergang von Leiste zu Bottom Bar, an die Scrollposition gekoppelt.
// p = Anteil des freigegebenen Footers (0 … 1). Die Wortmarke startet exakt an der
// Position der Wortmarke in der Leiste und endet groß unten im Footer.
export default function FooterMotion() {
  useEffect(() => {
    const footer = document.getElementById("site-footer");
    const mark = document.getElementById("footer-mark");
    const sheet = document.querySelector(".sheet");
    const logo = document.querySelector("header a");
    if (!footer || !mark || !sheet) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start = null;
    let end = null;
    let raf = 0;

    const measure = () => {
      // Endlage: Layout-Box der großen Wortmarke (offset* ignoriert Transformationen)
      end = { x: mark.offsetLeft, y: mark.offsetTop, w: mark.offsetWidth };
      // Startlage: Wortmarke in der Leiste
      start = logo ? { x: logo.offsetLeft, y: logo.offsetTop + (logo.offsetHeight - (logo.offsetWidth * 177) / 1886) / 2, w: logo.offsetWidth } : end;
    };

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - sheet.getBoundingClientRect().bottom) / vh));
      footer.toggleAttribute("data-off", p <= 0);
      document.documentElement.toggleAttribute("data-foot", p > 0);
      footer.style.setProperty("--fp", p.toFixed(4));
      if (reduce || !end) {
        mark.style.transform = "";
        return;
      }
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const s = start.w / end.w + (1 - start.w / end.w) * e;
      const tx = (start.x - end.x) * (1 - e);
      const ty = (start.y - end.y) * (1 - e);
      mark.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onScroll);
    ro.observe(sheet);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
