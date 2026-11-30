import styles from "./Disciplines.module.css";

// H05: reduziertes Schema – Generalplanung in der Mitte, die Fachdisziplinen ringsum.
export default function Disciplines({ center, items }) {
  const pos = [
    [60, 40],
    [440, 40],
    [60, 300],
    [440, 300],
  ];
  return (
    <figure className={styles.fig}>
      <svg viewBox="0 0 500 340" role="img" aria-label={`${center}: ${items.join(", ")}`}>
        <g className={styles.lines}>
          {pos.map(([x, y], i) => (
            <path key={i} d={`M${x} ${y} L${x} 170 L250 170`} />
          ))}
          <path d="M250 20 V320" className={styles.axis} />
        </g>
        {pos.map(([x, y], i) => (
          <rect key={i} x={x - 4} y={y - 4} width="8" height="8" className={styles.node} />
        ))}
        <rect x="190" y="146" width="120" height="48" className={styles.center} />
      </svg>
      <span className={styles.c}>{center}</span>
      {items.map((label, i) => (
        <span key={label} className={styles.l} data-pos={i}>
          {label}
        </span>
      ))}
    </figure>
  );
}
