import { requireSite } from "@/lib/sites";
import { readJSON } from "@/lib/content";
import TeamForm from "./TeamForm";

export const metadata = { title: "Team & Partner" };

export default async function TeamPage({ params }) {
  const site = await requireSite((await params).site);
  const team = await readJSON(site, "team.json", { people: [], partners: [] });
  return <TeamForm site={site.id} kind={site.kind} initial={team} />;
}
