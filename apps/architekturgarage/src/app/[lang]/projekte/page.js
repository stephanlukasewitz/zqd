import ProjectsView from "@/components/projects/ProjectsView";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";

export async function generateMetadata() {
  const d = await getDict();
  return pageMeta(await getLang(), "/projekte", {
    title: d.meta.projects.title,
    description: d.meta.projects.description,
  });
}

export default function Projekte() {
  return <ProjectsView />;
}
