import Image from "next/image";
import Link from "next/link";
import PageTransition from "@/components/PageTransition";
import HomeGrid from "@/components/home/HomeGrid";
import HeroScene from "@/components/home/HeroScene";
import ProjectCard from "@/components/projects/ProjectCard";
import { getProject, getProjects } from "@/content/projects";
import { localize } from "@/i18n/config";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata() {
  return pageMeta(await getLang(), "/");
}

export default async function Home() {
  const lang = await getLang();
  const d = await getDict();
  const h = d.home;
  const projects = getProjects(lang);
  const wide = getProject("amazonia-tropical-islands", lang).images[6];
  const [c1, c2] = h.claim.split(/(?<=\.)\s+/);
  const teaser = projects.filter((p) => p.images[0].kind !== "plan").slice(0, 3);

  return (
    <PageTransition>
      {/* H01 – Wortmarke, Claim, erste Projekte; der Kasten aus „GARAGE“ wird zur Projekt-Sektion */}
      <HeroScene
        lines={[c1, c2, h.message]}
        latest={h.latest}
        teaser={teaser.map((p, i) => (
          <ProjectCard
            key={p.slug}
            project={p}
            index={i}
            ratio={[4 / 5, 1, 3 / 2][i]}
            href={localize(`/projekte/${p.slug}`, lang)}
            sizes="(max-width: 900px) 50vw, 18vw"
            priority
          />
        ))}
      >
        <div className={styles.workHead}>
          {/* sichtbar steht der Titel schon im Lauftext; für Screenreader bleibt die Überschrift */}
          <h2 id="work" className="visually-hidden">
            {h.latest}
          </h2>
          <Link href={localize("/projekte", lang)} className={`tlink ${styles.small}`}>
            {d.ui.allProjects} <span className="arrow">→</span>
          </Link>
        </div>
        <HomeGrid projects={projects} lang={lang} />
      </HeroScene>

      {/* H02 – Haltung in einem Satz */}
      <section className={`wrap ${styles.statement}`}>
        <p className={styles.big}>
          {h.philosophy.lead} <span className={styles.grey}>{h.philosophy.words.join(" ")}</span>
        </p>
      </section>

      {/* H03 – Architektur in jedem Maßstab */}
      <section className={styles.scale} aria-labelledby="scale">
        <figure className={styles.wide}>
          <Image src={wide.src} alt={wide.alt} width={wide.width} height={wide.height} sizes="100vw" quality={80} />
        </figure>
        <div className="wrap">
          <h2 id="scale" className={styles.huge}>
            {(() => {
              const words = h.scale.title.replace(/\.$/, "").split(" ");
              const last = words.pop();
              return (
                <>
                  {words.join(" ")}{" "}
                  <span className={styles.last}>
                    {last}
                    <span className={styles.square} aria-hidden="true" />
                  </span>
                </>
              );
            })()}
          </h2>
          <div className={styles.scaleText}>
            <p>{h.scale.text[0]}</p>
            <ul className={styles.fields}>
              {h.scale.fields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* H04 – drei Schritte, groß und zweifarbig wie auf der Projektseite */}
      <section className={`wrap ${styles.steps}`} aria-labelledby="steps">
        <h2 id="steps" className={styles.statement}>
          {h.steps.title} <span className={styles.grey}>{h.steps.closing}</span>
        </h2>
        <ol className={styles.stepList}>
          {h.steps.items.map((s, i) => (
            <li key={s.title}>
              <p className={styles.stepMeta}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.grey}>{s.phases}</span>
              </p>
              <h3 className={styles.stepText}>
                {s.title} <span className={styles.grey}>{s.short}</span>
              </h3>
            </li>
          ))}
        </ol>
      </section>

      {/* H05 – Generalplanung */}
      <section className={`wrap ${styles.general}`} aria-labelledby="general">
        <h2 id="general" className={styles.big}>
          {h.general.title}
        </h2>
        <div className={styles.generalText}>
          <p>{h.general.text[0]}</p>
          <ul className={styles.disciplines}>
            {h.general.disciplines.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <Link href={localize("/team", lang)} className="tlink">
            {h.general.teamLink} <span className="arrow">→</span>
          </Link>
        </div>
      </section>
    </PageTransition>
  );
}
