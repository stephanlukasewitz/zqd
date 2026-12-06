import "server-only";
import { getRepo } from "./repo";

// Impressum und Datenschutz: ein gemeinsamer Text für alle Websites (packages/legal/legal.json).
// Wird ohne Entwurf direkt in main gespeichert – alle drei Seiten werden danach neu gebaut.
export const LEGAL_PATH = "packages/legal/legal.json";

export async function readLegal() {
  const f = await getRepo(null).readLive(LEGAL_PATH);
  if (!f) throw new Error("Die Rechtstexte wurden nicht gefunden.");
  return JSON.parse(f.data.toString("utf8"));
}
