import Worlds from "./Worlds";
import slides from "./slides.json";
import { CONTACT, LINKS } from "../site";

export const metadata = { title: "ZQD GmbH – Variante 2", robots: { index: false } };

// Variante 2 „Zwei Welten“: der Bildschirm gehört je zur Hälfte einem Büro.
export default function V2() {
  return <Worlds slides={slides} links={LINKS} contact={CONTACT} />;
}
