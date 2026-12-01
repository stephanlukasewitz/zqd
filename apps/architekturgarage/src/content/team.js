import { readContent } from "./load";
import { pick } from "./site";

// Team und Partner – content/team.json. Texte je Sprache (de/en/tr); visible: false blendet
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

// Partner (Netzwerk) mit Logo, Fachgebiet und Website
export function getPartners(lang = "de") {
  const { partners = [] } = readContent("team.json");
  return partners.map((p) => ({
    id: p.id,
    name: p.name,
    field: pick(p.field, lang),
    url: p.url || "",
    logo: p.logo,
  }));
}
