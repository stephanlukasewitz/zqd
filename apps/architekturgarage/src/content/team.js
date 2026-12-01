import { readContent } from "./load";
import { pick } from "./site";

// Team – content/team.json. Texte je Sprache (de/en); visible: false blendet
// Personen aus, für die es noch kein Foto gibt.
export function getTeam(lang = "de") {
  const { people } = readContent("team.json");
  return people
    .filter((p) => p.visible !== false && p.image)
    .map((p) => ({
      id: p.id,
      name: p.name,
      role: pick(p.role, lang),
      degree: pick(p.degree, lang),
      email: p.email || "",
      image: p.image,
    }));
}
