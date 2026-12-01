"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { useLang } from "@/i18n/LangProvider";
import {
  langNames,
  localize,
  locales,
  parsePath,
  switchLocale,
} from "@/i18n/config";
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
  const [langOpen, setLangOpen] = useState(false);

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

  const links = (
    <>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={localize(item.href, lang)}
            className={styles.link}
            aria-current={
              path === item.href || path.startsWith(`${item.href}/`)
                ? "page"
                : undefined
            }
          >
            {item.label}
          </Link>
        </li>
      ))}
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
        data-lang-open={langOpen || undefined}
      >
        <Link
          href={localize("/", lang)}
          className={styles.logo}
          aria-label={ui.homeLink}
        >
          <Wordmark title="" aria-hidden="true" />
        </Link>
        <nav aria-label={ui.menu} className={styles.nav}>
          <ul className={styles.links}>{links}</ul>
          <LangMenu
            lang={lang}
            label={ui.language}
            publicPath={publicPath}
            onOpen={setLangOpen}
          />
          {toggle}
        </nav>
      </header>

      {/* Menü mobil */}
      <div
        id="menue"
        data-lenis-prevent=""
        className={styles.sheet}
        data-open={open || undefined}
        inert={!open}
      >
        <ul>{links}</ul>
      </div>
    </>
  );
}

// Sprachwahl: Globus oben rechts, darunter ein kleines Menü mit allen Sprachen.
// Der Wechsel lädt die Seite neu, damit <html lang> stimmt.
function LangMenu({ lang, label, publicPath, onOpen }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    onOpen(open);
    if (!open) return;
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    const onScroll = () => setOpen(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, onOpen]);

  return (
    <div ref={box} className={styles.langMenu} data-open={open || undefined}>
      <button
        type="button"
        className={styles.globe}
        aria-expanded={open}
        aria-controls="sprachen"
        aria-label={`${label}: ${langNames[lang]}`}
        onClick={() => setOpen((o) => !o)}
      >
        {/* Übersetzen-Symbol (文A) */}
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M2.5 6h10M7.5 3.5V6M10.6 6c-.6 3.9-3 7-7 9.2M5.6 8.4c1.2 2 2.7 3.6 4.4 4.8M11.5 20.5 15.5 10l4 10.5M12.9 17h5.2" />
        </svg>
      </button>
      <ul id="sprachen" className={styles.langList} inert={!open}>
        {locales.map((l) => (
          <li key={l}>
            <a
              href={switchLocale(publicPath, l)}
              hrefLang={l}
              lang={l}
              aria-current={l === lang ? "true" : undefined}
              data-no-transition=""
              // gewählte Sprache merken – die Startseite leitet dann nicht mehr automatisch um
              onClick={() => {
                document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
              }}
            >
              {langNames[l]}
              <span>{l.toUpperCase()}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
