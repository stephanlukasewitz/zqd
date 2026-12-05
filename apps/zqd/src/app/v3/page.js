import Globe from "./Globe";
import Landing from "../Landing";
import items from "../helix.json";

export const metadata = { title: "ZQD GmbH – Variante 3", robots: { index: false } };

// Variante 3: Bilderkugel
export default function V3() {
  return (
    <Landing>
      <Globe items={items} />
    </Landing>
  );
}
