// ═══════════════════════════════════════════════════════════════════
// LOGIK: Paket-Empfehlung für den Nutzen-Rechner (rein, testbar)
// Regeln bewusst einfach und nachvollziehbar, damit die Empfehlung im
// Erstgespräch erklärbar bleibt. Kein "Dark Pattern": nie automatisch
// das teuerste Paket.
// ═══════════════════════════════════════════════════════════════════

import type { MerkmalId } from "../models/nutzenDaten";

export type PaketId = "ki-check" | "web-pentest" | "komplett";

export interface Empfehlung {
  readonly paketId: PaketId | null;
  readonly begruendung: string;
}

export function empfehlePaket(antworten: ReadonlySet<MerkmalId>): Empfehlung {
  const hatWeb = antworten.has("webApp") || antworten.has("api");
  const hatKi = antworten.has("kiFunktion");

  if (hatWeb && hatKi) {
    return { paketId: "komplett", begruendung: "Web-Anwendung und KI-Funktion hängen zusammen. Beides in einem Durchgang zu prüfen ist günstiger als zwei getrennte Aufträge." };
  }
  if (hatKi) {
    return { paketId: "ki-check", begruendung: "Ihre KI-Funktion ist der wahrscheinlichste neue Angriffsweg. Der KI-Sicherheits-Check prüft genau das." };
  }
  if (hatWeb) {
    return { paketId: "web-pentest", begruendung: "Eine Anwendung mit Login und Schnittstelle ist das häufigste Einfallstor. Der Pentest Web & API deckt sie vollständig ab." };
  }
  return { paketId: null, begruendung: "Kreuzen Sie an, was Sie im Einsatz haben. Dann erscheint die passende Empfehlung." };
}

/** Anteil des Prüfpreises am Durchschnittsschaden in Prozent (zwei Nachkommastellen). */
export function anteilAmSchaden(preis: number, schaden: number): number {
  if (schaden <= 0) return 0;
  return Math.round((preis / schaden) * 10_000) / 100;
}
