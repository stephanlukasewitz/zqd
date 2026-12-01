import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/PageTransition";
import { getProject, getProjects, projectSlugs } from "@/content/projects";
import { localize } from "@/i18n/config";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";
import styles from "./page.module.css";

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const lang = await getLang();
  const p = getProject(slug, lang);
  if (!p) return {};
  const cover = p.images[0];
  return pageMeta(lang, `/projekte/${slug}`, {
    title: p.title,
    description: `${p.city} · ${p.category}. ${p.task[0] || ""}`.slice(0, 200),
    image: { url: cover.src, width: cover.width, height: cover.height, alt: cover.alt },
  });
}

// Eigene Seite je Projekt: Titel, Titelbild, Eckdaten, Aufgabe und Ansatz, alle Bilder,
// am Ende das nächste Projekt.
export default async function Projekt({ params }) {
  const { slug } = await params;
  if (!projectSlugs.includes(slug)) notFound();
  const lang = await getLang();
  const d = await getDict();
  const t = d.projects;
  const p = getProject(slug, lang);
  const all = getProjects(lang);
  const next = all[(all.findIndex((x) => x.slug === slug) + 1) % all.length];
  const [cover, ...rest] = p.images;

  return (
    <PageTransition>
      <article className={`wrap ${styles.page}`}>
        <header className={styles.head}>
          <h1 className={styles.title}>
            <span data-rise="">
              <span>{p.title}</span>
            </span>
            <span data-rise="" className={styles.sub}>
              <span style={{ "--l": 1 }}>
                {p.city}, {p.regionLabel} · {p.category}
              </span>
            </span>
          </h1>
        </header>

        <figure className={styles.cover}>
          <Image
            src={cover.src}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            sizes="100vw"
            quality={80}
            priority
            data-kind={cover.kind}
          />
          {cover.caption ? <figcaption>{cover.caption}</figcaption> : null}
        </figure>

        <div className={styles.info}>
          <dl className={styles.facts} aria-label={t.facts}>
            {p.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.texts}>
            <section>
              <h2>{t.task}</h2>
              {p.task.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </section>
            <section>
              <h2>{t.approach}</h2>
              {p.approach.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </section>
          </div>
        </div>

        {rest.length ? (
          <section className={styles.gallery} aria-label={t.gallery}>
            {rest.map((im) => (
              <figure key={im.src} className={styles.item} data-wide={im.width / im.height > 1.6 || undefined}>
                <Image
                  src={im.src}
                  alt={im.alt}
                  width={im.width}
                  height={im.height}
                  sizes="(max-width: 720px) 100vw, 50vw"
                  quality={80}
                  data-kind={im.kind}
                />
                {im.caption ? <figcaption>{im.caption}</figcaption> : null}
              </figure>
            ))}
          </section>
        ) : null}

        <nav className={styles.next} aria-label={t.nextProject}>
          <Link href={localize(`/projekte/${next.slug}`, lang)} className={styles.nextLink}>
            <span className={styles.nextLabel}>{t.nextProject}</span>
            <span className={styles.nextTitle}>{next.title}</span>
            <span className={styles.nextMeta}>{next.city}</span>
            <span className={styles.nextImage}>
              <Image
                src={next.images[0].src}
                alt=""
                width={next.images[0].width}
                height={next.images[0].height}
                sizes="(max-width: 720px) 100vw, 40vw"
                quality={75}
              />
            </span>
          </Link>
          <Link href={localize("/projekte", lang)} className={`tlink ${styles.back}`}>
            <span className="arrow">←</span> {d.ui.allProjects}
          </Link>
        </nav>
      </article>
    </PageTransition>
  );
}
