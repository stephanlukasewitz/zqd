"use server";
import { LEGAL_DOCS } from "@zqd/legal";
import { getRepo } from "@/lib/repo";
import { assertSession } from "@/lib/session";
import { LEGAL_PATH, readLegal } from "@/lib/legal";

// Rechtstext speichern – geht sofort live (alle Websites)
export async function saveLegal(doc, text) {
  try {
    await assertSession();
    if (!LEGAL_DOCS[doc]) throw new Error("Unbekannter Text.");
    const md = String(text ?? "").replace(/\r\n?/g, "\n").trim();
    if (md.length < 200) throw new Error("Der Text ist sehr kurz – versehentlich gelöscht? Bitte prüfen.");
    if (md.length > 60000) throw new Error("Der Text ist zu lang.");
    const legal = await readLegal();
    if (legal[doc] === `${md}\n`) return { ok: true, unchanged: true };
    legal[doc] = `${md}\n`;
    await getRepo(null).commitLive(
      [{ path: LEGAL_PATH, content: JSON.stringify(legal, null, 2) + "\n" }],
      `${LEGAL_DOCS[doc].title} bearbeitet (alle Websites)`,
    );
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: e.message || "Unbekannter Fehler." };
  }
}
