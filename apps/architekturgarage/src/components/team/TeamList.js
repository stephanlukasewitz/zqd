import Image from "next/image";
import styles from "./TeamList.module.css";

// T03: große graue Namensliste – beim Überfahren (oder Fokus) erscheint das Foto neben dem Namen.
// Auf Touch-Geräten und schmalen Bildschirmen werden daraus Karten mit Foto.
export default function TeamList({ people }) {
  return (
    <ul className={styles.list}>
      {people.map((p, i) => (
        <li key={p.id} className={styles.item} tabIndex={0} data-side={i % 2 ? "l" : "r"}>
          <span className={styles.name}>{p.name}</span>
          {p.role || p.degree ? (
            <span className={styles.role}>{[p.role, p.degree].filter(Boolean).join(" · ")}</span>
          ) : null}
          <figure className={styles.photo}>
            <Image
              src={p.image.src}
              alt={p.name}
              width={p.image.width}
              height={p.image.height}
              sizes="(max-width: 860px) 50vw, 300px"
              quality={80}
            />
          </figure>
        </li>
      ))}
    </ul>
  );
}
