import Helix from "./Helix";
import Landing from "./Landing";
import items from "../../content/helix.json";

// Variante 1: Bilderspirale
export default function Home() {
  return (
    <Landing>
      <Helix items={items} />
    </Landing>
  );
}
