import { Fragment, createElement as h } from "react";
import legal from "./legal.json";

// Impressum und Datenschutzerklärung – ein gemeinsamer Text für alle Websites der ZQD GmbH
// (Zooquariumdesign, Architekturgarage, ZQD GmbH). Gepflegt im Admin unter „Für alle Websites“;
// gespeichert in legal.json als einfaches Markdown.
export const LEGAL = legal;
export const LEGAL_DOCS = {
  impressum: { title: "Impressum" },
  datenschutz: { title: "Datenschutzerklärung" },
};

// Kleines Markdown für Rechtstexte:
//   ## Überschrift · ### Unterüberschrift · - Listenpunkt
//   Leerzeile = neuer Absatz, Zeilenumbruch im Absatz = Umbruch (z. B. für Adressen)
//   **fett** · [Text](https://… | mailto:… | tel:…)
export function parseLegal(md = "") {
  const blocks = [];
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  let para = null;
  let list = null;
  const end = () => {
    if (para) blocks.push({ type: "p", lines: para });
    if (list) blocks.push({ type: "ul", items: list });
    para = null;
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) {
      end();
      continue;
    }
    const head = t.match(/^(#{2,3})\s+(.*)$/);
    if (head) {
      end();
      blocks.push({ type: head[1].length === 2 ? "h2" : "h3", text: head[2] });
      continue;
    }
    const item = t.match(/^[-*]\s+(.*)$/);
    if (item) {
      if (para) end();
      (list ||= []).push(item[1]);
      continue;
    }
    // eingerückte Fortsetzung eines Listenpunkts
    if (list && /^\s{2,}/.test(raw)) {
      list[list.length - 1] += ` ${t}`;
      continue;
    }
    if (list) end();
    (para ||= []).push(t);
  }
  end();
  return blocks;
}

const SAFE = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

function inline(text, key) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(h("strong", { key: `${key}-b${i++}` }, m[1]));
    else {
      const href = SAFE.test(m[3]) ? m[3] : "#";
      const external = /^https?:/i.test(href);
      out.push(
        h("a", { key: `${key}-a${i++}`, href, ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}) }, m[2]),
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Rechtstext als React-Elemente (Server- und Client-Komponenten)
export function LegalText({ md }) {
  return h(
    Fragment,
    null,
    parseLegal(md).map((b, k) => {
      if (b.type === "h2" || b.type === "h3") return h(b.type, { key: k }, inline(b.text, k));
      if (b.type === "ul") return h("ul", { key: k }, b.items.map((it, j) => h("li", { key: j }, inline(it, `${k}-${j}`))));
      return h(
        "p",
        { key: k },
        b.lines.flatMap((l, j) => (j ? [h("br", { key: `br${j}` }), ...inline(l, `${k}-${j}`)] : inline(l, `${k}-${j}`))),
      );
    }),
  );
}
