import { filterOptions, getProjects } from "@/content/projects";
import { getDict, getLang } from "@/i18n/server";
import ProjectsBrowser from "./ProjectsBrowser";
import PageTransition from "@/components/PageTransition";
import styles from "./ProjectsView.module.css";

// Projektübersicht (P01–P04).
export default async function ProjectsView() {
  const lang = await getLang();
  const d = await getDict();
  const t = d.projects;
  return (
    <PageTransition>
    <div className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>
          <span data-rise="">
            <span>{t.title}</span>
          </span>
          <span data-rise="">
            <span style={{ "--l": 1 }}>{t.lead}</span>
          </span>
        </h1>
      </header>
      <ProjectsBrowser
        projects={getProjects(lang)}
        options={filterOptions(lang)}
        t={t}
        lang={lang}
      />
    </div>
    </PageTransition>
  );
}
