// ═══════════════════════════════════════════════════════════════════
// DIENST: Globale Fehlerüberwachung
//
// Fängt alles, was an React vorbei passiert, und schreibt es strukturiert
// ins Protokoll:
//   - window "error"             → Laufzeitfehler + fehlgeschlagene Ressourcen
//                                  (Bild, Video, Skript; Capture-Phase nötig)
//   - "unhandledrejection"       → vergessene Promise-Fehler
//   - "vite:preloadError"        → veraltete Chunks nach Deploy (Selbstheilung)
//   - "securitypolicyviolation"  → CSP-Verstöße (wichtig für eine Security-Seite)
//
// Doppelte Meldungen werden in einem kurzen Fenster zusammengefasst, damit
// eine Fehlerschleife die Konsole nicht flutet. Idempotent: mehrfaches
// Starten installiert die Handler nur einmal.
// ═══════════════════════════════════════════════════════════════════

import { protokollEintraege, protokollExport, protokollFuer, SITZUNGS_KENNUNG } from "./protokoll";
import { neuLadenGegenStaleChunk } from "../app/chunkSelbstheilung";

const log = protokollFuer("ueberwachung");
const DUPLIKAT_FENSTER_MS = 5_000;
const zuletztGemeldet = new Map<string, number>();
let gestartet = false;

/** URL ohne Query-String und Fragment: dort stecken oft Token oder E-Mails. */
export function ohneAbfrage(adresse: string): string {
  return adresse.split(/[?#]/)[0] ?? "";
}

/** true, wenn dieselbe Meldung gerade erst protokolliert wurde. */
export function istDuplikat(schluessel: string, jetzt = Date.now()): boolean {
  const zuletzt = zuletztGemeldet.get(schluessel);
  zuletztGemeldet.set(schluessel, jetzt);
  if (zuletztGemeldet.size > 100) zuletztGemeldet.clear();
  return zuletzt !== undefined && jetzt - zuletzt < DUPLIKAT_FENSTER_MS;
}

function beiFehlerEreignis(ereignis: Event): void {
  // Ressourcen-Fehler (img/video/script) haben kein ErrorEvent, sondern ein Ziel-Element.
  if (!(ereignis instanceof ErrorEvent)) {
    const ziel = ereignis.target as (HTMLElement & { src?: string; currentSrc?: string }) | null;
    if (!ziel || ziel === (window as unknown as HTMLElement)) return;
    const quelle = ohneAbfrage(ziel.currentSrc || ziel.src || "");
    if (istDuplikat(`ressource:${quelle}`)) return;
    log.warnung("Ressource konnte nicht geladen werden", { element: ziel.tagName?.toLowerCase(), quelle });
    return;
  }
  const schluessel = `laufzeit:${ereignis.message}:${ereignis.filename}:${ereignis.lineno}`;
  if (istDuplikat(schluessel)) return;
  log.fehler("Unbehandelter Laufzeitfehler", {
    nachricht: ereignis.message,
    datei: ohneAbfrage(ereignis.filename),
    zeile: ereignis.lineno,
    spalte: ereignis.colno,
    fehler: ereignis.error,
    pfad: window.location.pathname,
  });
}

function beiPromiseFehler(ereignis: PromiseRejectionEvent): void {
  const grund = ereignis.reason;
  const nachricht = grund instanceof Error ? grund.message : String(grund);
  if (istDuplikat(`promise:${nachricht}`)) return;
  log.fehler("Unbehandelter Promise-Fehler", { grund, pfad: window.location.pathname });
}

function beiChunkFehler(ereignis: Event): void {
  log.warnung("Veralteter Code-Chunk erkannt: Seite wird einmalig neu geladen", {
    pfad: window.location.pathname,
    detail: (ereignis as Event & { payload?: unknown }).payload,
  });
  neuLadenGegenStaleChunk();
}

function beiRichtlinienVerstoss(ereignis: SecurityPolicyViolationEvent): void {
  if (istDuplikat(`csp:${ereignis.violatedDirective}:${ereignis.blockedURI}`)) return;
  log.warnung("Content-Security-Policy hat etwas blockiert", {
    direktive: ereignis.violatedDirective,
    blockiert: ohneAbfrage(ereignis.blockedURI),
    quelle: ohneAbfrage(ereignis.sourceFile),
  });
}

/** Installiert alle globalen Handler (genau einmal). */
export function starteFehlerUeberwachung(): void {
  if (gestartet || typeof window === "undefined") return;
  gestartet = true;

  window.addEventListener("error", beiFehlerEreignis, true);
  window.addEventListener("unhandledrejection", beiPromiseFehler);
  window.addEventListener("vite:preloadError", beiChunkFehler);
  document.addEventListener("securitypolicyviolation", beiRichtlinienVerstoss);

  // Debug-Zugang in der Browser-Konsole, ohne Daten nach außen zu senden.
  Object.defineProperty(window, "__protokoll", {
    value: Object.freeze({ eintraege: protokollEintraege, export: protokollExport, sitzung: SITZUNGS_KENNUNG }),
    configurable: true,
  });

  log.info("Fehlerüberwachung aktiv", { sitzung: SITZUNGS_KENNUNG, modus: import.meta.env.MODE });
}
