import ProjectCard from "@/components/projects/ProjectCard";
import { localize } from "@/i18n/config";
import styles from "./HomeGrid.module.css";

// Zwei Reihen à drei Projekte (likuid). Die zweite Reihe ist umgestellt – letztes, erstes,
// zweites –, sodass sich die Bildhöhen der ersten Reihe spiegeln.
const ROW1 = [4 / 5, 1, 3 / 2];
const ROW2 = [1, 4 / 5, 3 / 2]; // vor dem Umstellen; angezeigt: 3/2, 1, 4/5

export default function HomeGrid({ projects, lang }) {
  const items = projects.filter((p) => p.images[0].kind !== "plan").slice(0, 6);
  const row1 = items.slice(0, 3).map((p, i) => [p, ROW1[i]]);
  const r2 = items.slice(3, 6).map((p, i) => [p, ROW2[i]]);
  const row2 = r2.length === 3 ? [r2[2], r2[0], r2[1]] : r2;
  return (
    <div className={styles.grid}>
      {[...row1, ...row2].map(([p, ratio], i) => (
        <ProjectCard
          key={p.slug}
          project={p}
          index={i}
          ratio={ratio}
          href={localize(`/projekte/${p.slug}`, lang)}
          sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"
        />
      ))}
    </div>
  );
}
