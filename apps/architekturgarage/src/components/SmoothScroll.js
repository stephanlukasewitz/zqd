"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

// Weiches Scrollen mit Lenis – auf Desktop und, über syncTouch, auch auf Touch-Geräten, damit
// scroll-gekoppelte Animationen dort nicht zittern. Bei „Bewegung reduzieren“ nativ.
// Scroll-gekoppelte Animationen hängen sich an das Ereignis „ag:scroll“, das im selben Bild
// wie die Scrollposition kommt – dadurch zittert nichts.
export default function SmoothScroll() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      anchors: true,
      // Touch: Lenis führt auch das Wischen, mit natürlichem Nachlauf
      syncTouch: true,
      syncTouchLerp: 0.09,
      touchInertiaMultiplier: 30,
    });
    window.__lenis = lenis;
    lenis.on("scroll", () => window.dispatchEvent(new Event("ag:scroll")));
    // Seite gesperrt (Menü, Projektansicht): Lenis anhalten
    const mo = new MutationObserver(() => {
      if (document.documentElement.hasAttribute("data-lock")) lenis.stop();
      else lenis.start();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lock"] });
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);
  return null;
}
