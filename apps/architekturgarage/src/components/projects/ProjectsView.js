import { filterOptions, getProjects } from "@/content/projects";
import { getDict, getLang } from "@/i18n/server";
import ProjectsBrowser from "./ProjectsBrowser";
import PageTransition from "@/components/PageTransition";
import styles from "./ProjectsView.module.css";

// Projektseite (P01–P04); mit slug ist die Detailansicht direkt geöffnet.
export default async function ProjectsView({ slug = null }) {
  const lang = await getLang();
  const d = await getDict();
  const t = d.projects;
  return (
    <PageTransition>
    <div className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t.title}</h1>
        <div className={styles.intro}>
          <p className={styles.lead}>{t.lead}</p>
          <p className={styles.text}>{t.text}</p>
        </div>
      </header>
      <ProjectsBrowser
        projects={getProjects(lang)}
        options={filterOptions(lang)}
        t={t}
        ui={d.ui}
        lang={lang}
        initialSlug={slug}
        baseTitle={`${d.meta.projects.title} – Architekturgarage`}
      />
    </div>
    </PageTransition>
  );
}
