import Image from "next/image";
import Link from "next/link";
import styles from "./ProjectCard.module.css";

// Kachel wie bei likuid.studio: Bild, darunter Titel und eine graue Zeile.
export default function ProjectCard({ project, href, ratio, sizes, priority, onOpen, index }) {
  const cover = project.images[0];
  const r = ratio || cover.width / cover.height;
  return (
    <Link
      href={href}
      className={styles.card}
      data-slug={project.slug}
      data-no-transition={onOpen ? "" : undefined}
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
        <Image src={cover.src} alt="" width={cover.width} height={cover.height} sizes={sizes} priority={priority} quality={80} />
      </span>
      <span className={styles.title} data-title="">
        {project.title}
      </span>
      <span className={styles.meta}>{project.city}</span>
    </Link>
  );
}
