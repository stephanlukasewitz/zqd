"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveHelix } from "../actions";
import ImageList from "@/components/ImageList";
import SaveBar, { notifySaved } from "@/components/SaveBar";
import { forSave } from "@/components/media";
import { toast } from "@/components/ui";

// Bilder der Bilderspirale (ZQD GmbH): Reihenfolge = Reihenfolge im Band. Je Bild Büro und Titel
// (erscheinen in der großen Vorschau, wenn man ein Bild anklickt).
const out = (img) => ({ ...forSave(img), brand: img.brand || "zoo", title: img.title || "" });

export default function HelixForm({ site, initial }) {
  const [images, setImages] = useState(initial);
  const [err, setErr] = useState(null);
  const [uploading, setUploading] = useState(0);
  const [saving, start] = useTransition();
  const router = useRouter();
  const [prev, setPrev] = useState(initial);
  if (prev !== initial) {
    setPrev(initial);
    setImages(initial);
  }
  const dirty = JSON.stringify(images.map(out)) !== JSON.stringify(initial.map(out));
  const count = (b) => images.filter((i) => (i.brand || "zoo") === b).length;

  const save = () =>
    start(async () => {
      setErr(null);
      const r = await saveHelix(site, images.map(out));
      if (r.error) return setErr(r.error);
      notifySaved();
      toast("Bilder im Entwurf gespeichert.");
      router.refresh();
    });

  return (
    <>
      <div className="head">
        <h1>
          Bilder der Spirale<span className="dot">.</span>
        </h1>
      </div>
      <p className="muted small" style={{ marginTop: -14, marginBottom: 18 }}>
        {images.length} Bilder · {count("zoo")} Zooquariumdesign · {count("ag")} Architekturgarage. Die Reihenfolge entspricht dem
        Band (von oben nach unten); im Wechsel der Büros wirkt es am ruhigsten. Mindestens 12 Bilder. Querformate passen am
        besten, das Band schneidet die Bilder zu. Titel und Büro erscheinen, wenn man ein Bild groß öffnet.
      </p>
      <ImageList
        site={site}
        images={images}
        onChange={setImages}
        onUploading={setUploading}
        firstLabel={null}
        renderMeta={(img, i, update) => (
          <>
            <select value={img.brand || "zoo"} onChange={(e) => update({ brand: e.target.value })} aria-label={`Büro Bild ${i + 1}`}>
              <option value="zoo">Zooquariumdesign</option>
              <option value="ag">Architekturgarage</option>
            </select>
            <input value={img.title || ""} placeholder="Titel des Projekts" aria-label={`Titel Bild ${i + 1}`} onChange={(e) => update({ title: e.target.value })} />
          </>
        )}
      />
      <SaveBar
        dirty={dirty}
        saving={saving || uploading > 0}
        busyLabel={uploading ? "Bilder werden hochgeladen …" : undefined}
        error={err}
        onSave={save}
        onReset={() => setImages(initial)}
      />
    </>
  );
}
