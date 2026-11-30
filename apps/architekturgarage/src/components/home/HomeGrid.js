import ProjectCard from "@/components/projects/ProjectCard";
import Columns, { distribute } from "@/components/projects/Columns";
import { localize } from "@/i18n/config";

// Wechselnde Bildformate wie in einem Höhenplan – Hoch, Quer, Quadrat.
const RATIOS = [4 / 5, 3 / 2, 1, 5 / 4, 4 / 5, 3 / 2];

export default function HomeGrid({ projects, lang, labels }) {
  // Auf der Startseite nur Fotos und Visualisierungen, keine Präsentationstafeln
  const items = projects.filter((p) => p.images[0].kind !== "plan").slice(0, 6);
  const columns = distribute(items, (_, i) => RATIOS[i % RATIOS.length], 3, [0, 0.4, 0.16]);
  return (
    <Columns
      variant="home"
      columns={columns}
      render={(p, i) => (
        <ProjectCard
          project={p}
          index={i}
          ratio={RATIOS[i % RATIOS.length]}
          href={localize(`/projekte/${p.slug}`, lang)}
          sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
          priority={i < 3}
          labels={labels}
        />
      )}
    />
  );
}
