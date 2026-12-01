import { MARK_A, MARK_G, WORD_T } from "./paths";

// Kurzzeichen „AG“: A schwarz, G weiß im schwarzen Kasten.
export default function Mark({ className = "", title = "" }) {
  return (
    <svg viewBox="0 0 272 177" className={className} role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <g fill="currentColor">
        <g transform="scale(0.25)">
          <g transform={WORD_T}>
            {MARK_A.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
        <g transform="translate(135 0) scale(0.25)">
          <g transform={WORD_T}>
            {MARK_G.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}
