"use client";

import { useEffect, useRef } from "react";
import Wordmark from "@/components/brand/Wordmark";

// Große Wortmarke im Einstieg. Ist sie aus dem Bild gescrollt, erscheint die kleine in der Leiste.
export default function HeroMark() {
  const ref = useRef(null);
  useEffect(() => {
    const h = document.documentElement;
    const io = new IntersectionObserver(([e]) => h.toggleAttribute("data-past-hero", !e.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      h.removeAttribute("data-past-hero");
    };
  }, []);
  return (
    <div ref={ref} data-intro-mark="">
      <Wordmark title="Architekturgarage" />
    </div>
  );
}
