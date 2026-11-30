import { BOX, BOX_T, WORD, WORD_T } from "./paths";
import styles from "./Wordmark.module.css";

// Architekturgarage-Wortmarke (schwarz-weiß, wird nie umgefärbt).
// „ARCHITEKTUR“ als einzelne Buchstaben, „GARAGE“ als Aussparung im schwarzen Kasten –
// so lassen sich beide Teile für die Einstiegsanimation getrennt bewegen.
export default function Wordmark({ className = "", title = "Architekturgarage", ...rest }) {
  return (
    <svg
      viewBox="0 0 1886 177"
      className={`${styles.mark} ${className}`}
      role="img"
      aria-label={title}
      {...rest}
    >
      <g className={styles.word} data-part="word">
        <g transform="scale(0.25)">
          <g transform={WORD_T}>
            {WORD.map((d, i) => (
              <path key={i} d={d} style={{ "--i": i }} />
            ))}
          </g>
        </g>
      </g>
      <g className={styles.box} data-part="box">
        <g transform="translate(1171 0) scale(0.25)">
          <g transform={BOX_T}>
            {BOX.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
      </g>
      <rect className={styles.square} x="1171" y="0" width="715" height="177" aria-hidden="true" />
    </svg>
  );
}
