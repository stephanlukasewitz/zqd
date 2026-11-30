import Image from "next/image";
import TLink from "@/components/TLink";
import PageTransition from "@/components/PageTransition";
import HeroMark from "@/components/home/HeroMark";
import HomeGrid from "@/components/home/HomeGrid";
import Steps from "@/components/home/Steps";
import Disciplines from "@/components/home/Disciplines";
import { getProject, getProjects } from "@/content/projects";
import { pageMeta } from "@/i18n/meta";
import { localize } from "@/i18n/config";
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
  const scaleImage = getProject("bewegungsbad-bad-wildungen", lang).images[0];
  const scaleImage2 = getProject("mehrfamilienhaus-seevetal", lang).images[1];

  return (
    <PageTransition>
      {/* H01 Einstieg */}
      <section className={`wrap ${styles.hero}`} aria-labelledby="claim">
        <div className={styles.mark}>
          <HeroMark />
        </div>
        <div className={styles.heroGrid}>
          <h1 id="claim" className={styles.claim}>
            {h.claim
              .split(/(?<=\.)\s+/)
              .map((part) => (
                <span key={part}>{part}</span>
              ))}
          </h1>
          <div className={styles.heroSide}>
            <p className={styles.message}>{h.message}</p>
            <p className={styles.services}>{h.services}</p>
            <p className={styles.ctas}>
              <TLink href={localize("/projekte", lang)} className="tlink">
                {h.ctaProjects} <span className="arrow">→</span>
              </TLink>
              <a href="#kompetenz" className="tlink">
                {h.ctaApproach} <span className="arrow">↓</span>
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className={`wrap ${styles.latest}`} aria-label={h.latest}>
        <div className={styles.latestHead}>
          <h2 className="label">{h.latest}</h2>
          <TLink href={localize("/projekte", lang)} className="tlink">
            {d.ui.allProjects} <span className="arrow">→</span>
          </TLink>
        </div>
        <HomeGrid projects={projects} lang={lang} labels={{ plan: d.ui.plan, rendering: d.ui.rendering }} />
      </section>

      {/* H02 Planungsphilosophie */}
      <section className={`wrap ${styles.section} ${styles.philosophy}`} aria-labelledby="h02">
        <p className="label">{h.philosophy.label}</p>
        <div className={styles.split}>
          <h2 id="h02" className={styles.h2}>
            {h.philosophy.title}
          </h2>
          <div className={styles.copy}>
            <p className={styles.lead}>{h.philosophy.lead}</p>
            {h.philosophy.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </div>
        <ul className={styles.words}>
          {h.philosophy.words.map((w, i) => (
            <li key={w}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              {w}
            </li>
          ))}
        </ul>
      </section>

      {/* H03 Kernkompetenz */}
      <section id="kompetenz" className={`wrap ${styles.section}`} aria-labelledby="h03">
        <div className={styles.tile}>
          <div className={styles.tileImages}>
            <figure className={styles.tileMain}>
              <Image
                src={scaleImage.src}
                alt={scaleImage.alt}
                width={scaleImage.width}
                height={scaleImage.height}
                sizes="(max-width: 860px) 100vw, 45vw"
                quality={80}
              />
            </figure>
            <figure className={styles.tileSmall}>
              <Image
                src={scaleImage2.src}
                alt={scaleImage2.alt}
                width={scaleImage2.width}
                height={scaleImage2.height}
                sizes="(max-width: 860px) 50vw, 20vw"
                quality={80}
              />
            </figure>
          </div>
          <div className={styles.tileText}>
            <p className="label">{h.scale.label}</p>
            <h2 id="h03" className={styles.h2}>
              {h.scale.title}
            </h2>
            {h.scale.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <ul className={styles.fields}>
              {h.scale.fields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className={styles.closing}>{h.scale.closing}</p>
            <p>
              <TLink href={localize("/projekte", lang)} className="tlink">
                {h.scale.link} <span className="arrow">→</span>
              </TLink>
            </p>
          </div>
        </div>
      </section>

      {/* H04 Von der Idee bis zur Realisierung */}
      <section className={`wrap ${styles.section}`} aria-labelledby="h04">
        <p className="label">{h.steps.label}</p>
        <div className={styles.split}>
          <h2 id="h04" className={styles.h2}>
            {h.steps.title}
          </h2>
          <div className={styles.copy}>
            {h.steps.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </div>
        <Steps items={h.steps.items} more={h.steps.more} />
        <p className={styles.closingWide}>{h.steps.closing}</p>
      </section>

      {/* H05 Generalplanung */}
      <section className={`wrap ${styles.section} ${styles.general}`} aria-labelledby="h05">
        <p className="label">{h.general.label}</p>
        <div className={styles.generalGrid}>
          <div className={styles.copy}>
            <h2 id="h05" className={styles.h2}>
              {h.general.title}
            </h2>
            <p className={styles.lead}>{h.general.lead}</p>
            {h.general.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <p>
              <TLink href={localize("/team", lang)} className="tlink">
                {h.general.teamLink} <span className="arrow">→</span>
              </TLink>
            </p>
          </div>
          <Disciplines center={h.general.center} items={h.general.disciplines} />
        </div>
      </section>
    </PageTransition>
  );
}
