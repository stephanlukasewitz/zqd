import { requireSite } from "@/lib/sites";
import { getProjects, readJSON, usageOf } from "@/lib/content";
import ProjectList from "./ProjectList";

export const metadata = { title: "Projekte" };

export default async function Projects({ params }) {
  const site = await requireSite((await params).site);
  const [projects, home] = await Promise.all([getProjects(site), readJSON(site, "home.json", {})]);
  const ag = site.kind === "architekturgarage";
  const rows = projects.map((p) => ({
    slug: p.slug,
    title: p.de.title,
    sub: (ag ? [p.de.city, p.de.category] : [p.de.zoo, p.de.city, p.country]).filter(Boolean).join(", "),
    type: ag ? (p.types || []).join(", ") : p.type,
    cover: p.images?.[0] || null,
    count: p.images?.length || 0,
    missing: ["en", "tr"].filter((l) => !p[l]?.title || !(ag ? p[l]?.task?.length : p[l]?.text?.length)),
    home: usageOf(site, home, p.slug),
    homeTag: ag ? "Startseite & Footer" : "Startseite",
  }));
  return (
    <ProjectList
      site={site.id}
      initial={rows}
      hint={ag ? "Die ersten Projekte der Liste (ohne Pläne als Titelbild) erscheinen auf der Startseite." : null}
    />
  );
}
