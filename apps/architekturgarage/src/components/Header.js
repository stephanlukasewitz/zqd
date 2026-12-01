"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { useLang } from "@/i18n/LangProvider";
import { localize, locales, parsePath, switchLocale } from "@/i18n/config";
import styles from "./Header.module.css";

// Eine Leiste, immer gleich: Oben liegt sie fest unter der Seite, die sich beim Scrollen darüber
// schiebt. Beim Hochscrollen gleitet genau diese Leiste von oben wieder herein.
export default function Header({ nav }) {
  const { lang, ui } = useLang();
  const publicPath = usePathname();
  const path = parsePath(publicPath).path;
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  // top: liegt unter der Seite · away: über der Seite, aber oben herausgeschoben · shown: hereingeglitten
  const [state, setState] = useState("top");
  const [instant, setInstant] = useState(true);

  if (open && openedAt !== path) setOpen(false);

  useEffect(() => {
    // Eine Leiste, zwei Lagen – die Wechsel passieren nur dort, wo man sie nicht sieht:
    // „top“ → „away“ erst, wenn die Seite die Leiste schon verdeckt (ohne Animation);
    // „shown“ → „top“ erst ganz oben (Scroll 0), wo beide Lagen identisch aussehen.
    let last = window.scrollY;
    let st = "top";
    const set = (next, instant = false) => {
      if (next === st) return;
      st = next;
      setInstant(instant);
      setState(next);
    };
    if (window.scrollY > 82) set("away", true);
    const on = () => {
      const y = window.scrollY;
      if (y <= 0) set("top", true);
      else if (y > last + 2) {
        if (st === "top") {
          if (y > 82) set("away", true);
        } else set("away");
      } else if (y < last - 2 && st !== "top") set("shown");
      last = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.documentElement.setAttribute("data-lock", "");
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.removeAttribute("data-lock");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const other = locales.find((l) => l !== lang);
  const links = (
    <>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={localize(item.href, lang)}
            className={styles.link}
            aria-current={path === item.href || path.startsWith(`${item.href}/`) ? "page" : undefined}
          >
            {item.label}
          </Link>
        </li>
      ))}
      <li>
        {/* Sprachwechsel lädt die Seite neu, damit <html lang> stimmt */}
        <a
          href={switchLocale(publicPath, other)}
          hrefLang={other}
          lang={other}
          className={`${styles.link} ${styles.lang}`}
          data-no-transition=""
        >
          {other.toUpperCase()}
        </a>
      </li>
    </>
  );
  const toggle = (
    <button
      type="button"
      className={styles.toggle}
      aria-expanded={open}
      aria-controls="menue"
      onClick={() => {
        setOpenedAt(path);
        setOpen((o) => !o);
      }}
    >
      {open ? ui.close : ui.menu}
      <span className={styles.bars} aria-hidden="true" />
    </button>
  );

  return (
    <>
      <header
        className={styles.header}
        data-state={state}
        data-instant={instant || undefined}
        data-home={path === "/" || undefined}
      >
        <Link href={localize("/", lang)} className={styles.logo} aria-label={ui.homeLink}>
          <Wordmark title="" aria-hidden="true" />
        </Link>
        <nav aria-label={ui.menu} className={styles.nav}>
          <ul className={styles.links}>{links}</ul>
          {toggle}
        </nav>
      </header>

      {/* Menü mobil */}
      <div id="menue" data-lenis-prevent="" className={styles.sheet} data-open={open || undefined} inert={!open}>
        <ul>{links}</ul>
      </div>
    </>
  );
}
