# ZQD Verwaltung (Dashboard)

Eigene Anmeldung (E-Mail + Passwort), unabhängig vom GitHub-Konto. Das Dashboard schreibt über einen
GitHub-Schlüssel, der nur auf dieses Repository zugreifen darf.

Verwaltete Websites (siehe `src/lib/sites.js`): **Zooquariumdesign** und **Architekturgarage**. Jede Website hat ihren
eigenen Entwurf – Veröffentlichen oder Verwerfen betrifft immer nur die Seite, in der man gerade ist.

| Website | Entwurfs-Branch | Bereiche |
| --- | --- | --- |
| Zooquariumdesign | `entwurf` | Projekte, Startseite, Team & Partner, Texte, Kontaktdaten |
| Architekturgarage | `entwurf-architekturgarage` | Projekte, Team & Partner, Texte, Kontaktdaten |
| ZQD GmbH | `entwurf-zqd` | Bilder der Spirale, Kontaktdaten (Fußzeile, Links zu den Büros) |

Architekturgarage: Die Startseite zeigt automatisch die ersten Projekte der Projektliste (ohne Pläne als Titelbild);
Bild 7 von „Amazonia, Tropical Islands“ ist das große Bild auf der Startseite und der Footer-Hintergrund.

**Impressum und Datenschutzerklärung** sind für alle Websites gleich und liegen einmal in `packages/legal/legal.json`
(einfaches Markdown). Im Dashboard unter „Für alle Websites“ bearbeitbar; Speichern schreibt **direkt in `main`**
(ohne Entwurf und Vorschau), danach baut Vercel alle drei Websites neu.

## Ablauf

1. Änderungen speichern → sie landen als Commit auf dem Entwurfs-Branch der Website. Die Live-Seite bleibt unverändert.
2. Vercel baut daraus automatisch eine Vorschau (ca. 2 Minuten). Oben im Dashboard erscheint „Vorschau ansehen“.
3. „Veröffentlichen“ übernimmt den Entwurf in `main` → Vercel aktualisiert die Live-Seite. Der Branch `entwurf` wird gelöscht.
4. „Verwerfen“ löscht den Entwurf (alle Änderungen seit der letzten Veröffentlichung).

## Einrichtung

### 1. GitHub-Schlüssel

github.com → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token

- Repository access: **Only select repositories** → `zqd`
- Permissions → Repository permissions:
  - **Contents: Read and write**
  - **Commit statuses: Read-only** (für den Stand der Vorschau)
- Ablaufdatum nach Wunsch (danach einen neuen Schlüssel erzeugen und bei Vercel ersetzen)

### 2. Vercel-Projekt

Vercel → Add New → Project → Repository `zqd` importieren

- Root Directory: `apps/admin`
- Environment Variables:

| Name | Wert |
| --- | --- |
| `ADMIN_EMAIL` | E-Mail-Adresse für die Anmeldung |
| `ADMIN_PASSWORD` | Passwort (als „Sensitive“ markieren) |
| `SESSION_SECRET` | beliebige lange Zufallszeichenfolge (mind. 32 Zeichen) |
| `GITHUB_TOKEN` | der Schlüssel aus Schritt 1 |
| `GITHUB_REPO` | `stephanlukasewitz/zqd` |
| `LIVE_URL_ZOOQUARIUMDESIGN` | optional, Adresse der Live-Seite (Standard: https://zqd-taupe.vercel.app) |
| `VERCEL_PROJECT_ZOOQUARIUMDESIGN` | optional, Name des Vercel-Projekts der Website (Standard: `zqd`) |
| `LIVE_URL_ARCHITEKTURGARAGE` | optional, Adresse der Live-Seite (Standard: https://architekturgarage.vercel.app) |
| `VERCEL_PROJECT_ARCHITEKTURGARAGE` | optional, Name des Vercel-Projekts der Architekturgarage (Standard: `architekturgarage`) |
| `LIVE_URL_ZQD` | optional, Adresse der Live-Seite der ZQD GmbH (Standard: https://zqd-ib5q.vercel.app) |
| `VERCEL_PROJECT_ZQD` | optional, Name des Vercel-Projekts der ZQD GmbH (Standard: `zqd-gmbh`) |

Statt `ADMIN_PASSWORD` kann auch nur ein Hash hinterlegt werden: `pnpm --filter admin passwort` → `ADMIN_PASSWORD_HASH`.

## Lokal entwickeln

`apps/admin/.env.local` mit `CONTENT_BACKEND=local` → Änderungen werden direkt in die Dateien im Repository geschrieben.

```bash
pnpm --filter admin dev
```

Vercel-Projekt: `zqd-admin`.
