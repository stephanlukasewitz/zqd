// Pfeil nach rechts oben als gezeichnete Linie – nie als Schriftzeichen, denn „↗“ zeigen
// manche Geräte (z. B. iPhone) als Emoji an. Größe folgt der Schrift, Farbe der Textfarbe.
export default function ArrowUpRight({ className, size = "0.8em" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 12 12"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
      style={{ display: "inline-block", verticalAlign: "baseline", overflow: "visible" }}
    >
      <path d="M2.5 9.5 9.5 2.5M3.75 2.5H9.5V8.25" />
    </svg>
  );
}
