"use client";

import Link from "@/components/TLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { useLang } from "@/i18n/LangProvider";
import { localize, locales, parsePath, switchLocale } from "@/i18n/config";
import styles from "./Header.module.css";

// Schlichte Leiste: links Wortmarke, rechts Textlinks und DE/EN.
// Auf der Startseite erscheint die Wortmarke erst, wenn die große im Einstieg verlassen ist.
export default function Header({ nav }) {
  const { lang, ui } = useLang();
  const publicPath = usePathname();
  const path = parsePath(publicPath).path;
  const isHome = path === "/";
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);

  // Menü schließt bei Seitenwechsel
  if (open && openedAt !== path) {
    setOpen(false);
  }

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

  const active = (href) => path === href || path.startsWith(`${href}/`);

  return (
    <header className={styles.header} data-home={isHome || undefined} data-open={open || undefined}>
      <div className={styles.bar}>
        <Link href={localize("/", lang)} className={styles.logo} aria-label={ui.homeLink}>
          <Wordmark title="" aria-hidden="true" />
        </Link>

        <nav className={styles.nav} aria-label={ui.menu}>
          <ul id="hauptmenue" className={styles.links}>
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={localize(item.href, lang)}
                  className={styles.link}
                  aria-current={active(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className={styles.langs} aria-label={ui.language}>
            {locales.map((code) => (
              <li key={code}>
                {/* Sprachwechsel lädt die Seite neu, damit <html lang> stimmt */}
                <a
                  href={switchLocale(publicPath, code)}
                  hrefLang={code}
                  lang={code}
                  className={styles.lang}
                  aria-current={code === lang ? "true" : undefined}
                >
                  {code.toUpperCase()}
                </a>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls="hauptmenue"
            onClick={() => {
              setOpenedAt(path);
              setOpen((o) => !o);
            }}
          >
            <span className="visually-hidden">{open ? ui.close : ui.menu}</span>
            <span className={styles.bars} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
