import PageTransition from "@/components/PageTransition";
import TeamList from "@/components/team/TeamList";
import { getTeam } from "@/content/team";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata() {
  const d = await getDict();
  return pageMeta(await getLang(), "/team", { title: d.meta.team.title, description: d.meta.team.description });
}

export default async function Team() {
  const lang = await getLang();
  const d = await getDict();
  const t = d.team;
  const people = getTeam(lang);
  return (
    <PageTransition>
      <div className={`wrap ${styles.page}`}>
        {/* T01 */}
        <header className={styles.head}>
          <svg className={styles.plan} viewBox="0 0 600 260" aria-hidden="true">
            <path d="M10 30 H590 V230 H10 Z M210 30 V140 M210 180 V230 M390 30 V100 M390 140 V230 M210 140 H300 M340 140 H390" />
            <path className={styles.dims} d="M10 250 H590 M10 244 V256 M210 244 V256 M390 244 V256 M590 244 V256" />
          </svg>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.sub}>{t.sub}</p>
        </header>

        {/* T02 */}
        <section className={styles.intro} aria-labelledby="t02">
          <p className="label">{t.label}</p>
          <div className={styles.split}>
            <h2 id="t02" className={styles.h2}>
              {t.heading}
            </h2>
            <div className={styles.copy}>
              <p className={styles.lead}>{t.intro}</p>
              {t.text.map((x) => (
                <p key={x}>{x}</p>
              ))}
            </div>
          </div>
        </section>

        {/* T03 */}
        <section aria-label={t.label}>
          <TeamList people={people} />
        </section>
      </div>
    </PageTransition>
  );
}
