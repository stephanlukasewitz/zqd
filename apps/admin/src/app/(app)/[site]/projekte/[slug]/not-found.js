"use client";
import Link from "next/link";
import { useParams } from "next/navigation";

// Projekt gibt es (nicht mehr): z. B. gelöscht, Entwurf verworfen oder in einem anderen Tab geändert
export default function ProjectNotFound() {
  const { site } = useParams();
  return (
    <div style={{ maxWidth: 520, paddingTop: 40 }}>
      <h1>
        Projekt nicht gefunden<span className="dot">.</span>
      </h1>
      <p className="muted" style={{ margin: "14px 0 24px" }}>
        Dieses Projekt gibt es nicht mehr. Vielleicht wurde es gelöscht oder der Entwurf, in dem es angelegt war, wurde verworfen.
      </p>
      <Link className="btn" href={`/${site}/projekte`}>
        Zu allen Projekten
      </Link>
    </div>
  );
}
