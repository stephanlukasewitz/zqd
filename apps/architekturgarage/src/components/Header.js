"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import Mark from "@/components/brand/Mark";
import { useLang } from "@/i18n/LangProvider";
import { localize, locales, parsePath, switchLocale } from "@/i18n/config";
import styles from "./Header.module.css";

// Die Leiste liegt fest unter der Seite; beim Scrollen schiebt sich die Seite wie ein Blatt
// darüber. Beim Hochscrollen kommt eine schmale Leiste mit „AG“ von oben herein.
export default function Header({ nav }) {
  const { lang, ui } = useLang();
  const publicPath = usePathname();
  const path = parsePath(publicPath).path;
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  const [bar, setBar] = useState(false);

  if (open && openedAt !== path) setOpen(false);

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (y < 200) setBar(false);
      else if (y > last + 4) setBar(false);
      else if (y < last - 6) setBar(true);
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
      {/* liegt unter der Seite */}
      <header className={styles.header}>
        <Link href={localize("/", lang)} className={styles.logo} aria-label={ui.homeLink}>
          <span data-intro-mark={path === "/" ? "" : undefined}>
            <Wordmark title="" aria-hidden="true" />
          </span>
        </Link>
        <nav aria-label={ui.menu} className={styles.nav}>
          <ul className={styles.links}>{links}</ul>
          {toggle}
        </nav>
      </header>

      {/* schmale Leiste beim Hochscrollen */}
      <div className={styles.bar} data-show={bar || undefined} inert={!bar}>
        <Link href={localize("/", lang)} className={styles.mark} aria-label={ui.homeLink}>
          <Mark />
        </Link>
        <nav aria-label={ui.menu} className={styles.nav}>
          <ul className={styles.links}>{links}</ul>
          {toggle}
        </nav>
      </div>

      {/* Menü mobil */}
      <div id="menue" className={styles.sheet} data-open={open || undefined} inert={!open}>
        <ul>{links}</ul>
      </div>
    </>
  );
}
