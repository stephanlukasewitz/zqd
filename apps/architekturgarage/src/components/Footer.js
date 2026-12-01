import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import Wordmark from "@/components/brand/Wordmark";
import Year from "@/components/Year";
import FooterMotion from "@/components/FooterMotion";
import { localize } from "@/i18n/config";
import { getDict, getLang } from "@/i18n/server";
import { pick, site } from "@/content/site";
import { getProject } from "@/content/projects";
import styles from "./Footer.module.css";

// Bottom Bar (F00–F04): liegt fest unter der Seite, mit Architekturfoto im Hintergrund.
// Die Links stehen genau dort, wo sie in der Leiste stehen; die Wortmarke fährt beim
// Freigeben aus der Leistenposition nach unten und wächst auf volle Breite (FooterMotion).
export default async function Footer() {
  const lang = await getLang();
  const d = await getDict();
  const L = (href) => localize(href, lang);
  const bg = getProject("amazonia-tropical-islands", lang).images[6];
  return (
    <footer id="site-footer" className={styles.footer} data-off="">
      <div className={styles.photo} aria-hidden="true">
        <Image src={bg.src} alt="" width={bg.width} height={bg.height} sizes="100vw" quality={70} />
      </div>
      <div className={styles.top}>
        <div className={styles.contact}>
          <a href={`mailto:${site.email}`} className={styles.mail}>
            {site.email}
          </a>
          <p className={styles.place}>
            {site.street}, {site.zip} {site.city}, {pick(site.country, lang)}
          </p>
          <Link href={L("/kontakt")} className={`tlink ${styles.small}`}>
            {d.footer.contact} <span className="arrow">→</span>
          </Link>
        </div>
        <nav aria-label={d.footer.nav}>
          <ul className={styles.links}>
            {d.nav.map((item) => (
              <li key={item.href}>
                <Link href={L(item.href)} className={styles.link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.bottom}>
        <Link href={L("/")} className={styles.mark} aria-label={d.ui.homeLink}>
          <Wordmark title="" aria-hidden="true" />
        </Link>
        <div className={styles.legal}>
          <p>
            {pick(site.brandNote, lang)} · ©{" "}
            <Suspense fallback="2026">
              <Year />
            </Suspense>
          </p>
          <ul>
            <li>
              <Link href={L("/impressum")}>{d.meta.imprint.title}</Link>
            </li>
            <li>
              <Link href={L("/datenschutz")}>{d.meta.privacy.title}</Link>
            </li>
          </ul>
        </div>
      </div>
      <FooterMotion />
    </footer>
  );
}
