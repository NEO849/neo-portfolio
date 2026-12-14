<div align="center">

<img src="public/medien/heldenbild.png" alt="FREE DATA Solutions: Sicherheit für KI-Systeme und Web-Anwendungen" width="900">

### Firmenwebseite &amp; OSINT-Analyseplattform

**Penetrationstests · KI-Sicherheit · sichere Automation · Nürnberg**

Eine in Eigenregie gebaute Web-Anwendung mit einer echten, live betriebenen
OSINT-Intelligence-Suite — vom React-Frontend bis zur gehärteten FastAPI auf eigenem Server.

[![Live](https://img.shields.io/badge/live-www.f3--data--solutions.com-c98b3c?style=flat-square)](https://www.f3-data-solutions.com)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com)
[![Security Headers](https://img.shields.io/badge/securityheaders-A%2B-2ea44f?style=flat-square)](https://securityheaders.com/?q=www.f3-data-solutions.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

</div>

---

## Über das Projekt

`neo-portfolio` ist die Codebasis hinter **[www.f3-data-solutions.com](https://www.f3-data-solutions.com)** —
der Firmenwebseite von **FREE DATA Solutions** (Inhaber Michael Fleps, Nürnberg).

Es ist bewusst kein Baukasten-Template, sondern eine durchgehend selbst entwickelte Anwendung mit
zwei Herzstücken:

- ein **Frontend** auf aktuellem Stand (React 19 · Vite 7 · TypeScript strict · Tailwind · Framer Motion),
  mit eigener MCVM-Architektur, kalmer Bewegungssprache und einem von Grund auf gehärteten Sicherheitsprofil;
- eine **live betriebene OSINT-Analyseplattform** — ein FastAPI-Backend auf eigenem VPS, das über 20 offene
  Datenquellen anzapft und Funde samt Beziehungen als interaktiven, komplett selbst gerechneten Graph darstellt.

> Alle OSINT-Werkzeuge arbeiten ausschließlich mit **öffentlich zugänglichen** Quellen, ohne dauerhafte
> Speicherung und mit maschinenlesbarer DSGVO-Transparenz je Werkzeug.

### Neu: Firmenauftritt (Branch `feat/firmenauftritt`)

| Bereich | Was | Wo |
|---|---|---|
| **Live-Angriffsflächen-Karte** | Interaktiver Hero: Eine Prüf-Linse folgt der Maus (mobil: Automatik-Bahn) über ein Netz aus Systemen, erfasste Knoten werden geprüft, Befunde bekommen ein Fadenkreuz. Zähler kommen direkt aus der Simulation. Canvas 2D, pausiert unsichtbar, `prefers-reduced-motion` = statisches Bild. | `src/bausteine/AngriffsflaechenKarte.tsx`, `src/hilfsmittel/pruefLinse.ts` |
| **Systemfilm (Remotion)** | Deterministischer 12-s-Loop (`medien/systemfilm/export/systemfilm.mp4`) + README-Hero + Social-Vorschau aus **derselben Netz-Logik** wie die Live-Karte. Ein Befehl rendert alles, mit Protokoll und Abnahme. | `medien/systemfilm/` (`bash rendern.sh`), `src/hilfsmittel/angriffsflaeche.ts` |
| **Firmen-Startseite** | Hero → Leistungen → Ablauf (5 Phasen, BSI-orientiert) → Belege (aus Referenz-Daten berechnet) → Grundsätze → Ansprechpartner + Aufruf. Kein Profilbild auf der Startseite (klein im Impressum). | `src/views/firma/`, `src/models/firmaDaten.ts` |
| **Design-System** | Warmes Graphit + **ein** Bernstein-Akzent, kantige Radien (max. 8 px), kein Blau/Lila-Glow, kein Verlaufstext, Auswahl/Scrollbalken/Fokus mitgethemt. Zentral über Tokens, alle Unterseiten ziehen mit. | `tailwind.config.js`, `src/gestaltung/global.css` |
| **Protokoll & Fehlermanagement** | Strukturiertes Logging (Stufen, Bereich, Sitzungs-ID, Ringpuffer 200), PII-/Token-Maskierung, globale Überwachung (Laufzeit, Promise, Ressourcen, CSP, Stale-Chunks), Fehler-Referenz `F-XXXX` in der Fehlergrenze. Debug: `window.__protokoll.eintraege()`. | `src/dienste/protokoll.ts`, `src/dienste/fehlerUeberwachung.ts` |

```bash
# Systemfilm + Standbilder neu rendern (Ausgabe: public/medien/)
cd medien/systemfilm && npm ci && bash rendern.sh
# Vorschau-Build mit Hash-Routing (statisches Hosting ohne Rewrites)
VITE_ROUTER=hash npm run build
```

### Inhalt

[Highlights](#highlights) ·
[OSINT-Lab](#osint-lab--die-analyseplattform) ·
[Architektur](#architektur) ·
[Tech-Stack](#tech-stack) ·
[Security](#security--qualität) ·
[Entwicklung](#lokale-entwicklung) ·
[Deployment](#deployment) ·
[Struktur](#projektstruktur) ·
[Autor](#autor) ·
[Lizenz](#lizenz)

---

## Highlights

- 🕸️ **Selbst gerechneter Intelligence-Graph.** Der Maltego-Style-Beziehungsgraph
  (`src/bausteine/OsintGraph.tsx`) ist **reines SVG mit eigenem Force-Layout-Solver** —
  kein d3, kein cytoscape, kein WebGL. Knoten, Kanten und Physik von Hand.
- 🔭 **Echtes OSINT-Backend, kein Mock.** Eine FastAPI auf eigenem VPS bündelt **8 Analyse-Werkzeuge +
  Orchestrator** über 20+ öffentliche Quellen (HIBP, Shodan, Censys, RIPEstat, crt.sh, C2PA …).
- 🛡️ **Security by Design.** 9 Härtungs-Header (`securityheaders.com` **A+**), strikte CSP, OWASP-Top-10-
  Selbstaudit im Repo, Secrets nur serverseitig, Honeypot + Rate-Limit am Kontaktweg.
- ⚙️ **Ernsthafte CI/CD.** 4 GitHub-Actions-Jobs (Build/Test · `npm audit`-Gate · `pip-audit` · `gitleaks`),
  Dependabot, Auto-Deploy auf Cloudflare Pages inkl. Preview-URLs pro Branch.
- 🎬 **Kalme, kontrollierte Bewegung.** Eigene Motion-Bibliothek (`src/bewegung`) auf Framer Motion,
  durchgehend `prefers-reduced-motion`-treu.
- 🧱 **Saubere Architektur.** MCVM-Schichtung mit einseitiger Abhängigkeit, self-healing Lazy-Loading
  gegen veraltete Chunks, 0× `any` im gesamten `src/`.

---

## OSINT-Lab · die Analyseplattform

Das Flaggschiff unter **[/osint-tools](https://www.f3-data-solutions.com/osint-tools)**: ein Ziel eingeben,
live gegen öffentliche Quellen prüfen, Ergebnisse als verständliche Karten **und** als Graph.
Alle API-Schlüssel liegen ausschließlich im Backend — der Client fragt anonym an.

| # | Werkzeug | Was es beantwortet | Quellen (Auszug) | Schlüssel |
|---|----------|--------------------|------------------|-----------|
| 1 | **Status prüfen** | Sind alle 8 Werkzeuge live &amp; einsatzbereit? | interne Health-Checks | — |
| 2 | **E-Mail Vollanalyse** | Taucht die Adresse in Leaks auf? Welche Profile &amp; Spuren? | HIBP · XposedOrNot · LeakCheck · Gravatar · Google-GAIA · EmailRep · MX/SPF/DMARC | keyless |
| 3 | **Soziale Präsenz** | Kompletter digitaler Fußabdruck eines Benutzernamens | WhatsMyName (600+) · Bluesky · GitHub · GitLab · Reddit · Mastodon · Keybase · HN · Dev.to | keyless |
| 4 | **Telefon-Analyse** | Land, Anbieter, Leitungstyp hinter einer Nummer | libphonenumber · NumVerify · HLR-Live-Status | teils Key |
| 5 | **Reverse Image** | Versteckte Foto-Daten (EXIF/GPS), Manipulations-Check | EXIF · pHash/aHash/dHash · C2PA/Content-Credentials · ELA | keyless |
| 6 | **Domain &amp; Shodan** | Wie gut ist die Domain abgesichert, welche Ports/CVEs? | DNS · WHOIS · Team-Cymru-ASN · Shodan InternetDB · VirusTotal | teils Key |
| 7 | **Subdomain-Recon** | Versteckte, oft übersehene Angriffsfläche | crt.sh (Cert-Transparency) · Wayback · CommonCrawl | keyless |
| 8 | **IP-Intel** | Wem gehört die IP, wie ist sie geroutet? | RIPEstat (RIPE NCC) · VirusTotal | teils Key |
| 9 | **Censys Host-Intel** | Dienste, Zertifikate, AS &amp; Abuse-Kontakte einer IP | Censys Platform | Key |
| ✴ | **Orchestrator** | Erkennt den Typ automatisch, führt passende Module aus und **pivotet** (E-Mail → Domain → ASN → IP), Ergebnis als Graph | alle relevanten Module | — |

**Transport &amp; Robustheit** (`src/dienste/osintApi.ts`): typisierter `fetch`-Client mit `AbortController`
(15 s Standard, 75 s für lange Scans), bis zu **3 Wiederholungen** mit exponentiellem Backoff, sauber
typisiertes Fehlermodell (`Apifehler`), In-Memory-Cache für die Transparenz-Deklaration.

> ⚠️ **Verantwortungsvoll gedacht.** Die Werkzeuge nutzen nur öffentliche Daten. Sensible Module
> (Telefon, Reverse Image) sind als solche gekennzeichnet; es gibt keine dauerhafte Speicherung, und jedes
> Werkzeug legt über den Endpoint `/transparenz` maschinenlesbar offen, welche Drittdienste es serverseitig kontaktiert (DSGVO Art. 13/14).

---

## Architektur

### System-Kontext

```mermaid
flowchart LR
    U([Besucher · Browser]) -->|HTTPS| CF[Cloudflare Pages<br/>React-App · react-router]
    CF -->|POST /api/kontakt| FN[Pages Function<br/>functions/api/kontakt.ts]
    FN -->|E-Mail| RS[(Resend)]
    CF -->|POST /api/v1/osint/*| API[FastAPI · uvicorn<br/>eigener VPS · api.cyp-hr.com]
    API --> SRC{{Öffentliche OSINT-Quellen<br/>HIBP · Shodan · Censys · RIPEstat · crt.sh · …}}
```

Das Frontend ist eine clientseitig gerenderte Web-Anwendung (React + react-router, rund zehn Bereiche/Routen),
statisch über Cloudflare Pages ausgeliefert. Es gibt **keine Sessions, kein Login, keine Nutzerdaten** — nur
zwei zustandslose Backend-Wege: das Kontaktformular (Cloudflare Pages Function → Resend) und die OSINT-API
(FastAPI auf eigenem Server, außerhalb dieses Repos betrieben).

### Frontend-Schichten (MCVM)

```mermaid
flowchart TD
    S[seiten/ · Routen + SEO-Meta] --> V[views/ · Bereichs-UI]
    V --> VM[viewmodels/ · Logik und Zustand]
    VM --> D[dienste/ · osintApi Client]
    VM --> M[models/ · Typen &amp; Daten]
    V -.nutzt.-> B[bausteine/ · UI-Primitives]
    V -.nutzt.-> BW[bewegung/ · Motion-System]
    D --> M
```

Einseitige Abhängigkeit `View → ViewModel → Dienste → Model`; Darstellung ist strikt von Daten/Logik
getrennt. Deutsche Domain-Ordnernamen sind bewusst Teil der Ubiquitous Language des Projekts.

### OSINT-Request-Flow

```mermaid
sequenceDiagram
    participant UI as OsintDemoView
    participant C as osintApi (Client)
    participant O as FastAPI Orchestrator
    participant Q as Module (parallel)
    UI->>C: Ziel eingeben
    C->>O: POST /orchestrator (Timeout + Retry/Backoff)
    O->>Q: Typ erkennen, passende Module ausführen
    Q-->>O: Funde + Pivots (E-Mail→Domain→ASN→IP)
    O-->>C: Ergebnis + graph{nodes, edges}
    C-->>UI: Karten-Report + Beziehungs-Graph (SVG)
```

### Projektbaum (verkürzt)

```
neo-portfolio/
├─ src/
│  ├─ app/          # Einstieg, Router, Provider, Chunk-Selbstheilung
│  ├─ seiten/       # Seiten (eine pro Route) + SEO-Meta
│  ├─ views/        # Bereichs-UI (Hero, OSINT-Demo, Security, …)
│  ├─ viewmodels/   # Logik & Zustand
│  ├─ dienste/      # osintApi — typisierter API-Client
│  ├─ models/       # Typen & Inhaltsdaten
│  ├─ bausteine/    # UI-Primitives (InfoKarte, Knopf, …) + osint/ + OsintGraph
│  ├─ bewegung/     # Motion-System (Varianten, Hooks, Effekte)
│  ├─ zustaende/    # globaler React-Context
│  └─ gestaltung/   # Fonts & globale Styles
├─ api/             # FastAPI-OSINT-Backend (separat auf VPS deployed)
├─ functions/       # Cloudflare Pages Function (Kontakt → Resend)
├─ public/          # statische Assets, _headers, _redirects
├─ docs/            # Sicherheits-Selbstaudit, Branch-Protection, README-Assets
└─ .github/         # CI + Deploy-Workflows, Dependabot
```

---

## Tech-Stack

**Frontend**

| Bereich | Technologie |
|---------|-------------|
| Framework | React `19.1` · react-router-dom `7.9` (BrowserRouter, clientseitig gerendert) |
| Build | Vite `7.1` · TypeScript `5.9` (`strict`) |
| Styling | Tailwind CSS `3.4` · PostCSS · Autoprefixer |
| Motion | Framer Motion `12.23` (reduced-motion-treu) |
| SEO | react-helmet-async `3.0` (per-Route-Meta) |
| Fonts | `@fontsource` Manrope · Inter · JetBrains Mono (self-hosted, kein CDN) |
| Tests | Vitest `4.1` · Testing-Library · jsdom |

**Backend** (`api/`, FastAPI auf eigenem VPS)

| Bereich | Technologie |
|---------|-------------|
| API | FastAPI ≥ `0.135` · uvicorn · slowapi (Rate-Limit) · Pydantic 2 |
| Netz/Analyse | httpx · dnspython · python-whois · phonenumbers |
| Bild-Forensik | Pillow · ImageHash · c2pa-python · defusedxml |
| Betrieb | systemd-Unit, gehärtet (NoNewPrivileges, ProtectSystem=strict, Memory/CPU-Limits) |

**Infrastruktur & CI**

| Bereich | Technologie |
|---------|-------------|
| Hosting | Cloudflare Pages (Projekt `f3-portfolio`) · Push auf `main` = Auto-Deploy |
| Kontakt | Cloudflare Pages Function → Resend |
| CI | GitHub Actions: Build/Test · `npm audit`-Gate · `pip-audit` · `gitleaks` |
| Wartung | Dependabot (npm + Actions, wöchentlich) |

---

## Security &amp; Qualität

Sicherheit ist Teil des Designs, nicht nachträglich. Der vollständige **OWASP-Top-10-Selbstaudit** liegt
im Repo: [`docs/sicherheits-selbstaudit.md`](docs/sicherheits-selbstaudit.md) (Ergebnis **9× ✅, 1× ⚠️**).

- **Header-Härtung:** 9 Sicherheits-Header live, `securityheaders.com` **A+** — strikte CSP
  (`script-src 'self'`, kein Inline-/eval-JS), `X-Frame-Options: DENY`, `frame-ancestors 'none'`,
  `HSTS … preload`, restriktive `Permissions-Policy`, COOP/CORP `same-origin`, `Server`-Header entfernt
  (`public/_headers`).
- **Kontakt-Funktion gehärtet:** strikte CORS-Allowlist, Honeypot-Feld, 10 KB Body-Cap, Längen-/Format-Limits,
  8 s Timeout, Methoden-Whitelist, Trace-IDs statt sensibler Logs.
- **Secrets:** ausschließlich als Server-ENV; `.env*` ist gitignored, `gitleaks` scannt die ganze Historie.
- **Abhängigkeiten:** `npm audit`-Gate (Prod-Deps, high+) und `pip-audit` als CI-Pflicht; Dependabot hält alles frisch.
- **Code-Hygiene:** TypeScript `strict`, **0× `any`** in `src/`, Vitest-Tests im Frontend + pytest im Backend.

---

## Lokale Entwicklung

**Voraussetzungen:** Node.js `20+` und npm. (Optional für das OSINT-Backend: Python `3.12`.)

```bash
# Frontend
npm ci
npm run dev        # Dev-Server auf http://localhost:3000
npm run test       # Vitest (Watch);  npm run test:run für einen Durchlauf
npm run typecheck  # tsc --noEmit
npm run build      # tsc -b && vite build  ->  dist/
npm run preview    # Produktions-Build lokal ansehen (Port 4173)
```

**Umgebungsvariable (Frontend):** `VITE_OSINT_API_URL` — Basis-URL der OSINT-API.
Ohne Angabe greift der Fallback `https://api.cyp-hr.com`. Backend-Schlüssel (NumVerify, VirusTotal,
Censys) leben ausschließlich serverseitig, nie im Client-Bundle.

```bash
# OSINT-Backend (optional, lokal)
cd api
pip install -r requirements.txt
uvicorn main:app --reload   # FastAPI auf http://localhost:8000
```

---

## Deployment

Cloudflare Pages, vollautomatisch:

- **Push auf `main`** → Production-Deploy auf `www.f3-data-solutions.com`.
- **Push auf jeden anderen Branch / PR** → Preview-Deploy unter einer `*.pages.dev`-URL (als PR-Kommentar).

Die Pipeline (`.github/workflows/deploy-pages.yml`) läuft `tsc --noEmit` → `vite build` → `wrangler pages deploy`.
SPA-Routing über `public/_redirects` (`/* → /index.html 200`), Cache-Regeln über `public/_headers`
(`index.html` immer revalidieren, gehashte Assets `immutable`, 1 Jahr).

---

## Projektstruktur

Kurz erklärt, weil die Ordnernamen bewusst deutsch sind:

| Ordner | Rolle |
|--------|-------|
| `seiten/` | Seiten — je eine pro Route, setzt SEO-Meta |
| `views/` | Sichtbare Bereichs-UI |
| `viewmodels/` | Logik &amp; Zustand hinter den Views |
| `dienste/` | Services — v. a. der OSINT-API-Client |
| `models/` | Typen &amp; Inhaltsdaten |
| `bausteine/` | Wiederverwendbare UI-Primitives (+ `osint/`, `OsintGraph`) |
| `bewegung/` | Bewegungs-/Animations-System |
| `zustaende/` | Globaler App-Zustand (React-Context) |
| `gestaltung/` | Schriften &amp; globale Styles |

---

## Autor

**Michael Fleps** — FREE DATA Solutions, Nürnberg
KI-Automation &amp; Integration · gehärtete Linux-Infrastruktur · Security mit Angreifer-Blick.

🌐 [www.f3-data-solutions.com](https://www.f3-data-solutions.com) · 🐙 [github.com/NEO849](https://github.com/NEO849)

---

## Lizenz

Veröffentlicht unter der **MIT-Lizenz** — siehe [`LICENSE`](LICENSE).

<sub>Die OSINT-Werkzeuge dienen der Analyse öffentlich zugänglicher Informationen im Rahmen der geltenden
Gesetze. Namen von Drittdiensten und -quellen gehören ihren jeweiligen Eigentümern.</sub>
