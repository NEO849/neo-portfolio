// ═══════════════════════════════════════════════════════════════════
// DIENST: Protokoll (zentrales, strukturiertes Logging)
//
// Warum: Verstreute console.log-Aufrufe sind beim Debuggen wertlos, weil
// Zeit, Ort und Zusammenhang fehlen. Dieser Dienst schreibt JEDEN Eintrag
// gleich aufgebaut: Zeitstempel, Stufe, Bereich, Meldung, Kontext, Sitzung.
//
// Eigenschaften:
//   - Stufen: fein < info < warnung < fehler (Mindest-Stufe einstellbar)
//   - Sitzungs-Kennung: alle Einträge eines Seitenbesuchs gehören zusammen
//   - Ringpuffer (letzte 200 Einträge) für Fehlerberichte, ohne Speicherleck
//   - Datenschutz: E-Mail-Adressen, Telefonnummern und Token werden VOR dem
//     Speichern maskiert. Nichts verlässt das Gerät (kein externer Versand).
//   - Fehler-Referenz: jeder Fehler bekommt eine kurze ID (z. B. "F-7K2Q"),
//     die der Nutzer nennen kann und die im Puffer wiederzufinden ist.
//
// Entwicklung: lesbare, farbige Konsole. Produktion: nur warnung + fehler.
// Debug-Hilfe im Browser: window.__protokoll.eintraege() / .export()
// Bewusst auch in Produktion: Nennt ein Besucher eine Fehler-Referenz, lässt
// sich der Eintrag auf seinem Gerät wiederfinden. Der Puffer enthält nur
// maskierte Daten und verlässt das Gerät nie.
// ═══════════════════════════════════════════════════════════════════

export type ProtokollStufe = "fein" | "info" | "warnung" | "fehler";

export interface ProtokollEintrag {
  readonly zeit: string;                     // ISO-8601, UTC
  readonly stufe: ProtokollStufe;
  readonly bereich: string;                  // z. B. "osint-api", "fehlergrenze"
  readonly meldung: string;
  readonly kontext?: Record<string, unknown>;
  readonly referenz?: string;                // nur bei Fehlern gesetzt
  readonly sitzung: string;
}

const STUFEN_RANG: Record<ProtokollStufe, number> = { fein: 10, info: 20, warnung: 30, fehler: 40 };
const PUFFER_GROESSE = 200;
const MAX_TEXT_LAENGE = 2000;

const KONSOLEN_STIL: Record<ProtokollStufe, string> = {
  fein: "color:#776f64",
  info: "color:#a39b8f",
  warnung: "color:#f5b544",
  fehler: "color:#f1646c;font-weight:600",
};

// ─── Hilfen: Kennungen ──────────────────────────────────────────────

const ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne 0/O/1/I: am Telefon eindeutig

function zufallsKennung(laenge: number): string {
  const werte = new Uint32Array(laenge);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(werte);
  } else {
    for (let index = 0; index < laenge; index++) werte[index] = Math.floor(Math.random() * 2 ** 32);
  }
  return Array.from(werte, (wert) => ZEICHEN[wert % ZEICHEN.length]).join("");
}

/** Kurze, vorlesbare Fehler-Referenz, z. B. "F-7K2Q". */
export function neueFehlerReferenz(): string {
  return `F-${zufallsKennung(4)}`;
}

// ─── Hilfen: Datenschutz-Maskierung ─────────────────────────────────

