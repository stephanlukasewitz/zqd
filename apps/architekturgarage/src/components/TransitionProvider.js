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
      router.prefetch(href);

      // 1. alte Seite aus
      await page
        .animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-24px)" }], {
          duration: OUT,
          easing: "cubic-bezier(0.4, 0, 1, 1)",
          fill: "forwards",
        })
        .finished.catch(() => {});

      // 2. wechseln, nach oben, sichtbare Bilder abwarten
      await new Promise((resolve) => {
        ready.current = resolve;
        router.push(href, { scroll: false });
        setTimeout(resolve, 4000);
      });
      if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      await imagesReady(600);
      h.setAttribute("data-enter", "");

      // 3. neue Seite ein
      page.getAnimations().forEach((a) => a.cancel());
      await page
        .animate([{ opacity: 0, transform: "translateY(32px)" }, { opacity: 1, transform: "none" }], {
          duration: IN,
          easing: EXPO,
        })
        .finished.catch(() => {});
      busy.current = false;
      setTimeout(() => h.removeAttribute("data-enter"), 2000);
    };

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download") || a.hasAttribute("data-no-transition")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname) return;
      e.preventDefault();
      if (busy.current) return;
      const href = url.pathname + url.search + url.hash;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      run(href);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return children;
}
