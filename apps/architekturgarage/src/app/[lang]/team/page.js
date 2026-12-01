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
      </div>
    </PageTransition>
  );
}
