"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { localize } from "@/i18n/config";
import styles from "./ProjectDialog.module.css";

const DURATION = 420;
const EASE = "cubic-bezier(0.22, 0.61, 0.24, 1)";

// Kachel in der Galerie während der Animation ausblenden (außerhalb von React)
const hide = (el, on) => {
  if (el) el.style.visibility = on ? "hidden" : "";
};

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// D01–D06: Die angeklickte Kachel löst sich aus dem Raster, wächst in die Mitte und
// öffnet sich zur Projektansicht. Direkte Aufrufe öffnen ohne Animation.
export default function ProjectDialog({ project, origin, originEl, closing, direct, t, ui, lang, onRequestClose, onClosed }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const hero = useRef(null);
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  const lastFocus = useRef(null);

  // Transformation, die das Hauptbild der Ansicht auf die Kachel in der Galerie legt
  const flip = (rect) => {
    const p = panel.current.getBoundingClientRect();
    const h = hero.current.getBoundingClientRect();
    const s = rect.width / h.width;
    const top = h.top - p.top;
    const left = h.left - p.left;
    const right = p.right - h.right;
    const bottom = p.height - top - rect.height / s;
    return {
      transform: `translate(${rect.left - (p.left + left * s)}px, ${rect.top - (p.top + top * s)}px) scale(${s})`,
      clipPath: `inset(${top}px ${right}px ${Math.max(0, bottom)}px ${left}px round ${10 / s}px)`,
    };
  };

  useLayoutEffect(() => {
    const d = dialog.current;
    lastFocus.current = document.activeElement;
    if (!d.open) d.showModal();
    d.removeAttribute("data-initial");
    document.documentElement.setAttribute("data-lock", "");
    if (!origin || direct || reduced()) {
      if (!direct) {
        d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
      }
      return;
    }
    busy.current = true;
    hide(originEl, true);
    const from = flip(origin);
    panel.current.animate(
      [
        { transform: from.transform, clipPath: from.clipPath },
        { transform: "none", clipPath: "inset(0px 0px 0px 0px round 12px)" },
      ],
      { duration: DURATION, easing: EASE },
    ).onfinish = () => {
      busy.current = false;
      hide(originEl, false);
    };
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATION, easing: "ease-out", pseudoElement: "::backdrop" });
    panel.current.querySelectorAll("[data-fade]").forEach((el) =>
      el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
        duration: 360,
        delay: DURATION - 80,
        easing: EASE,
        fill: "backwards",
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Schließen: zurück zur Kachel, sofern sie noch sichtbar ist
  useEffect(() => {
    if (!closing) return;
    const d = dialog.current;
    const finish = () => {
      hide(originEl, false);
      document.documentElement.removeAttribute("data-lock");
      if (d.open) d.close();
      const back = originEl?.closest("a") || lastFocus.current;
      back?.focus?.({ preventScroll: true });
      onClosed();
    };
    const rect = originEl?.getBoundingClientRect();
    const visible = rect && rect.bottom > 0 && rect.top < window.innerHeight && d.scrollTop < 40;
    if (!visible || reduced()) {
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in" }).onfinish = finish;
      return;
    }
    d.scrollTo({ top: 0 });
    const to = flip(rect);
    hide(originEl, true);
    panel.current.querySelectorAll("[data-fade]").forEach((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }),
    );
    d.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: DURATION,
      easing: "ease-in",
      fill: "forwards",
      pseudoElement: "::backdrop",
    });
    panel.current.animate(
      [
        { transform: "none", clipPath: "inset(0px 0px 0px 0px round 12px)" },
        { transform: to.transform, clipPath: to.clipPath },
      ],
      { duration: DURATION - 40, easing: EASE, fill: "forwards" },
    ).onfinish = finish;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  useEffect(() => () => document.documentElement.removeAttribute("data-lock"), []);

  const requestClose = () => {
    if (busy.current || closing) return;
    onRequestClose();
  };

  // Bildergalerie
  const images = project.images;
  const go = (i) => {
    const n = Math.max(0, Math.min(images.length - 1, i));
    const el = track.current?.children[n];
    if (el) track.current.scrollTo({ left: el.offsetLeft - track.current.offsetLeft, behavior: reduced() ? "auto" : "smooth" });
  };

  const onScroll = () => {
    const tr = track.current;
    if (!tr) return;
    const x = tr.scrollLeft + tr.clientWidth / 2;
    const dist = (c) => Math.abs(c.offsetLeft - tr.offsetLeft + c.offsetWidth / 2 - x);
    const kids = [...tr.children];
    let best = 0;
    kids.forEach((c, i) => {
      if (dist(c) < dist(kids[best])) best = i;
    });
    if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4) best = images.length - 1;
    if (tr.scrollLeft <= 4) best = 0;
    setIndex(best);
  };

  const onKeyDown = (e) => {
    if (e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(index - 1);
    }
  };

  const share = async () => {
    const url = new URL(localize(`/projekte/${project.slug}`, lang), window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(ui.share, url);
    }
  };

  const titleId = `pd-${project.slug}`;
  const pad = (n) => String(n).padStart(2, "0");

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      data-initial={direct ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      onKeyDown={onKeyDown}
    >
      <article ref={panel} className={styles.panel}>
        <div className={styles.bar}>
          <button type="button" className={styles.close} onClick={requestClose} autoFocus>
            <span className="visually-hidden">{ui.close}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" />
            </svg>
          </button>
        </div>

        <div className={styles.gallery}>
          <ul ref={track} className={styles.track} onScroll={onScroll} aria-label={project.title}>
            {images.map((im, i) => (
              <li key={im.src} className={styles.slide} style={{ "--r": im.width / im.height }}>
                <figure ref={i === 0 ? hero : undefined}>
                  <Image
                    src={im.src}
                    alt={im.alt}
                    width={im.width}
                    height={im.height}
                    sizes="(max-width: 720px) 100vw, 80vw"
                    quality={80}
                    priority={i === 0}
                    data-kind={im.kind}
                  />
                </figure>
              </li>
            ))}
          </ul>
          <div className={styles.controls} data-fade>
            <p className={styles.caption}>
              <span className="mono">
                {pad(index + 1)} / {pad(images.length)}
              </span>
              <span>{images[index]?.caption}</span>
            </p>
            {images.length > 1 ? (
              <div className={styles.arrows}>
                <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={ui.prev}>
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  disabled={index === images.length - 1}
                  aria-label={ui.next}
                >
                  →
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className={styles.body} data-fade>
          <header className={styles.head}>
            <h2 id={titleId} className={styles.title}>
              {project.title}
            </h2>
            <p className={styles.sub}>
              {project.city}, {project.regionLabel} · {project.category}
            </p>
          </header>

          <dl className={styles.facts}>
            {project.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          <div className={styles.texts}>
            <section>
              <h3 className="label">{t.task}</h3>
              {project.task.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
            <section>
              <h3 className="label">{t.approach}</h3>
              {project.approach.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
          </div>

          <footer className={styles.foot}>
            <button type="button" className="tlink" onClick={requestClose}>
              <span className="arrow">←</span> {ui.back}
            </button>
            <button type="button" className={styles.share} onClick={share}>
              {copied ? ui.copied : ui.share}
            </button>
          </footer>
        </div>
      </article>
    </dialog>
  );
}
