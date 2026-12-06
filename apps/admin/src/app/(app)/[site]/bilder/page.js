import { notFound } from "next/navigation";
import { requireSite } from "@/lib/sites";
import { readJSON } from "@/lib/content";
import HelixForm from "./HelixForm";

export const metadata = { title: "Bilder der Spirale" };

export default async function HelixPage({ params }) {
  const site = await requireSite((await params).site);
  if (!site.sections.includes("bilder")) notFound();
  const images = await readJSON(site, "helix.json", []);
  return <HelixForm site={site.id} initial={images} />;
}
