"use client";

import { createContext, useCallback, useContext } from "react";
import { localize } from "./config";

// Sprache und Oberflächentexte für Client-Komponenten.
const Ctx = createContext({ lang: "de", ui: {} });

export function LangProvider({ lang, ui, children }) {
  return <Ctx.Provider value={{ lang, ui }}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}

// Interne Adresse → Adresse der aktuellen Sprache
export function useHref() {
  const { lang } = useContext(Ctx);
  return useCallback((href) => localize(href, lang), [lang]);
}
