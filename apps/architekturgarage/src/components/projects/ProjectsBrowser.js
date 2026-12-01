"use client";

import { useMemo, useState } from "react";
import { fmt, localize } from "@/i18n/config";
import ProjectCard from "./ProjectCard";
import Columns, { distribute } from "./Columns";
import styles from "./ProjectsBrowser.module.css";

const PAGE = 9;

const norm = (s) =>
  String(s || "")
    .toLocaleLowerCase("de")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

// P02–P04: Suche, kombinierbare Filter und Galerie; jede Kachel führt zur Projektseite.
export default function ProjectsBrowser({ projects, options, t, lang }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [service, setService] = useState("");
  const [region, setRegion] = useState("");
  const [limit, setLimit] = useState(PAGE);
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
    () => distribute(shown, (p) => p.images[0].width / p.images[0].height, 3, [0, 0, 0]),
    [shown],
  );
  const filtered = q || type || service || region;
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
          <p aria-live="polite">
            {list.length === 1 ? t.countOne : fmt(t.count, { n: list.length })}
          </p>
          {filtered ? (
            <button type="button" className={styles.reset} onClick={reset}>
              {t.reset}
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
              sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"
              priority={i < 3}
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
