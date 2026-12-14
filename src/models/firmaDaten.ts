// ═══════════════════════════════════════════════════════════════════
// MODEL: Firmenauftritt (Startseite), Single Source of Truth
//
// Inhaltliche Leitlinien (Ergebnis der Recherche, Dez. 2026):
//   - Die Marke spricht, der Inhaber steht mit Namen dahinter. KEIN
//     vorgetäuschtes Team, kein "Geschäftsführer" (Einzelunternehmen).
//   - Ablauf orientiert am BSI-Praxisleitfaden für Penetrationstests.
//   - Kein Test ohne schriftliche Freigabe (§§ 202a-c StGB): steht sichtbar.
//   - Belege aus Bug-Bounty/Wettbewerben sind ehrlich als solche benannt,
//     nicht als Kundenreferenzen (§ 5 UWG, keine Irreführung).
//   - Keine Gedankenstriche im sichtbaren Text (Hausstil-Bann), nur "-".
// ═══════════════════════════════════════════════════════════════════

import { REPORTE, WEITERE_BEFUNDE, type Schwere } from "./referenzenDaten";

export const FIRMA = {
  marke: "FREE DATA Solutions",
  inhaber: "Michael Fleps",
  rolle: "Inhaber",
  ort: "Nürnberg",
  einsatzgebiet: "remote im DACH-Raum",
  zeileOben: "IT-Sicherheit aus Nürnberg",
  schlagzeile: "Schwachstellen finden, bevor es ein Angreifer tut.",
  einleitung:
    "Penetrationstests für Web-Anwendungen und APIs, Sicherheits-Checks für KI-Systeme und sichere Automation für den Mittelstand. Inhabergeführt aus Nürnberg, remote im DACH-Raum.",
} as const;

/** Kurze Vertrauens-Zeile direkt unter dem Hero. Jede Aussage muss belegbar sein. */
export const VERSPRECHEN: readonly string[] = [
  "Kein Test ohne schriftliche Freigabe",
  "Festpreis nach kostenlosem Scoping",
  "Bericht mit konkreter Behebung",
  "Nachtest inklusive",
];

// ─── Ablauf ─────────────────────────────────────────────────────────

export interface AblaufPhase {
  readonly nummer: string;
  readonly titel: string;
  readonly text: string;
  readonly ergebnis: string;
}

export const ABLAUF: readonly AblaufPhase[] = [
  {
    nummer: "01",
    titel: "Erstgespräch",
    text: "30 Minuten, kostenlos. Was soll geprüft werden, was steht auf dem Spiel, welche Systeme gehören Ihnen und welche einem Dienstleister.",
    ergebnis: "Klarheit, ob sich ein Test lohnt",
  },
  {
    nummer: "02",
    titel: "Freigabe und Umfang",
    text: "Prüfumfang, Zeitfenster, Ausschlüsse und Notfallkontakt werden schriftlich festgehalten und von Ihnen unterschrieben. Auf Wunsch mit NDA.",
    ergebnis: "Festpreis und unterschriebene Freigabe",
  },
  {
    nummer: "03",
    titel: "Prüfung",
    text: "Eine eigene Pipeline erfasst die Angriffsfläche automatisiert und priorisiert. Jeder Treffer wird danach von Hand verifiziert, ohne Scanner-Flut.",
    ergebnis: "Nachgewiesene Befunde statt Vermutungen",
  },
  {
    nummer: "04",
    titel: "Bericht und Besprechung",
    text: "Jeder Befund mit Schweregrad, Nachweis und konkreter Behebung. Dazu eine Management-Zusammenfassung und ein Termin, in dem alles erklärt wird.",
    ergebnis: "Ein Bericht, mit dem Ihr Team arbeiten kann",
  },
  {
    nummer: "05",
    titel: "Nachtest",
    text: "Nach der Behebung wird geprüft, ob die Lücken wirklich geschlossen sind. Das Ergebnis wird im Bericht bestätigt.",
    ergebnis: "Belegbar geschlossene Lücken",
  },
];

// ─── Grundsätze (Arbeitsweise) ──────────────────────────────────────

export interface Grundsatz {
  readonly titel: string;
  readonly text: string;
}

export const GRUNDSAETZE: readonly Grundsatz[] = [
  {
    titel: "Erst die Freigabe, dann der Test",
    text: "Ohne unterschriebene Erlaubnis wird kein System angefasst. Das schützt Sie und ist rechtlich zwingend.",
  },
  {
    titel: "Belege statt Scanner-Listen",
    text: "Gemeldet wird, was nachweisbar ausnutzbar ist. Mit Schritten zum Nachvollziehen und einer Einstufung, die der Wirklichkeit entspricht.",
  },
  {
    titel: "Vertraulichkeit als Standard",
    text: "Ergebnisse gehen nur an die benannten Ansprechpartner. Öffentlich gezeigte Befunde sind immer anonymisiert.",
  },
  {
    titel: "Eigene Werkzeuge, offen gelegt",
    text: "Die Prüf-Pipeline ist selbst gebaut und im Labor dokumentiert. Sie sehen, womit gearbeitet wird.",
  },
];

// ─── Belege (aus den Referenz-Daten berechnet, nie von Hand gepflegt) ──

export interface BelegZahlen {
  readonly gesamt: number;
  readonly hochOderKritisch: number;
  readonly nachSchwere: Readonly<Record<Schwere, number>>;
}

export function berechneBelege(): BelegZahlen {
  const alleSchweren: Schwere[] = [...REPORTE.map((report) => report.schwere), ...WEITERE_BEFUNDE.map((befund) => befund.schwere)];
  const nachSchwere: Record<Schwere, number> = { Kritisch: 0, Hoch: 0, Mittel: 0, Niedrig: 0 };
  for (const schwere of alleSchweren) nachSchwere[schwere] += 1;
  return {
    gesamt: alleSchweren.length,
    hochOderKritisch: nachSchwere.Kritisch + nachSchwere.Hoch,
    nachSchwere,
  };
}

export const BELEG_HINWEIS =
  "Reale, bestätigte Befunde aus autorisierten Bug-Bounty-Programmen und KI-Sicherheits-Wettbewerben. Anonymisiert, keine Kundenprojekte.";

// ─── Ansprechpartner ────────────────────────────────────────────────

export const ANSPRECHPARTNER = {
  name: "Michael Fleps",
  rolle: "Inhaber, Sicherheitsforscher",
  text:
    "Über 15 Jahre in der Elektro- und Anlagentechnik, unter anderem in Großprojekten für Siemens, E.ON und Telekom. Danach die Ausbildung zur IT-Fachkraft für App-Entwicklung und der Weg in die offensive Sicherheit: aktiv auf HackerOne und Intigriti, mit bestätigten Befunden. Sie sprechen vom ersten Gespräch bis zum Nachtest mit derselben Person.",
  bild: "/profilbild.jpg",
} as const;
