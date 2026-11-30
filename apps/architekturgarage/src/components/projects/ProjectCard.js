import Image from "next/image";
import TLink from "@/components/TLink";
import styles from "./ProjectCard.module.css";

// Kachel: Bild mit leicht gerundeten Ecken, darunter Titel und graue Zeile (Ort · Bauaufgabe).
export default function ProjectCard({ project, href, ratio, sizes, priority, onOpen, index, labels = {} }) {
  const cover = project.images[0];
  const r = ratio || cover.width / cover.height;
  return (
    <TLink
      href={href}
      className={styles.card}
      data-slug={project.slug}
      style={{ "--i": index }}
      onClick={
        onOpen
          ? (e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onOpen(project.slug, e.currentTarget);
            }
          : undefined
      }
    >
      <span className={styles.media} style={{ aspectRatio: r }} data-cover>
        <Image
          src={cover.src}
          alt=""
          width={cover.width}
          height={cover.height}
          sizes={sizes}
          priority={priority}
          quality={80}
        />
        {labels[cover.kind] ? <span className={styles.kind}>{labels[cover.kind]}</span> : null}
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{project.title}</span>
        <span className={styles.meta}>
          {project.city} · {project.category}
        </span>
      </span>
    </TLink>
  );
}
