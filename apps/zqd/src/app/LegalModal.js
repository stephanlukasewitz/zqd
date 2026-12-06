"use client";

import { useEffect, useRef, useState } from "react";

// Impressum und Datenschutz als Modal (statt eigener Seiten). Geöffnet über Links mit
// data-legal="impressum|datenschutz" (Fußzeile) oder direkt über #impressum / #datenschutz in der
// Adresse. Solange es offen ist, steht html[data-modal] – die Bühnen (Helix, Zwei Welten)
// reagieren dann nicht auf Mausrad, Wischen und Tasten.
const TABS = [
  ["impressum", "Impressum"],
  ["datenschutz", "Datenschutz"],
];
const OUT = 260; // ms Ausblenden

export default function LegalModal({ docs }) {
  const dialog = useRef(null);
  const body = useRef(null);
  const [doc, setDoc] = useState("impressum");

  useEffect(() => {
    const dlg = dialog.current;
    const root = document.documentElement;
    let closing = 0;

    const open = (which) => {
      clearTimeout(closing);
      dlg.removeAttribute("data-closing");
      setDoc(which);
      if (!dlg.open) dlg.showModal();
      root.setAttribute("data-modal", "");
      if (body.current) body.current.scrollTop = 0;
      if (location.hash !== `#${which}`) history.replaceState(null, "", `#${which}`);
    };
    const close = () => {
      if (!dlg.open || dlg.hasAttribute("data-closing")) return;
      dlg.setAttribute("data-closing", "");
      closing = setTimeout(() => {
        dlg.close();
        dlg.removeAttribute("data-closing");
      }, OUT);
    };
    const onClosed = () => {
      root.removeAttribute("data-modal");
      if (/^#(impressum|datenschutz)$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    };
    const onClick = (e) => {
      const a = e.target.closest("[data-legal]");
      if (!a) return;
      e.preventDefault();
      open(a.dataset.legal);
    };
    // Escape: weich schließen statt sofort
    const onCancel = (e) => {
      e.preventDefault();
      close();
    };
    // Klick auf den abgedunkelten Rand schließt
    const onBackdrop = (e) => {
      if (e.target === dlg) close();
    };
    const fromHash = () => {
      const m = location.hash.match(/^#(impressum|datenschutz)$/);
      if (m) open(m[1]);
    };

    document.addEventListener("click", onClick);
    dlg.addEventListener("cancel", onCancel);
    dlg.addEventListener("close", onClosed);
    dlg.addEventListener("click", onBackdrop);
    dlg.querySelector("[data-close]").addEventListener("click", close);
    window.addEventListener("hashchange", fromHash);
    fromHash();
    return () => {
      clearTimeout(closing);
      document.removeEventListener("click", onClick);
      dlg.removeEventListener("cancel", onCancel);
      dlg.removeEventListener("close", onClosed);
      dlg.removeEventListener("click", onBackdrop);
      window.removeEventListener("hashchange", fromHash);
      root.removeAttribute("data-modal");
    };
  }, []);

  return (
    <dialog ref={dialog} className="legal" aria-labelledby="legal-title">
      <div className="legalPanel">
        <header className="legalHead">
          <h2 id="legal-title" className="visually-hidden">
            {TABS.find(([k]) => k === doc)[1]}
          </h2>
          <nav className="legalTabs" aria-label="Rechtliches">
            {TABS.map(([k, label]) => (
              <a key={k} href={`#${k}`} data-legal={k} aria-current={doc === k ? "page" : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <button type="button" className="legalClose" data-close="" aria-label="Schließen">
            <span aria-hidden="true" />
          </button>
        </header>
        <div ref={body} className="legalBody">
          {TABS.map(([k]) => (
            <article key={k} hidden={doc !== k}>
              {docs[k]}
            </article>
          ))}
        </div>
      </div>
    </dialog>
  );
}
