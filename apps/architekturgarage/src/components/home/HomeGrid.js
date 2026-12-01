import ProjectCard from "@/components/projects/ProjectCard";
import Columns, { distribute } from "@/components/projects/Columns";
import { localize } from "@/i18n/config";

// Wechselnde Bildformate wie bei likuid.studio
const RATIOS = [4 / 5, 1, 3 / 2, 3 / 2, 4 / 5, 1];

export default function HomeGrid({ projects, lang }) {
  // nur Fotos und Visualisierungen, keine Präsentationstafeln
  const items = projects.filter((p) => p.images[0].kind !== "plan").slice(0, 6);
  const columns = distribute(items, (_, i) => RATIOS[i % RATIOS.length], 3, [0, 0, 0]);
  return (
    <Columns
      columns={columns}
      render={(p, i) => (
        <ProjectCard
          project={p}
          index={i}
          ratio={RATIOS[i % RATIOS.length]}
          href={localize(`/projekte/${p.slug}`, lang)}
          sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"
          priority={i < 3}
        />
      )}
    />
  );
}
