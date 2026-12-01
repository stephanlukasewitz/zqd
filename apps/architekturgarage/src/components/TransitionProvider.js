"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// Seitenwechsel als schwarzer Vorhang (das Kästchen aus dem Logo, bildschirmgroß):
// Er fährt von unten herein, darin steigt der Name der Zielseite auf; darunter wird die
// Seite gewechselt. Ist sie fertig (inkl. sichtbarer Bilder), fährt der Vorhang nach oben weg.
// Animiert wird nur dieses eine Element – deshalb flüssig.
const IN = 650;
const OUT = 750;
const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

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

    const run = async (href, label) => {
      busy.current = true;
      const curtain = document.createElement("div");
      curtain.className = "curtain";
      curtain.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      text.textContent = label;
      curtain.appendChild(text);
      document.body.appendChild(curtain);
      h.setAttribute("data-pt", "");

      // 1. Vorhang herein, Name steigt auf
      router.prefetch(href);
      const cover = curtain.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], {
        duration: IN,
        easing: EASE,
        fill: "forwards",
      });
      text.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], {
        duration: IN + 150,
        delay: 150,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "both",
      });
      await cover.finished;
      // erst jetzt – alte Seite ist verdeckt – wird gewechselt
      await new Promise((resolve) => {
        ready.current = resolve;
        router.push(href, { scroll: false });
        setTimeout(resolve, 4000);
      });

      // 2. neue Seite oben, Bilder bereit
      if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      await imagesReady(800);
      h.setAttribute("data-enter", "");

      // 3. Vorhang nach oben weg
      const away = curtain.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], {
        duration: OUT,
        easing: EASE,
        fill: "forwards",
      });
      text.animate([{ transform: "translateY(0)" }, { transform: "translateY(-60%)", opacity: 0 }], {
        duration: OUT * 0.7,
        easing: EASE,
        fill: "forwards",
      });
      await away.finished.catch(() => {});
      curtain.remove();
      h.removeAttribute("data-pt");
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
      const label =
        a.querySelector("[data-title]")?.textContent ||
        a.textContent.replace(/[→↗]/g, "").trim() ||
        "Architekturgarage";
      run(href, label);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return children;
}
