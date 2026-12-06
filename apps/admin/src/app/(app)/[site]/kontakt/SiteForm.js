"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSiteInfo } from "../actions";
import SaveBar, { notifySaved } from "@/components/SaveBar";
import { toast } from "@/components/ui";

const FIELDS = [
  ["legalName", "Firmenname"],
  ["email", "E-Mail"],
  ["phone", "Telefon"],
  ["street", "Straße"],
  ["zip", "PLZ"],
  ["city", "Ort"],
  ["country", "Land"],
  ["mapsQuery", "Suchbegriff für Google Maps (Route planen)"],
];

const LANGS = [
  ["de", "Deutsch"],
  ["en", "Englisch"],
  ["tr", "Türkisch"],
];
const tri = (v) => (v && typeof v === "object" ? { de: v.de || "", en: v.en || "", tr: v.tr || "" } : { de: v || "", en: "", tr: "" });

// ZQD GmbH: Adresse in der Fußzeile und die Ziele der beiden Büros
const ZQD_FIELDS = [
  ["legalName", "Firmenname"],
  ["email", "E-Mail"],
  ["phone", "Telefon"],
  ["street", "Straße"],
  ["zip", "PLZ"],
  ["city", "Ort"],
];

export default function SiteForm({ site, kind, initial }) {
  if (kind === "zqd") return <ZqdForm site={site} initial={initial} />;
  return <DefaultForm site={site} kind={kind} initial={initial} />;
}

function ZqdForm({ site, initial }) {
  const start0 = useMemo(
    () => ({
      ...Object.fromEntries(ZQD_FIELDS.map(([k]) => [k, initial[k] || ""])),
      linkZoo: initial.links?.zooquariumdesign || "",
      linkAg: initial.links?.architekturgarage || "",
    }),
    [initial],
  );
  const [f, setF] = useState(start0);
  const [err, setErr] = useState(null);
  const [saving, start] = useTransition();
  const router = useRouter();
  const [prev, setPrev] = useState(start0);
  if (prev !== start0) {
    setPrev(start0);
    setF(start0);
  }
  const dirty = JSON.stringify(f) !== JSON.stringify(start0);
  const save = () =>
    start(async () => {
      setErr(null);
      const r = await saveSiteInfo(site, f);
      if (r.error) return setErr(r.error);
      notifySaved();
      toast("Kontaktdaten im Entwurf gespeichert.");
      router.refresh();
    });
  const input = (k, label, type) => (
    <div className="field" key={k}>
      <label htmlFor={k}>{label}</label>
      <input id={k} type={type} value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} />
    </div>
  );
  return (
    <>
      <div className="head">
        <h1>Kontaktdaten<span className="dot">.</span></h1>
      </div>
      <div className="card">
        <p className="muted small" style={{ margin: "0 0 14px" }}>
          Erscheint in der Fußzeile der Startseite.
        </p>
        <div className="row">{ZQD_FIELDS.slice(0, 3).map(([k, l]) => input(k, l))}</div>
        <div className="row">{ZQD_FIELDS.slice(3).map(([k, l]) => input(k, l))}</div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <p className="muted small" style={{ margin: "0 0 14px" }}>
          Wohin die beiden Büros auf der Startseite verlinken.
        </p>
        <div className="row">
          {input("linkZoo", "Zooquariumdesign – Adresse", "url")}
          {input("linkAg", "Architekturgarage – Adresse", "url")}
        </div>
      </div>
      <SaveBar dirty={dirty} saving={saving} error={err} onSave={save} onReset={() => setF(start0)} />
    </>
  );
}

function DefaultForm({ site, kind, initial }) {
  // Architekturgarage: Land und „Eine Marke der ZQD GmbH“ je Sprache, keine Kurzbeschreibung
  const ag = kind === "architekturgarage";
  const start0 = useMemo(
    () =>
      ag
        ? {
            ...Object.fromEntries(FIELDS.filter(([k]) => k !== "country").map(([k]) => [k, initial[k] || ""])),
            country: tri(initial.country),
            brandNote: tri(initial.brandNote),
            lat: String(initial.geo?.lat ?? ""),
            lng: String(initial.geo?.lng ?? ""),
          }
        : { ...Object.fromEntries(FIELDS.map(([k]) => [k, initial[k] || ""])), description: initial.description || "", lat: String(initial.geo?.lat ?? ""), lng: String(initial.geo?.lng ?? "") },
    [initial, ag],
  );
  const [f, setF] = useState(start0);
  const [err, setErr] = useState(null);
  const [saving, start] = useTransition();
  const router = useRouter();
  const [prev, setPrev] = useState(start0);
  if (prev !== start0) {
    setPrev(start0);
    setF(start0);
  }
  const dirty = JSON.stringify(f) !== JSON.stringify(start0);
  const save = () =>
    start(async () => {
      setErr(null);
      const r = await saveSiteInfo(site, f);
      if (r.error) return setErr(r.error);
      notifySaved();
      toast("Kontaktdaten im Entwurf gespeichert.");
      router.refresh();
    });
  const input = (k, label) => (
    <div className="field" key={k}>
      <label htmlFor={k}>{label}</label>
      <input id={k} value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} />
    </div>
  );
  const triRow = (k, label) => (
    <div className="row" key={k}>
      {LANGS.map(([l, n]) => (
        <div className="field" key={l}>
          <label htmlFor={`${k}-${l}`}>
            {label} – {n}
          </label>
          <input id={`${k}-${l}`} value={f[k][l]} onChange={(e) => setF((x) => ({ ...x, [k]: { ...x[k], [l]: e.target.value } }))} />
        </div>
      ))}
    </div>
  );
  if (ag)
    return (
      <>
        <div className="head">
          <h1>Kontaktdaten<span className="dot">.</span></h1>
        </div>
        <div className="card">
          <div className="row">{FIELDS.slice(0, 3).map(([k, l]) => input(k, l))}</div>
          <div className="row">{FIELDS.slice(3, 6).map(([k, l]) => input(k, l))}</div>
          {triRow("country", "Land")}
          {triRow("brandNote", "Markenhinweis im Footer")}
          {input("mapsQuery", FIELDS[7][1])}
          <div className="row">
            {input("lat", "Kartenposition – Breitengrad")}
            {input("lng", "Kartenposition – Längengrad")}
          </div>
        </div>
        <SaveBar dirty={dirty} saving={saving} error={err} onSave={save} onReset={() => setF(start0)} />
      </>
    );
  return (
    <>
      <div className="head">
        <h1>Kontaktdaten<span className="dot">.</span></h1>
      </div>
      <div className="card">
        <div className="row">{FIELDS.slice(0, 3).map(([k, l]) => input(k, l))}</div>
        <div className="row">{FIELDS.slice(3, 7).map(([k, l]) => input(k, l))}</div>
        {input("mapsQuery", FIELDS[7][1])}
        <div className="row">
          {input("lat", "Kartenposition – Breitengrad")}
          {input("lng", "Kartenposition – Längengrad")}
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="description">Kurzbeschreibung (für Suchmaschinen)</label>
          <textarea id="description" rows={3} value={f.description} onChange={(e) => setF((x) => ({ ...x, description: e.target.value }))} />
        </div>
      </div>
      <SaveBar dirty={dirty} saving={saving} error={err} onSave={save} onReset={() => setF(start0)} />
    </>
  );
}
