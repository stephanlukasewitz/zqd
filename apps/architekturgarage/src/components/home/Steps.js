import styles from "./Steps.module.css";

// H04: drei Schritte, verbunden durch eine Maßkette; Details lassen sich aufklappen.
export default function Steps({ items, more }) {
  return (
    <ol className={styles.steps}>
      {items.map((s, i) => (
        <li key={s.title} className={styles.step}>
          <div className={styles.rule} aria-hidden="true">
            <span className={styles.tick} />
          </div>
          <p className={styles.num}>
            <span className="mono">{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.phases}>{s.phases}</span>
          </p>
          <h3 className={styles.title}>{s.title}</h3>
          <p className={styles.short}>{s.short}</p>
          <details className={styles.details}>
            <summary>
              <span>{more}</span>
              <span className={styles.plus} aria-hidden="true" />
            </summary>
            <p>{s.detail}</p>
          </details>
        </li>
      ))}
    </ol>
  );
}
