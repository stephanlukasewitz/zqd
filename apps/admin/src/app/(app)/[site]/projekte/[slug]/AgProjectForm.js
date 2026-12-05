"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveProject, deleteProject } from "../../actions";
import LangTabs from "@/components/LangTabs";
import ImageList from "@/components/ImageList";
import SaveBar, { notifySaved } from "@/components/SaveBar";
import { forSave } from "@/components/media";
import { Spinner, confirmDialog, toast } from "@/components/ui";
import ArrowUpRight from "@/components/ArrowUpRight";

// Projektformular der Architekturgarage. Aufbau der Datei: content/projects/<slug>.json
// (types, services, region, year, images mit kind/caption, je Sprache title, city, category,
// facts als Paare, task und approach als Absätze).
const LANGS = ["de", "en", "tr"];
const toParas = (arr) => (arr || []).join("\n\n");
const fromParas = (s) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
// Eckdaten: „Bezeichnung: Wert“, eine pro Zeile
const toFacts = (arr) => (arr || []).map(([k, v]) => (k ? `${k}: ${v}` : v)).join("\n");
const fromFacts = (s) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(": ");
      return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 2).trim()] : ["", line];
    });

function toForm(p) {
  const lang = (x = {}) => ({
    title: x.title || "",
    city: x.city || "",
    category: x.category || "",
    facts: toFacts(x.facts),
    task: toParas(x.task),
    approach: toParas(x.approach),
  });
  return {
    slug: p.slug,
    types: p.types || [],
    services: p.services || [],
    region: p.region || "",
    year: p.year ?? "",
    de: lang(p.de),
    en: lang(p.en),
    tr: lang(p.tr),
  };
}

