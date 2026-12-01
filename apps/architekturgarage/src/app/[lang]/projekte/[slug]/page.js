import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/PageTransition";
import { LightboxProvider, Zoom } from "@/components/projects/Lightbox";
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
    image: {
      url: cover.src,
      width: cover.width,
      height: cover.height,
      alt: cover.alt,
    },
  });
}

// Bilder in wechselnden Reihen (wie likuid.studio): eins breit, zwei nebeneinander,
// drei mit breiterem Mittelbild.
function rows(images) {
  const pattern = [1, 2, 3];
  const out = [];
  let i = 0;
  let k = 0;
  while (i < images.length) {
    let n = pattern[k % pattern.length];
    const left = images.length - i;
    if (left < n) n = left;
    out.push(images.slice(i, i + n));
    i += n;
    k++;
  }
  return out;
}

// erster Satz eines Absatzes – als großes Zitat zwischen den Bildern
const firstSentence = (s = "") => (s.match(/^.*?[.!?](\s|$)/) || [s])[0].trim();

function Pic({ im, index, sizes, priority }) {
  return (
    <figure className={styles.pic} data-kind={im.kind}>
      <Zoom index={index} label={im.alt}>
        <Image
          src={im.src}
          alt={im.alt}
          width={im.width}
          height={im.height}
          sizes={sizes}
          quality={80}
          priority={priority}
        />
      </Zoom>
    </figure>
  );
}

function Neighbour({ p, label, lang, align }) {
  return (
    <Link
      href={localize(`/projekte/${p.slug}`, lang)}
      className={styles.neighbour}
      data-align={align}
    >
      <span className={styles.nLabel}>{label}</span>
      <span className={styles.nTitle}>
        {p.title} <span className={styles.grey}>{p.city}</span>
      </span>
    </Link>
  );
}

export default async function Projekt({ params }) {
  const { slug } = await params;
  if (!projectSlugs.includes(slug)) notFound();
  const lang = await getLang();
  const d = await getDict();
  const t = d.projects;
  const p = getProject(slug, lang);
  const all = getProjects(lang);
  const at = all.findIndex((x) => x.slug === slug);
  const prev = all[(at - 1 + all.length) % all.length];
  const next = all[(at + 1) % all.length];
  const [cover, ...rest] = p.images;
  const gallery = rows(rest);
  const quote = firstSentence(p.approach[0]);

  return (
    <PageTransition>
      <LightboxProvider images={p.images} title={p.title}>
        <article className={`wrap ${styles.page}`}>
          <h1 className={styles.title}>
            <span data-rise="">
              <span>
                {p.title} <span className={styles.grey}>{p.city}</span>
              </span>
            </span>
          </h1>

          <Pic im={cover} index={0} sizes="100vw" priority />

          <div className={styles.info}>
            <dl className={styles.facts}>
              {p.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className={styles.details}>
              <p className={styles.label}>{t.details}</p>
              {[...p.task, ...p.approach].map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
          </div>

          <div className={styles.gallery}>
            {gallery.map((row, r) => (
              <div key={r}>
                <div className={styles.row} data-n={row.length}>
                  {row.map((im) => (
                    <Pic
                      key={im.src}
                      im={im}
                      index={p.images.indexOf(im)}
                      sizes={
                        row.length === 1
                          ? "100vw"
                          : row.length === 2
                            ? "50vw"
                            : "40vw"
                      }
                    />
                  ))}
                </div>
                {r === 0 && quote ? (
                  <p className={styles.quote}>{quote}</p>
                ) : null}
              </div>
            ))}
            {gallery.length === 0 && quote ? (
              <p className={styles.quote}>{quote}</p>
            ) : null}
          </div>

          <section className={styles.more} aria-labelledby="more-projects">
            <h2 id="more-projects" className={styles.moreTitle}>
              {t.more_projects}
            </h2>
            <nav className={styles.neighbours} aria-label={t.more_projects}>
              <Neighbour
                p={prev}
                label={t.prevProject}
                lang={lang}
                align="left"
              />
              <Neighbour
                p={next}
                label={t.nextProject}
                lang={lang}
                align="right"
              />
            </nav>
          </section>
        </article>
      </LightboxProvider>
    </PageTransition>
  );
}