const MUSTER_EMAIL = /[A-Z0-9._%+-]+(?:@|%40)[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Telefon: nur mit Ländervorwahl (+49 …) oder führender 0 → Datumsangaben
// wie "2026-12-14" und reine Zahlen bleiben lesbar.
const MUSTER_TELEFON = /(?:\+\d{1,3}|\b0)[\d\s/()-]{7,}\d/g;
// Token: mind. 24 Zeichen UND Ziffern UND Buchstaben (lange deutsche Wörter
// bleiben stehen), optional JWT-Punkte und "Bearer"-Präfix.
const MUSTER_TOKEN = /\b(?:Bearer\s+)?(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{24,}(?:\.[A-Za-z0-9_-]+)*/g;
const SENSIBLE_SCHLUESSEL = /pass(wort|word)?|token|secret|geheim|api[-_]?key|authori[sz]ation|^auth$|cookie|session|^sid$|jwt|credential|e-?mail|bearer|iban/i;

/** Maskiert personenbezogene Daten und Geheimnisse in einem Text. */
export function maskiereText(text: string): string {
  return text
    .slice(0, MAX_TEXT_LAENGE)
    .replace(MUSTER_EMAIL, "[email]")
    .replace(MUSTER_TOKEN, "[token]")
    .replace(MUSTER_TELEFON, "[telefon]");
}

/** Maskiert rekursiv (begrenzte Tiefe) alle Werte eines Kontext-Objekts. */
export function maskiereKontext(wert: unknown, tiefe = 0): unknown {
  if (tiefe > 4) return "[zu tief]";
  if (typeof wert === "string") return maskiereText(wert);
  if (wert instanceof Error) {
    return { name: wert.name, nachricht: maskiereText(wert.message), stapel: maskiereText(wert.stack ?? "") };
  }
  if (Array.isArray(wert)) return wert.slice(0, 50).map((eintrag) => maskiereKontext(eintrag, tiefe + 1));
  if (wert && typeof wert === "object") {
    const ergebnis: Record<string, unknown> = {};
    for (const [schluessel, inhalt] of Object.entries(wert as Record<string, unknown>)) {
      ergebnis[schluessel] = SENSIBLE_SCHLUESSEL.test(schluessel) ? "[entfernt]" : maskiereKontext(inhalt, tiefe + 1);
    }
    return ergebnis;
  }
  return wert;
}

// ─── Kern ───────────────────────────────────────────────────────────

interface ProtokollEinstellung {
  mindestStufe: ProtokollStufe;
  konsole: boolean;
}

const istEntwicklung = typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);

const einstellung: ProtokollEinstellung = {
  mindestStufe: istEntwicklung ? "fein" : "warnung",
  konsole: import.meta.env?.MODE !== "test",
};

const sitzungsKennung = zufallsKennung(6);
const puffer: ProtokollEintrag[] = [];
const zuhoerer = new Set<(eintrag: ProtokollEintrag) => void>();

function schreibe(stufe: ProtokollStufe, bereich: string, meldung: string, kontext?: Record<string, unknown>): ProtokollEintrag {
  const eintrag: ProtokollEintrag = {
    zeit: new Date().toISOString(),
    stufe,
    bereich,
    meldung: maskiereText(meldung),
    kontext: kontext ? (maskiereKontext(kontext) as Record<string, unknown>) : undefined,
    referenz: stufe === "fehler" ? neueFehlerReferenz() : undefined,
    sitzung: sitzungsKennung,
  };

  // Der Ringpuffer sammelt IMMER (auch unter der Mindest-Stufe), damit ein
  // Fehlerbericht die Vorgeschichte enthält. Nur die Konsole wird gefiltert.
  puffer.push(eintrag);
  if (puffer.length > PUFFER_GROESSE) puffer.shift();

  if (einstellung.konsole && STUFEN_RANG[stufe] >= STUFEN_RANG[einstellung.mindestStufe]) {
    const kopf = `%c[${eintrag.zeit.slice(11, 23)}] ${stufe.toUpperCase()} ${bereich}${eintrag.referenz ? ` ${eintrag.referenz}` : ""}`;
    const ausgabe = stufe === "fehler" ? console.error : stufe === "warnung" ? console.warn : console.info;
    // eslint-disable-next-line no-console
    ausgabe(kopf, KONSOLEN_STIL[stufe], eintrag.meldung, eintrag.kontext ?? "");
  }

  for (const empfaenger of zuhoerer) {
    try {
      empfaenger(eintrag);
    } catch {
      // Ein defekter Zuhörer darf das Logging selbst nie zum Absturz bringen.
    }
  }
  return eintrag;
}

export interface BereichsProtokoll {
  fein(meldung: string, kontext?: Record<string, unknown>): void;
  info(meldung: string, kontext?: Record<string, unknown>): void;
  warnung(meldung: string, kontext?: Record<string, unknown>): void;
  /** Gibt die Fehler-Referenz zurück, damit sie der Nutzer angezeigt bekommt. */
  fehler(meldung: string, kontext?: Record<string, unknown>): string;
}

/**
 * Liefert einen Logger für einen festen Bereich.
 * Beispiel: const log = protokollFuer("osint-api"); log.info("Suche gestartet", { typ });
 */
export function protokollFuer(bereich: string): BereichsProtokoll {
  return {
    fein: (meldung, kontext) => void schreibe("fein", bereich, meldung, kontext),
    info: (meldung, kontext) => void schreibe("info", bereich, meldung, kontext),
    warnung: (meldung, kontext) => void schreibe("warnung", bereich, meldung, kontext),
    fehler: (meldung, kontext) => schreibe("fehler", bereich, meldung, kontext).referenz ?? "",
  };
}

// ─── Steuerung & Auswertung ─────────────────────────────────────────

export function setzeMindestStufe(stufe: ProtokollStufe): void {
  einstellung.mindestStufe = stufe;
}

export function setzeKonsole(aktiv: boolean): void {
  einstellung.konsole = aktiv;
}

/** Kopie des Ringpuffers (neueste zuletzt). */
export function protokollEintraege(): readonly ProtokollEintrag[] {
  return [...puffer];
}

/** Gesamter Puffer als JSON-Text, z. B. zum Anhängen an eine Fehlermeldung. */
export function protokollExport(): string {
  return JSON.stringify({ sitzung: sitzungsKennung, erstellt: new Date().toISOString(), eintraege: puffer }, null, 2);
}

/** Meldet sich für neue Einträge an. Rückgabe: Abmelde-Funktion. */
export function protokollAbonnieren(empfaenger: (eintrag: ProtokollEintrag) => void): () => void {
  zuhoerer.add(empfaenger);
  return () => zuhoerer.delete(empfaenger);
}

/** Nur für Tests: Puffer leeren. */
export function protokollZuruecksetzen(): void {
  puffer.length = 0;
}

export const SITZUNGS_KENNUNG = sitzungsKennung;
