import site from "../../content/site.json";

// Kontaktdaten und Ziele der beiden Marken – content/site.json (im Admin unter „Kontaktdaten“).
// Die Ziele lassen sich übergangsweise per Umgebungsvariable überschreiben.
export const LINKS = {
  zooquariumdesign: process.env.NEXT_PUBLIC_ZOOQUARIUMDESIGN_URL || site.links.zooquariumdesign,
  architekturgarage: process.env.NEXT_PUBLIC_ARCHITEKTURGARAGE_URL || site.links.architekturgarage,
};
export const CONTACT = {
  legal: site.legalName,
  street: site.street,
  city: `${site.zip} ${site.city}`,
  phone: site.phone,
  email: site.email,
};
