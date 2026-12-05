import { notFound } from "next/navigation";
import { requireSite } from "@/lib/sites";
import { readJSON, getTexts, TYPES, SERVICES, AG_TYPES, AG_SERVICES, AG_KINDS, AG_FIXED, getProjects, contentPath, homeUsage, usageOf } from "@/lib/content";
import { getRepo } from "@/lib/repo";
import ProjectForm from "./ProjectForm";
import AgProjectForm from "./AgProjectForm";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: slug === "neu" ? "Neues Projekt" : "Projekt bearbeiten" };
}

export default async function ProjectPage({ params }) {
  const { site: id, slug } = await params;
  const site = await requireSite(id);
  const isNew = slug === "neu";
  const [project, texts, all, live, home] = await Promise.all([
    isNew ? null : readJSON(site, `projects/${slug}.json`),
    getTexts(site),
    getProjects(site),
    isNew ? false : getRepo(site).existsLive(contentPath(site, `projects/${slug}.json`)),
    readJSON(site, "home.json", {}),
  ]);
  if (!isNew && !project) notFound();

  if (site.kind === "architekturgarage") {
    const empty = { title: "", city: "", category: "", facts: [], task: [], approach: [] };
    const regions = Object.keys(texts.de?.values?.regions || {}).sort((a, b) => a.localeCompare(b, "de"));
    return (
      <AgProjectForm
        site={site.id}
        isNew={isNew}
        initial={project || { slug: "", types: [], services: [], region: "Hamburg", year: null, de: empty, en: empty, tr: empty, images: [] }}
        types={AG_TYPES}
        services={AG_SERVICES}
        kinds={AG_KINDS}
        regions={regions}
        liveUrl={live ? site.liveUrl : null}
        usage={isNew ? [] : usageOf(site, null, slug)}
        fixedImage={slug === AG_FIXED.project ? AG_FIXED.image : null}
        slugs={all.map((p) => p.slug)}
      />
    );
  }
  // Länder: vorhandene Werte + Übersetzungen
  const countries = [...new Set(all.map((p) => p.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
  const countryLabels = Object.fromEntries(
    ["en", "tr"].map((l) => [l, texts[l]?.values?.countries || {}]),
  );
  const empty = { title: "", zoo: "", city: "", facts: [], text: [], scope: null };
  const initial = project || {
    slug: "",
    type: "Tieranlage",
    services: [],
    country: "Deutschland",
    year: null,
    de: empty,
    en: empty,
    tr: empty,
    images: [],
  };
  return (
    <ProjectForm
      site={site.id}
      isNew={isNew}
      initial={initial}
      types={TYPES}
      services={SERVICES}
      countries={countries}
      countryLabels={countryLabels}
      liveUrl={live ? site.liveUrl : null}
      homeUsage={isNew ? [] : homeUsage(home, slug)}
      slugs={all.map((p) => p.slug)}
    />
  );
}
