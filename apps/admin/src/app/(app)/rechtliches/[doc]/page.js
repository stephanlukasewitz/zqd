import { notFound } from "next/navigation";
import { LEGAL_DOCS } from "@zqd/legal";
import { readLegal } from "@/lib/legal";
import LegalForm from "./LegalForm";

export async function generateMetadata({ params }) {
  const { doc } = await params;
  return { title: LEGAL_DOCS[doc]?.title || "Rechtliches" };
}

export default async function LegalPage({ params }) {
  const { doc } = await params;
  if (!LEGAL_DOCS[doc]) notFound();
  const legal = await readLegal();
  return <LegalForm doc={doc} title={LEGAL_DOCS[doc].title} initial={(legal[doc] || "").trimEnd()} />;
}
