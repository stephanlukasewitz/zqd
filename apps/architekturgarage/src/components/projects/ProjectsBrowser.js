"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmt, localize, parsePath } from "@/i18n/config";
import ProjectCard from "./ProjectCard";
import ProjectDialog from "./ProjectDialog";
import Columns, { distribute } from "./Columns";
import styles from "./ProjectsBrowser.module.css";

const PAGE = 9;

const norm = (s) =>
  String(s || "")
    .toLocaleLowerCase("de")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

// P02–P04 und D01–D06: Suche, kombinierbare Filter, Galerie und Detailansicht mit eigener URL.
// Die Detailansicht liegt über der Galerie – Filter, Scrollposition und Fokus bleiben erhalten.
export default function ProjectsBrowser({ projects, options, t, ui, lang, initialSlug = null, baseTitle }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [service, setService] = useState("");
  const [region, setRegion] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(initialSlug ? { slug: initialSlug, origin: null, direct: true } : null);
  const pushed = useRef(false);

  const list = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return projects.filter((p) => {
      if (type && !p.types.includes(type)) return false;
      if (service && !p.services.includes(service)) return false;
      if (region && p.region !== region) return false;
      if (!words.length) return true;
      const hay = norm([p.title, p.city, p.category, p.regionLabel, ...p.typeLabels, ...p.facts.map((f) => f[1])].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }, [projects, q, type, service, region]);

  const shown = list.slice(0, limit);
  const columns = useMemo(
    () => distribute(shown, (p) => p.images[0].width / p.images[0].height, 3, [0, 0.22, 0.1]),
    [shown],
  );
  const filtered = q || type || service || region;
  const current = open && projects.find((p) => p.slug === open.slug);

  const listUrl = localize("/projekte", lang);

  const openProject = useCallback(
    (slug, el) => {
      const media = el?.querySelector("[data-cover]");
      setOpen({ slug, origin: media ? media.getBoundingClientRect() : null, el: media });
      window.history.pushState({ ag: slug }, "", localize(`/projekte/${slug}`, lang));
      pushed.current = true;
    },
    [lang],
  );

  const closeProject = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(window.history.state, "", listUrl);
      setOpen((o) => (o ? { ...o, closing: true } : null));
    }
  }, [listUrl]);

  // Zurück/Vor im Browser
  useEffect(() => {
    const onPop = () => {
      const { path } = parsePath(window.location.pathname);
      const m = path.match(/^\/projekte\/([^/]+)$/);
      const slug = m && projects.some((p) => p.slug === m[1]) ? m[1] : null;
      pushed.current = false;
      setOpen((o) => (slug ? (o?.slug === slug ? o : { slug, origin: null }) : o ? { ...o, closing: true } : null));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [projects]);

  // Seitentitel
  useEffect(() => {
    document.title = current ? `${current.title} – Architekturgarage` : baseTitle;
  }, [current, baseTitle]);

  const reset = () => {
    setQ("");
    setType("");
    setService("");
    setRegion("");
    setLimit(PAGE);
  };

  const groups = [
    ["type", t.filters.type, options.types, type, setType],
    ["service", t.filters.service, options.services, service, setService],
    ["region", t.filters.region, options.regions, region, setRegion],
  ];

  return (
    <>
      <div className={styles.tools}>
        <label className={styles.search}>
          <span className="visually-hidden">{t.searchLabel}</span>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="6" />
            <path d="M13 13l5 5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder={t.search}
          />
        </label>

        <div className={styles.filters}>
          {groups.map(([key, label, opts, value, set]) =>
            opts.length > 1 ? (
              <fieldset key={key} className={styles.group}>
                <legend className={styles.legend}>{label}</legend>
                <div className={styles.chips}>
                  <Chip active={!value} onClick={() => set("")}>
                    {t.all}
                  </Chip>
                  {opts.map(([v, l]) => (
                    <Chip
                      key={v}
                      active={value === v}
                      onClick={() => {
                        set(value === v ? "" : v);
                        setLimit(PAGE);
                      }}
                    >
                      {l}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            ) : null,
          )}
        </div>

        <div className={styles.status}>
          <p aria-live="polite" className="mono">
            {list.length === 1 ? t.countOne : fmt(t.count, { n: list.length })}
          </p>
          {filtered ? (
            <button type="button" className={styles.reset} onClick={reset}>
              {t.reset} <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>
      </div>

      {list.length ? (
        <Columns
          variant="list"
          columns={columns}
          render={(p, i) => (
            <ProjectCard
              project={p}
              index={i}
              href={localize(`/projekte/${p.slug}`, lang)}
              sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
              priority={i < 3}
              onOpen={openProject}
              labels={{ plan: ui.plan, rendering: ui.rendering }}
            />
          )}
        />
      ) : (
        <p className={styles.empty}>{t.empty}</p>
      )}

      {list.length > limit ? (
        <div className={styles.more}>
          <button type="button" className={styles.moreBtn} onClick={() => setLimit((l) => l + PAGE)}>
            {t.more}
          </button>
        </div>
      ) : null}

      {current ? (
        <ProjectDialog
          key={current.slug}
          project={current}
          origin={open.origin}
          originEl={open.el}
          closing={open.closing}
          direct={open.direct}
          t={t}
          ui={ui}
          lang={lang}
          onRequestClose={closeProject}
          onClosed={() => setOpen((o) => (o?.closing ? null : o))}
        />
      ) : null}
    </>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button type="button" className={styles.chip} aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}
