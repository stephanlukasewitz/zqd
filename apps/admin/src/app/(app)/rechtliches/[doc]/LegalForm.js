"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LegalText } from "@zqd/legal";
import { saveLegal } from "../actions";
import SaveBar from "@/components/SaveBar";
import { confirmDialog, toast } from "@/components/ui";

// Rechtstext bearbeiten: links der Text (einfaches Markdown), rechts die Vorschau.
// Gilt für alle Websites und geht beim Speichern sofort live.
export default function LegalForm({ doc, title, initial }) {
  const [text, setText] = useState(initial);
  const [err, setErr] = useState(null);
  const [saved, setSaved] = useState(false);
  const [saving, start] = useTransition();
  const router = useRouter();
  const [prev, setPrev] = useState(initial);
  if (prev !== initial) {
    setPrev(initial);
    setText(initial);
  }
  const dirty = text.trim() !== initial.trim();

  const save = async () => {
    const ok = await confirmDialog({
      title: `${title} veröffentlichen?`,
      text: "Die Änderung gilt sofort für alle drei Websites – Zooquariumdesign, Architekturgarage und ZQD GmbH. Es gibt keine Vorschau; die Seiten sind in etwa 2–3 Minuten aktualisiert.",
      confirm: "Veröffentlichen",
      danger: true,
    });
    if (!ok) return;
    start(async () => {
      setErr(null);
      const r = await saveLegal(doc, text);
      if (r.error) return setErr(r.error);
      setSaved(true);
      toast(r.unchanged ? "Keine Änderung." : `${title} veröffentlicht – die Websites werden jetzt aktualisiert.`);
      router.refresh();
    });
  };

  return (
    <main className="content wide" style={{ margin: "0 auto" }}>
      <div className="head">
        <div>
          <p className="small" style={{ margin: "0 0 6px" }}>
            <Link href="/" className="muted" style={{ textDecoration: "none" }}>
              ← Websites
            </Link>
          </p>
          <h1>
            {title}
            <span className="dot">.</span>
          </h1>
        </div>
        <Link className="btn ghost sm" href={`/rechtliches/${doc === "impressum" ? "datenschutz" : "impressum"}`}>
          {doc === "impressum" ? "Datenschutz bearbeiten" : "Impressum bearbeiten"}
        </Link>
      </div>

      <p className="msg" style={{ marginTop: -8 }}>
        Gilt für alle Websites: Zooquariumdesign, Architekturgarage und ZQD GmbH. Speichern veröffentlicht sofort – ohne Entwurf
        und Vorschau.
      </p>
      {saved && !dirty && <p className="msg ok">Veröffentlicht. Die Websites sind in etwa 2–3 Minuten aktualisiert.</p>}

      <div className="legalEdit">
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="legal-text">Text</label>
          <textarea id="legal-text" value={text} spellCheck onChange={(e) => setText(e.target.value)} />
          <p className="small muted" style={{ margin: "8px 0 0", lineHeight: 1.6 }}>
            <code>## Überschrift</code> · <code>### Unterüberschrift</code> · <code>- Listenpunkt</code> · <code>**fett**</code> ·{" "}
            <code>[Linktext](https://…)</code> bzw. <code>(mailto:…)</code>, <code>(tel:…)</code>
            <br />
            Leerzeile = neuer Absatz, einfacher Zeilenumbruch = Umbruch innerhalb des Absatzes (z. B. Adresse).
          </p>
        </div>
        <div>
          <p className="small muted" style={{ margin: "0 0 6px" }}>
            Vorschau
          </p>
          <div className="legalPreview">
            <LegalText md={text} />
          </div>
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        error={err}
        onSave={save}
        onReset={() => setText(initial)}
        saveLabel="Speichern & veröffentlichen"
        busyLabel="Wird veröffentlicht …"
      />
    </main>
  );
}
