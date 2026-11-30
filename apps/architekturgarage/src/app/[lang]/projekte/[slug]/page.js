import { notFound } from "next/navigation";
import ProjectsView from "@/components/projects/ProjectsView";
import { getProject, projectSlugs } from "@/content/projects";
import { pageMeta } from "@/i18n/meta";
import { getLang } from "@/i18n/server";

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

export default async function Projekt({ params }) {
  const { slug } = await params;
  if (!projectSlugs.includes(slug)) notFound();
  return <ProjectsView slug={slug} />;
}
