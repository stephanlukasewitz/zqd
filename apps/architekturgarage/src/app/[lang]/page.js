import Image from "next/image";
import Link from "next/link";
import PageTransition from "@/components/PageTransition";
import HomeGrid from "@/components/home/HomeGrid";
import DropMotion from "@/components/home/DropMotion";
import { getProject, getProjects } from "@/content/projects";
import { localize } from "@/i18n/config";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata() {
  return pageMeta(await getLang(), "/");
}

// Zeilen einer Überschrift, die beim Einstieg nacheinander aufsteigen
function Lines({ lines, className, as: Tag = "h2", id }) {
  return (
    <Tag className={className} id={id}>
      {lines.map((l, i) => (
        <span key={i} data-rise="" className={l.className}>
          <span style={{ "--l": i }}>{l.text}</span>
        </span>
      ))}
    </Tag>
  );
}

export default async function Home() {
  const lang = await getLang();
  const d = await getDict();
  const h = d.home;
  const projects = getProjects(lang);
  const wide = getProject("amazonia-tropical-islands", lang).images[6];
  const [c1, c2] = h.claim.split(/(?<=\.)\s+/);

  return (
    <PageTransition>
      {/* H01 – ein Satz, dann die Arbeit */}
      <section className={`wrap ${styles.hero}`}>
        <Lines
          as="h1"
          className={styles.claim}
          lines={[{ text: c1 }, { text: c2 }, { text: h.message, className: styles.grey }]}
        />
      </section>

      {/* Projekte: schwarze Fläche – das Kästchen aus „GARAGE“ zieht sich auf (PaperDrops) */}
      <section id="drop" className={styles.drop} aria-labelledby="work">
        <div className={styles.marquee} aria-hidden="true">
          <div>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>{h.latest} ·&nbsp;</span>
            ))}
          </div>
        </div>
        <div className={styles.dropInner}>
          <div className={styles.workHead}>
            <h2 id="work" className="visually-hidden">
              {h.latest}
            </h2>
            <Link href={localize("/projekte", lang)} className={`tlink ${styles.small}`}>
              {d.ui.allProjects} <span className="arrow">→</span>
            </Link>
          </div>
          <HomeGrid projects={projects} lang={lang} />
        </div>
        <DropMotion target="drop" />
      </section>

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

      {/* H04 – drei Schritte */}
      <section className={`wrap ${styles.steps}`} aria-labelledby="steps">
        <h2 id="steps" className="label">
          {h.steps.title}
        </h2>
        <ol className={styles.stepList}>
          {h.steps.items.map((s, i) => (
            <li key={s.title}>
              <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.short}</p>
              <p className={styles.phases}>{s.phases}</p>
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
