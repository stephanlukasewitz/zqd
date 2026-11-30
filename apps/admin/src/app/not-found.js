import Link from "next/link";

export const metadata = { title: "Nicht gefunden" };

export default function NotFound() {
  return (
    <main className="login">
      <div style={{ maxWidth: 420 }}>
        <h1>
          Seite nicht gefunden<span className="dot">.</span>
        </h1>
        <p className="muted" style={{ margin: "14px 0 24px" }}>
          Diese Seite gibt es im Dashboard nicht.
        </p>
        <Link className="btn" href="/">
          Zur Übersicht
        </Link>
      </div>
    </main>
  );
}
