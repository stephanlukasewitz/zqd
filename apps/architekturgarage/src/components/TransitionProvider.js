"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// Seitenwechsel, ruhig: Die alte Seite blendet kurz aus und rückt ein Stück nach oben,
// die neue blendet weich ein und gleitet von unten in Position; die Überschrift steigt
// zeilenweise auf. Die Leiste bleibt unverändert stehen.
const OUT = 300;
const IN = 700;
const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";

export default function TransitionProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const ready = useRef(null);
  const busy = useRef(false);

  useEffect(() => {
    ready.current?.();
    ready.current = null;
  }, [pathname]);

  useEffect(() => {
    const h = document.documentElement;

    const imagesReady = (ms) => {
      const imgs = [...document.querySelectorAll("main img")].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0 && !img.complete;
      });
      return Promise.race([
        Promise.all(imgs.map((img) => img.decode().catch(() => {}))),
        new Promise((r) => setTimeout(r, ms)),
      ]);
    };

    const run = async (href) => {
      busy.current = true;
      const page = document.querySelector(".sheet");
      // Text-Animationen der neuen Seite warten, bis sie sichtbar wird
      h.setAttribute("data-hold", "");
      router.prefetch(href);

      // 1. alte Seite aus
      await page
        .animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "translateY(-24px)" },
          ],
          {
            duration: OUT,
            easing: "cubic-bezier(0.4, 0, 1, 1)",
            fill: "forwards",
          },
        )
        .finished.catch(() => {});

      // 2. wechseln, nach oben, sichtbare Bilder abwarten
      await new Promise((resolve) => {
        ready.current = resolve;
        router.push(href, { scroll: false });
        setTimeout(resolve, 4000);
      });
      if (window.__lenis)
        window.__lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      await imagesReady(600);

      // 3. neue Seite ein – Texte starten genau jetzt
      page.getAnimations().forEach((a) => a.cancel());
      h.removeAttribute("data-hold");
      await page
        .animate(
          [
            { opacity: 0, transform: "translateY(32px)" },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: IN,
            easing: EXPO,
          },
        )
        .finished.catch(() => {});
      busy.current = false;
    };

    const safeRun = (href) =>
      run(href).catch(() => {
        // im Fehlerfall nichts angehalten oder ausgeblendet lassen
        h.removeAttribute("data-hold");
        document
          .querySelector(".sheet")
          ?.getAnimations()
          .forEach((a) => a.cancel());
        busy.current = false;
        router.push(href);
      });

    const onClick = (e) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = e.target.closest("a[href]");
      if (
        !a ||
        a.target ||
        a.hasAttribute("download") ||
        a.hasAttribute("data-no-transition")
      )
        return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/"))
        return;
      e.preventDefault();
      // Link auf die Seite, auf der man schon ist (z. B. „Kontakt & Anfahrt“ in der
      // Bottom Bar auf der Kontaktseite): einfach weich nach oben scrollen.
      if (url.pathname === location.pathname && !url.hash) {
        const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (window.__lenis)
          window.__lenis.scrollTo(0, {
            duration: smooth ? 1.6 : 0,
            immediate: !smooth,
            force: true,
          });
        else window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
        return;
      }
      if (url.pathname === location.pathname) {
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      if (busy.current) return;
      const href = url.pathname + url.search + url.hash;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      safeRun(href);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return children;
}
