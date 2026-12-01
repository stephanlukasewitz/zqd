import PageTransition from "@/components/PageTransition";
import TeamList from "@/components/team/TeamList";
import Image from "next/image";
import { getPartners, getTeam } from "@/content/team";
import { fmt } from "@/i18n/config";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata() {
  const d = await getDict();
  return pageMeta(await getLang(), "/team", {
    title: d.meta.team.title,
    description: d.meta.team.description,
  });
}

export default async function Team() {
  const lang = await getLang();
  const d = await getDict();
  const t = d.team;
  const [a, b] = t.title.split(/(?<=\.)\s+/);
  return (
    <PageTransition>
      <div className={`wrap ${styles.page}`}>
        <header className={styles.head}>
          <h1 className={styles.title}>
            <span data-rise="">
              <span>{a}</span>
            </span>
            <span data-rise="">
              <span style={{ "--l": 1 }}>{b}</span>
            </span>
          </h1>
          <div className={styles.text}>
            <p>{t.intro}</p>
            <p>{t.text[1]}</p>
          </div>
        </header>
        <TeamList people={getTeam(lang)} />

        <section className={styles.partners} aria-labelledby="partner">
          <p className={styles.label}>{t.partnersLabel}</p>
          <h2 id="partner" className={styles.statement}>
            {t.partnersTitle} <span>{t.partnersText}</span>
          </h2>
          <ul className={styles.logos}>
            {getPartners(lang).map((p) => {
              const inner = (
                <>
                  <span className={styles.logoBox}>
                    <Image
                      src={p.logo.src}
                      alt={fmt(t.logo, { name: p.name })}
                      width={p.logo.width}
                      height={p.logo.height}
                      sizes="240px"
                    />
                  </span>
                  <span className={styles.pName}>
                    {p.name}
                    {p.url && <span aria-hidden="true">{" ↗\uFE0E"}</span>}
                  </span>
                  {p.field && <span className={styles.pField}>{p.field}</span>}
                </>
              );
              return (
                <li key={p.id}>
                  {p.url ? (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.partner}
                      aria-label={fmt(t.external, { name: p.name })}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className={styles.partner}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </PageTransition>
  );
}
