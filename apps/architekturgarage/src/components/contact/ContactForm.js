"use client";

import Link from "next/link";
import { useActionState } from "react";
import { localize } from "@/i18n/config";
import { sendInquiry } from "@/server/contact";
import styles from "./ContactForm.module.css";

// C02/C03: Anfrageformular; Bestätigung erscheint erst nach nachweislich erfolgreichem Versand.
export default function ContactForm({ t, email, lang }) {
  const [state, action, pending] = useActionState(sendInquiry, null);
  const v = state?.values || {};
  const e = state?.errors || {};

  if (state?.ok) {
    return (
      <div className={styles.success} role="status">
        <svg className={styles.check} viewBox="0 0 240 40" aria-hidden="true">
          <path d="M0 20 H200" />
          <rect x="206" y="14" width="12" height="12" />
        </svg>
        <p className={styles.successTitle}>{t.thanks}</p>
        <p>{t.thanksText}</p>
      </div>
    );
  }

  return (
    <form action={action} className={styles.form} noValidate>
      <input type="hidden" name="lang" value={lang} />
      {state?.error && (
        <p className={styles.formError} role="alert">
          {state.error}{" "}
          <a href={`mailto:${email}`} className={styles.inline}>
            {email}
          </a>
        </p>
      )}

      <Field label={t.name} name="name" required error={e.name} defaultValue={v.name} autoComplete="name" />
      <Field
        label={t.company}
        name="company"
        optional={t.optional}
        defaultValue={v.company}
        autoComplete="organization"
      />
      <Field
        label={t.email}
        name="email"
        type="email"
        required
        error={e.email}
        defaultValue={v.email}
        autoComplete="email"
        inputMode="email"
        half
      />
      <Field
        label={t.phone}
        name="phone"
        type="tel"
        optional={t.optional}
        defaultValue={v.phone}
        autoComplete="tel"
        half
      />
      <Field label={t.location} name="location" optional={t.optional} defaultValue={v.location} />

      <fieldset className={styles.types}>
        <legend>{t.type}</legend>
        <div>
          {Object.entries(t.types).map(([value, label]) => (
            <label key={value} className={styles.chip}>
              <input type="radio" name="type" value={value} defaultChecked={v.type === value} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label={t.message} name="message" required error={e.message} defaultValue={v.message} textarea />

      {/* Honeypot – für Menschen unsichtbar */}
      <div className={styles.hp} aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className={styles.consent} data-error={e.consent ? "" : undefined}>
        <input type="checkbox" name="consent" aria-describedby={e.consent ? "err-consent" : undefined} />
        <span className={styles.box} aria-hidden="true" />
        <span>
          {t.consentA ? `${t.consentA} ` : null}
          <Link href={localize("/datenschutz", lang)} className={styles.inline}>
            {t.consentLink}
          </Link>{" "}
          {t.consentB} *
        </span>
      </label>
      {e.consent && (
        <p id="err-consent" className={styles.error}>
          {e.consent}
        </p>
      )}

      <div className={styles.submitRow}>
        <p className={styles.req}>{t.required}</p>
        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? t.sending : t.send}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}

function Field({ label, name, required, optional, error, textarea, half, ...rest }) {
  const id = `f-${name}`;
  const Tag = textarea ? "textarea" : "input";
  return (
    <div className={`${styles.field} ${half ? styles.half : ""}`} data-error={error ? "" : undefined}>
      <label htmlFor={id}>
        {label}
        {required ? " *" : ""}
        {optional ? <span className={styles.opt}> ({optional})</span> : null}
      </label>
      <Tag
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `err-${name}` : undefined}
        rows={textarea ? 6 : undefined}
        {...(textarea ? {} : { type: rest.type || "text" })}
        {...rest}
      />
      {error && (
        <p id={`err-${name}`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
