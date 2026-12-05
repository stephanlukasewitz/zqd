import Helix from "./Helix";
import Landing from "./Landing";
import items from "./helix.json";

// Variante 1: Bilderspirale
export default function Home() {
  return (
    <Landing>
      <Helix items={items} />
    </Landing>
  );
}
