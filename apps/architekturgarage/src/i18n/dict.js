import { readContent } from "@/content/load";
import { isLocale } from "./config";

// Alle Texte der Oberfläche – content/texts/<sprache>.json
// (readContent hält sie im Build im Speicher, im Dev-Modus wird frisch gelesen)
export function dictFor(lang) {
  return readContent(`texts/${isLocale(lang) ? lang : "de"}.json`);
}
