import Link from "@/components/TLink";
import { Suspense } from "react";
import Wordmark from "@/components/brand/Wordmark";
import Year from "@/components/Year";
import { localize } from "@/i18n/config";
import { getDict, getLang } from "@/i18n/server";
import { pick, site } from "@/content/site";
import styles from "./Footer.module.css";

// Bottom Bar (F01–F04): große Wortmarke, Korrespondenz & Standort, Menü, Rechtliches.
export default async function Footer() {
  const lang = await getLang();
  const d = await getDict();
  const L = (href) => localize(href, lang);
  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <div className={styles.brand}>
          <Link href={L("/")} className={styles.mark} aria-label={d.ui.homeLink}>
            <Wordmark title="" aria-hidden="true" />
          </Link>
          <p className={styles.note}>{pick(site.brandNote, lang)}</p>
        </div>

        <div className={styles.col}>
          <p className={styles.head}>{d.footer.correspondence}</p>
          <p>
            <a href={`mailto:${site.email}`} className={styles.a}>
              {site.email}
            </a>
            <br />
            {site.city}, {pick(site.country, lang)}
          </p>
          <p>
            <Link href={L("/kontakt")} className="tlink">
              {d.footer.contact} <span className="arrow">→</span>
            </Link>
          </p>
        </div>

        <nav className={styles.col} aria-label={d.footer.nav}>
          <p className={styles.head}>{d.footer.nav}</p>
          <ul>
            <li>
              <Link href={L("/")} className={styles.a}>
                {d.ui.home}
              </Link>
            </li>
            {d.nav.map((item) => (
              <li key={item.href}>
                <Link href={L(item.href)} className={styles.a}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>
          © <Suspense fallback="2026"><Year /></Suspense> {d.footer.rights}
        </p>
        <ul>
          <li>
            <Link href={L("/impressum")} className={styles.a}>
              {d.meta.imprint.title}
            </Link>
          </li>
          <li>
            <Link href={L("/datenschutz")} className={styles.a}>
              {d.meta.privacy.title}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
