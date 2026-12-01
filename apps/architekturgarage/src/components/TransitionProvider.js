"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// Seitenübergang nach „Building Async Page Transitions“ (Codrops, Valentin Mor):
// Beim Klick liegen alte und neue Seite gleichzeitig im DOM. Die alte (als Kopie, fest
// über dem Bildschirm, dahinter Schwarz) rückt hoch, schrumpft und verblasst; die neue
// wird gleichzeitig von unten über Fensterhöhe per clip-path aufgedeckt.
const DURATION = 700;
// Kurve der Demo („pageTransition“: M0,0 C0.38,0.05 0.48,0.58 0.65,0.82 0.82,1 1,1 1,1)
const EASE =
  "linear(0, 0.01, 0.026, 0.051, 0.084, 0.127, 0.182, 0.25, 0.332, 0.427, 0.533, 0.64, 0.739, 0.82, 0.868, 0.907, 0.938, 0.963, 0.981, 0.994, 1)";

export default function TransitionProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const ready = useRef(null);
  const busy = useRef(false);

  // neue Seite ist gerendert
  useEffect(() => {
    ready.current?.();
    ready.current = null;
  }, [pathname]);

  useEffect(() => {
    const h = document.documentElement;

    const run = async (href) => {
      const sheet = document.querySelector(".sheet");
      if (!sheet) return router.push(href);
      busy.current = true;

      // 1. alte Seite als Kopie in einem fensterhohen Rahmen fest über den Bildschirm legen
      const rect = sheet.getBoundingClientRect();
      const stage = document.createElement("div");
      stage.className = "pt-stage";
      stage.setAttribute("aria-hidden", "true");
      const frame = document.createElement("div");
      frame.className = "pt-frame";
      const old = sheet.cloneNode(true);
      old.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      old.style.cssText = `position:absolute;left:0;right:0;top:${rect.top}px;margin:0;`;
      // Leiste gehört zur Seite: ihre Kopie liegt unter der Kopie der Seite (wie auf dem Bildschirm)
      const header = document.querySelector("header");
      if (header) {
        const hc = header.cloneNode(true);
        hc.style.cssText = "position:absolute;inset:0 0 auto;z-index:auto;";
        // auf der Startseite ist die kleine Wortmarke ausgeblendet – in der Kopie auch
        if (h.hasAttribute("data-scene")) hc.querySelector("a")?.style.setProperty("visibility", "hidden");
        frame.appendChild(hc);
      }
      // Footer (liegt unter der Seite) mitnehmen, falls er gerade sichtbar ist
      const foot = document.getElementById("site-footer");
      if (foot && !foot.hasAttribute("data-off")) {
        const f = foot.cloneNode(true);
        f.removeAttribute("id");
        f.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
        frame.appendChild(f);
      }
      frame.appendChild(old);
      stage.appendChild(frame);
      document.body.appendChild(stage);
      sheet.style.clipPath = "inset(100% 0 0 0)";
      if (header) header.style.clipPath = "inset(100% 0 0 0)";
      h.setAttribute("data-pt", "");

      const outAnim = frame.animate(
        [
          { transform: "translateY(0) scale(1)", opacity: 1 },
          { transform: "translateY(-30vh) scale(0.8)", opacity: 0.4 },
        ],
        { duration: DURATION, easing: EASE, fill: "forwards" },
      );

      // 2. neue Seite laden (meist schon vorgeladen) …
      await new Promise((resolve) => {
        ready.current = resolve;
        router.push(href, { scroll: false });
        setTimeout(resolve, 3000);
      });
      window.scrollTo(0, 0);
      h.setAttribute("data-enter", "");

      // … und samt Leiste von unten über Fensterhöhe aufdecken (gemeinsame Kante)
      const vh = window.innerHeight;
      const reveal = (el) => {
        const t = el.getBoundingClientRect().top;
        return el.animate([{ clipPath: `inset(${Math.max(0, vh - t)}px 0 0 0)` }, { clipPath: "inset(0px 0 0 0)" }], {
          duration: DURATION,
          easing: EASE,
        });
      };
      const anims = [reveal(sheet)];
      if (header) anims.push(reveal(header));

      await Promise.all([outAnim.finished, ...anims.map((a) => a.finished)]).catch(() => {});
      sheet.style.clipPath = "";
      if (header) header.style.clipPath = "";
      stage.remove();
      h.removeAttribute("data-pt");
      busy.current = false;
      setTimeout(() => h.removeAttribute("data-enter"), 1800);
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
