"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// Seitenübergang über die View-Transitions-API, ausgelöst bei jedem internen Link
// (ohne data-no-transition). Die Momentaufnahmen umfassen nur das Fenster: Die alte
// Seite rückt hoch, die neue wird darüber aufgedeckt (siehe globals.css).
export default function TransitionProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const waiting = useRef(null);
  const busy = useRef(false);

  // Neue Seite ist da
  useEffect(() => {
    waiting.current?.();
    waiting.current = null;
  }, [pathname]);

  useEffect(() => {
    const h = document.documentElement;

    const imagesReady = (ms) => {
      const imgs = [...document.querySelectorAll("main img")].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0 && !img.complete;
      });
      const all = Promise.all(imgs.map((img) => img.decode().catch(() => {})));
      return Promise.race([all, new Promise((r) => setTimeout(r, ms))]);
    };

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download") || a.hasAttribute("data-no-transition")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname) return; // Anker und gleiche Seite: normal
      e.preventDefault();
      if (busy.current) return;
      const href = url.pathname + url.search + url.hash;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduce) {
        router.push(href);
        return;
      }
      busy.current = true;
      h.setAttribute("data-pt", "");
      const vt = document.startViewTransition(async () => {
        await new Promise((resolve) => {
          waiting.current = resolve;
          router.push(href);
          setTimeout(resolve, 4000);
        });
        window.scrollTo(0, 0);
        h.setAttribute("data-enter", "");
        await imagesReady(900);
      });
      vt.finished.finally(() => {
        h.removeAttribute("data-pt");
        busy.current = false;
        setTimeout(() => h.removeAttribute("data-enter"), 1800);
      });
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return children;
}
