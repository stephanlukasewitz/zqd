import styles from "./Columns.module.css";

// Versetzte Spalten (Desktop 3): Kacheln werden der jeweils kürzesten Spalte zugeordnet.
// Auf kleineren Bildschirmen lösen sich die Spalten auf (display: contents) und die
// Kacheln stehen in ursprünglicher Reihenfolge in 2 bzw. 1 Spalte.
export function distribute(items, ratioOf, cols = 3, offsets = [0, 0.32, 0.14]) {
  const heights = Array.from({ length: cols }, (_, c) => offsets[c] || 0);
  const out = Array.from({ length: cols }, () => []);
  items.forEach((item, i) => {
    let c = 0;
    for (let k = 1; k < cols; k++) if (heights[k] < heights[c] - 0.05) c = k;
    out[c].push({ item, i });
    heights[c] += 1 / ratioOf(item, i) + 0.22;
  });
  return out;
}

export default function Columns({ columns, render, variant = "home" }) {
  return (
    <div className={styles.grid} data-variant={variant}>
      {columns.map((col, c) => (
        <div key={c} className={styles.col}>
          {col.map(({ item, i }) => (
            <div key={i} className={styles.cell} style={{ order: i }}>
              {render(item, i)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