const tri = (v) => ({ de: v?.de || "", en: v?.en || "", tr: v?.tr || "" });
// Bilder für den Vergleich und zum Speichern: Datei + Bildart + Bildunterschrift
const imgOut = (img) => ({ ...forSave(img), kind: img.kind || "", caption: tri(img.caption) });

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function AgProjectForm({ site, isNew, initial, types, services, kinds, regions, liveUrl, slugs, usage = [], fixedImage }) {
  const start0 = useMemo(() => toForm(initial), [initial]);
  const [f, setF] = useState(start0);
  const [images, setImages] = useState(initial.images || []);
  const [lang, setLang] = useState("de");
  const [slugTouched, setSlugTouched] = useState(false);
  const [labels, setLabels] = useState({ en: "", tr: "" });
  const [err, setErr] = useState(null);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [saving, start] = useTransition();
  const router = useRouter();
  const [prev, setPrev] = useState(initial);
  if (prev !== initial) {
    setPrev(initial);
    setF(start0);
    setImages(initial.images || []);
  }

  const dirty =
    JSON.stringify(f) !== JSON.stringify(start0) ||
    JSON.stringify(images.map(imgOut)) !== JSON.stringify((initial.images || []).map(imgOut));
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setL = (k, v) =>
    setF((x) => {
      const next = { ...x, [lang]: { ...x[lang], [k]: v } };
      if (isNew && !slugTouched && lang === "de" && k === "title") next.slug = slugify(v);
      return next;
    });
  const toggle = (k, v, on) => set(k, on ? [...f[k], v] : f[k].filter((x) => x !== v));

  const newRegion = f.region && !regions.includes(f.region);
  const missing = Object.fromEntries(["en", "tr"].map((l) => [l, !f[l].title || !f[l].task]));
  const slugTaken = isNew && slugs.includes(f.slug);

  const save = () =>
    start(async () => {
      setErr(null);
      const data = {
        types: f.types,
        services: f.services,
        region: f.region,
        year: f.year,
        ...Object.fromEntries(
          LANGS.map((l) => [
            l,
            {
              title: f[l].title,
              city: f[l].city,
              category: f[l].category,
              facts: fromFacts(f[l].facts),
              task: fromParas(f[l].task),
              approach: fromParas(f[l].approach),
            },
          ]),
        ),
      };
      const r = await saveProject(site, {
        isNew,
        slug: f.slug,
        data,
        images: images.map(imgOut),
        regionLabels: newRegion ? labels : undefined,
      });
      if (r.error) return setErr(r.error);
      notifySaved();
      setSaved(true);
      toast(isNew ? "Projekt im Entwurf angelegt." : "Im Entwurf gespeichert.");
      if (isNew) router.replace(`/${site}/projekte/${r.slug}`);
      else router.refresh();
    });

  const remove = async () => {
    if (usage.length) return toast(`Das Projekt wird fest auf der Website verwendet (${usage.join(", ")}).`, "err");
    const ok = await confirmDialog({
      title: `„${initial.de?.title || initial.slug}“ löschen?`,
      text: "Das Projekt und seine Bilder werden im Entwurf entfernt. Live verschwindet es erst nach dem Veröffentlichen.",
      confirm: "Löschen",
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    const r = await deleteProject(site, initial.slug);
    if (r.error) {
      setDeleting(false);
      return toast(r.error, "err");
    }
    toast(`„${initial.de?.title || initial.slug}“ im Entwurf gelöscht.`);
    notifySaved();
    router.replace(`/${site}/projekte`);
  };

  const L = f[lang];
  const ph = (k) => (lang === "de" ? "" : f.de[k] ? `Deutsch: ${f.de[k].slice(0, 120)}` : "");

  return (
    <>
      <div className="head">
        <div>
          <p className="small" style={{ margin: "0 0 6px" }}>
            <Link href={`/${site}/projekte`} className="muted" style={{ textDecoration: "none" }}>
              ← Alle Projekte
            </Link>
          </p>
          <h1>
            {f.de.title || (isNew ? "Neues Projekt" : "Ohne Titel")}
            <span className="dot">.</span>
          </h1>
        </div>
        {!isNew && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {liveUrl ? (
              <a className="btn ghost sm" href={`${liveUrl}/projekte/${initial.slug}`} target="_blank" rel="noreferrer">
                Live ansehen <ArrowUpRight size="0.8em" />
              </a>
            ) : (
              <span className="tag" style={{ margin: 0 }}>
                Noch nicht veröffentlicht
              </span>
            )}
            <button type="button" className="btn danger sm" onClick={remove} disabled={deleting || saving}>
              {deleting && <Spinner size={11} />}
              {deleting ? "Wird gelöscht …" : "Löschen"}
            </button>
          </div>
        )}
      </div>

      {saved && !dirty && <p className="msg ok">Im Entwurf gespeichert. Oben siehst du, wann die Vorschau bereit ist.</p>}

      <div className="card">
        <div className="row">
          <div className="field">
            <label htmlFor="region">Region</label>
            <input id="region" list="regions" value={f.region} onChange={(e) => set("region", e.target.value)} placeholder="z. B. Hamburg" />
            <datalist id="regions">
              {regions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="year">Jahr (optional)</label>
            <input id="year" value={f.year} inputMode="numeric" onChange={(e) => set("year", e.target.value)} placeholder="z. B. 2019" />
          </div>
        </div>
        {newRegion && (
          <div className="row">
            <div className="field">
              <label>„{f.region}“ auf Englisch</label>
              <input value={labels.en} onChange={(e) => setLabels((x) => ({ ...x, en: e.target.value }))} />
            </div>
            <div className="field">
              <label>„{f.region}“ auf Türkisch</label>
              <input value={labels.tr} onChange={(e) => setLabels((x) => ({ ...x, tr: e.target.value }))} />
            </div>
          </div>
        )}
        <div className="row">
          <div className="field" style={{ marginBottom: 6 }}>
            <label>Bauaufgabe (für den Filter)</label>
            {types.map((s) => (
              <label key={s} className="check">
                <input type="checkbox" checked={f.types.includes(s)} onChange={(e) => toggle("types", s, e.target.checked)} />
                {s}
              </label>
            ))}
          </div>
          <div className="field" style={{ marginBottom: 6 }}>
            <label>Leistungen (für den Filter)</label>
            {services.map((s) => (
              <label key={s} className="check">
                <input type="checkbox" checked={f.services.includes(s)} onChange={(e) => toggle("services", s, e.target.checked)} />
                {s}
              </label>
            ))}
          </div>
        </div>
        {isNew && (
          <div className="field" style={{ marginTop: 10 }}>
            <label htmlFor="slug">Adresse</label>
            <input
              id="slug"
              value={f.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
            />
            <p className="small muted" style={{ margin: "6px 0 0" }}>
              {slugTaken ? (
                <span style={{ color: "var(--red)" }}>Diese Adresse ist schon vergeben.</span>
              ) : (
                <>…/projekte/{f.slug || "…"} · lässt sich später nicht mehr ändern</>
              )}
            </p>
          </div>
        )}
      </div>

      <div className="section">
        <h2>Texte</h2>
        <p className="muted small" style={{ margin: "4px 0 14px" }}>
          Deutsch ist die Hauptsprache. Leere Felder auf Englisch oder Türkisch zeigen auf der Website den deutschen Text.
        </p>
        <LangTabs value={lang} onChange={setLang} missing={missing} />
        <div className="row">
          <div className="field">
            <label>Titel</label>
            <input value={L.title} placeholder={ph("title")} onChange={(e) => setL("title", e.target.value)} />
          </div>
          <div className="field">
            <label>Ort</label>
            <input value={L.city} placeholder={ph("city")} onChange={(e) => setL("city", e.target.value)} />
          </div>
          <div className="field">
            <label>Kategorie</label>
            <input value={L.category} placeholder={ph("category") || "z. B. Neubau Hotel"} onChange={(e) => setL("category", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Eckdaten – eine pro Zeile, als „Bezeichnung: Wert“</label>
          <textarea
            rows={6}
            value={L.facts}
            placeholder={ph("facts") || "Bauaufgabe: Neubau Mehrfamilienhaus\nLeistung: Generalplanung, LPH 1–9\nFläche: ca. 1.150 m²"}
            onChange={(e) => setL("facts", e.target.value)}
          />
        </div>
        <div className="field">
          <label>Aufgabe – Absätze durch eine Leerzeile trennen</label>
          <textarea rows={6} value={L.task} placeholder={ph("task")} onChange={(e) => setL("task", e.target.value)} />
        </div>
        <div className="field">
          <label>Unser Ansatz – Absätze durch eine Leerzeile trennen</label>
          <textarea rows={8} value={L.approach} placeholder={ph("approach")} onChange={(e) => setL("approach", e.target.value)} />
          <p className="small muted" style={{ margin: "6px 0 0" }}>Der erste Satz erscheint auf der Projektseite groß als Zitat zwischen den Bildern.</p>
        </div>
      </div>

      <div className="section">
        <h2>Bilder</h2>
        <p className="muted small" style={{ margin: "4px 0 14px" }}>
          Das erste Bild ist das Titelbild. Reihenfolge per Ziehen oder mit den Pfeilen ändern. Die Bildunterschrift wird in der gerade gewählten
          Sprache bearbeitet ({lang.toUpperCase()}). Pläne werden auf der Website vollständig und nicht beschnitten gezeigt.
          {fixedImage != null && (
            <>
              {" "}
              <strong>Bild {fixedImage + 1} wird als großes Bild auf der Startseite und im Footer verwendet.</strong>
            </>
          )}
        </p>
        <ImageList
          site={site}
          images={images}
          onChange={setImages}
          onUploading={setUploading}
          renderMeta={(img, i, update) => (
            <>
              <select value={img.kind || ""} onChange={(e) => update({ kind: e.target.value })} aria-label={`Bildart Bild ${i + 1}`}>
                {kinds.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                value={img.caption?.[lang] || ""}
                placeholder={lang !== "de" && img.caption?.de ? `Deutsch: ${img.caption.de}` : "Bildunterschrift"}
                aria-label={`Bildunterschrift Bild ${i + 1}`}
                onChange={(e) => update({ caption: { ...tri(img.caption), [lang]: e.target.value } })}
              />
            </>
          )}
        />
      </div>

      <SaveBar
        dirty={dirty && !slugTaken}
        saving={saving || uploading > 0}
        busyLabel={uploading ? "Bilder werden hochgeladen …" : undefined}
        error={err}
        onSave={save}
        onReset={
          isNew
            ? undefined
            : () => {
                setF(start0);
                setImages(initial.images || []);
              }
        }
      />
    </>
  );
}
