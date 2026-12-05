import PageTransition from "@/components/PageTransition";
import ContactForm from "@/components/contact/ContactForm";
import OfficeMap from "@/components/contact/OfficeMap";
import { pick, site } from "@/content/site";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";
import ArrowUpRight from "@/components/ArrowUpRight";

export async function generateMetadata() {
  const d = await getDict();
  return pageMeta(await getLang(), "/kontakt", {
    title: d.meta.contact.title,
    description: d.meta.contact.description,
  });
}

export default async function Kontakt() {
  const lang = await getLang();
  const d = await getDict();
  const c = d.contact;
  const tel = site.phone.replace(/[^\d+]/g, "");
  const route = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapsQuery)}`;
  return (
    <PageTransition>
      <div className={`wrap ${styles.page}`}>
        {/* C01 */}
        <header className={styles.head}>
          <h1 className={styles.title}>
            <span data-rise="">
              <span>{c.title}</span>
            </span>
          </h1>
          <p className={styles.lead}>{c.text}</p>
        </header>

        {/* C02 */}
        <div className={styles.grid}>
          <section aria-labelledby="c02" className={styles.formCol}>
            <h2 id="c02" className={styles.h2}>
              {c.formTitle}
            </h2>
            <p className={styles.muted}>{c.formText}</p>
            <ContactForm t={d.form} email={site.email} lang={lang} />
          </section>

          <aside className={styles.direct} aria-labelledby="direct">
            <h2 id="direct" className={styles.h2}>
              {c.direct}
            </h2>
            <dl className={styles.dl}>
              <div>
                <dt>{c.email}</dt>
                <dd>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </dd>
              </div>
              <div>
                <dt>{c.phone}</dt>
                <dd>
                  <a href={`tel:${tel}`}>{site.phone}</a>
                </dd>
              </div>
              <div>
                <dt>{c.office}</dt>
                <dd>
                  Architekturgarage
                  <br />
                  {site.legalName}
                  <br />
                  {site.street}
                  <br />
                  {site.zip} {site.city}
                  <br />
                  {pick(site.country, lang)}
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        {/* C04 */}
        <section className={styles.location} aria-label={c.office}>
          <div className={styles.map} role="img" aria-label={c.mapLabel}>
            <OfficeMap lat={site.geo.lat} lng={site.geo.lng} label="Architekturgarage" />
          </div>
          <div className={styles.address}>

            <p>
              {site.street}
              <br />
              {site.zip} {site.city}
            </p>
            <p>
              <a href={route} className="tlink" target="_blank" rel="noopener noreferrer">
                {c.route} <ArrowUpRight className="arrow" size="0.7em" />
              </a>
            </p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
