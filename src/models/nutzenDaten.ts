// ═══════════════════════════════════════════════════════════════════
// MODEL: Nutzen-Rechner — Branchen, Fragen, Demo-Ereignisse
//
// Schadenswerte: IBM Cost of a Data Breach Report 2026, Ergebnisse
// Deutschland (veröffentlicht 29.07.2026). Nur Branchen, für die IBM
// einen deutschen Wert nennt; alles andere nutzt den DE-Durchschnitt.
// Keine erfundenen Wahrscheinlichkeiten: Der Rechner zeigt nur das
// Verhältnis Prüfpreis zu durchschnittlichem Schaden, nie ein "Risiko %".
// ═══════════════════════════════════════════════════════════════════

export interface Branche {
  readonly id: string;
  readonly name: string;
  readonly schadenEuro: number;
}

export const BRANCHEN: readonly Branche[] = [
  { id: "durchschnitt", name: "Andere Branche (DE-Durchschnitt)", schadenEuro: 4_250_000 },
  { id: "industrie", name: "Industrie und Produktion", schadenEuro: 7_020_000 },
  { id: "technologie", name: "Software und Technologie", schadenEuro: 5_650_000 },
  { id: "finanzen", name: "Finanzen und Versicherung", schadenEuro: 5_640_000 },
];

export type MerkmalId = "webApp" | "api" | "kiFunktion" | "kundendaten" | "kundenFragen";

export interface Merkmal {
  readonly id: MerkmalId;
  readonly frage: string;
}

export const MERKMALE: readonly Merkmal[] = [
  { id: "webApp", frage: "Wir betreiben eine Web-Anwendung mit Login (Portal, Shop, Kundenkonto)." },
  { id: "api", frage: "Andere Systeme oder Apps greifen über eine Schnittstelle (API) zu." },
  { id: "kiFunktion", frage: "Wir setzen einen Chatbot, KI-Assistenten oder KI-Agenten ein." },
  { id: "kundendaten", frage: "Dort liegen personenbezogene Daten von Kunden oder Mitarbeitern." },
  { id: "kundenFragen", frage: "Kunden oder Versicherer fragen nach einem Sicherheitsnachweis." },
];

/** Demo-Ziel für die Pipeline-Simulation: ausdrücklich erfunden. */
export const DEMO_ZIEL = "beispiel-shop.example";

/** Was die Simulation pro Stufe "live" anzeigt (Demo-Daten, gekennzeichnet). */
export const DEMO_EREIGNISSE: readonly (readonly string[])[] = [
  ["portal.beispiel-shop.example gefunden", "api.beispiel-shop.example/v2 gefunden", "test.beispiel-shop.example: altes Testsystem, öffentlich"],
  ["/api/v2/orders: hohes Risiko (Kundendaten)", "/login: hohes Risiko (Zugang)", "/blog: niedriges Risiko, zurückgestellt"],
  ["Bestellung eines fremden Kunden abrufbar? Wird geprüft", "Chatbot nach fremden Daten gefragt? Wird geprüft", "Login mit Sammelanfragen umgehbar? Wird geprüft"],
  ["Fremde Bestellung abrufbar: reproduziert, Hoch", "Chatbot: blockiert sauber, kein Befund", "Sammelanfragen: reproduziert, Mittel"],
  ["Bericht: 2 Befunde mit Lösung", "Nachtest nach Behebung: beide geschlossen", "Nachweis für Kunden und Versicherer bereit"],
];
