"use client";

import { useEffect } from "react";

// Setzt html[data-scrolled], sobald die Seite gescrollt ist (feine Linie unter der Leiste).
export default function ScrollState() {
  useEffect(() => {
    const h = document.documentElement;
    const on = () => h.toggleAttribute("data-scrolled", window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return null;
}
