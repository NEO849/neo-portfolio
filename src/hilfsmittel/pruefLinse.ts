// ═══════════════════════════════════════════════════════════════════
// LOGIK: Prüf-Linse, Zustand der interaktiven Angriffsflächen-Karte
// Rein und testbar (kein DOM, kein Canvas). Die View ruft pro Bild
// `pruefeKnoten` auf und zeichnet danach nur noch, was hier steht.
//
// Ein Knoten gilt als "geprüft", sobald ihn die Linse oder die Prüf-Linie
// erreicht. Befund-Knoten zählen zusätzlich als "Befund". Die Zahlen im
// Hero-Zähler kommen ausschließlich von hier: nichts ist ausgedacht.
// ═══════════════════════════════════════════════════════════════════

import type { Knoten } from "./angriffsflaeche";

export interface Linse {
  readonly xPx: number;
  readonly yPx: number;
  readonly halbeKante: number; // halbe Kantenlänge des quadratischen Prüfbereichs
}

export interface KartenZustand {
  /** Zeitpunkt (ms) der Prüfung je Knoten-ID, für das Nachleuchten. */
  readonly geprueftAm: Map<number, number>;
  geprueftAnzahl: number;
  befundAnzahl: number;
}

export function neuerKartenZustand(): KartenZustand {
  return { geprueftAm: new Map(), geprueftAnzahl: 0, befundAnzahl: 0 };
}

/** Liegt ein Punkt (px) im quadratischen Prüfbereich der Linse? */
export function inLinse(linse: Linse, xPx: number, yPx: number): boolean {
  return Math.abs(xPx - linse.xPx) <= linse.halbeKante && Math.abs(yPx - linse.yPx) <= linse.halbeKante;
}

/**
 * Markiert alle neu erreichten Knoten als geprüft und zählt mit.
 * @returns Anzahl der in diesem Bild NEU geprüften Knoten.
 */
export function pruefeKnoten(
  zustand: KartenZustand,
  knotenListe: readonly Knoten[],
  breite: number,
  hoehe: number,
  linse: Linse | null,
  scanVorherPx: number,
  scanJetztPx: number,
  jetztMs: number,
): number {
  // Die Linie springt je nach Bildrate und Breite mehrere Pixel pro Bild.
  // Darum zählt jede ÜBERQUERUNG zwischen letztem und aktuellem Stand.
  // Beim Rücksprung (Loop-Neustart, außerhalb des Bildes) wird nichts gezählt.
  const scanLaeuftVor = scanJetztPx >= scanVorherPx;
  const scanVon = Math.min(scanVorherPx, scanJetztPx) - 0.5;
  const scanBis = Math.max(scanVorherPx, scanJetztPx) + 0.5;
  let neu = 0;
  for (const knoten of knotenListe) {
    if (zustand.geprueftAm.has(knoten.id)) continue;
    const xPx = knoten.xPos * breite;
    const yPx = knoten.yPos * hoehe;
    const vonLinse = linse !== null && inLinse(linse, xPx, yPx);
    const vonScan = scanLaeuftVor && xPx >= scanVon && xPx <= scanBis;
    if (vonLinse || vonScan) {
      zustand.geprueftAm.set(knoten.id, jetztMs);
      zustand.geprueftAnzahl += 1;
      if (knoten.befund) zustand.befundAnzahl += 1;
      neu += 1;
    }
  }
  return neu;
}

/** Nachleuchten nach dem Prüfen: 1 direkt danach, klingt in `dauerMs` auf 0 ab. */
export function glutSeit(geprueftAm: number | undefined, jetztMs: number, dauerMs = 1400): number {
  if (geprueftAm === undefined) return 0;
  const anteil = (jetztMs - geprueftAm) / dauerMs;
  if (anteil >= 1) return 0;
  return Math.pow(1 - Math.max(0, anteil), 2);
}

/**
 * Automatische Linsen-Bahn für Touch-Geräte und solange keine Maus da ist:
 * eine ruhige Lissajous-Kurve, die den rechten, freien Bildteil abfährt.
 */
export function automatischeLinse(zeitMs: number, breite: number, hoehe: number, halbeKante: number): Linse {
  const sekunden = zeitMs / 1000;
  const mitteX = breite * (breite < 768 ? 0.5 : 0.68);
  const ausschlagX = breite * (breite < 768 ? 0.32 : 0.22);
  return {
    xPx: mitteX + Math.sin(sekunden * 0.31) * ausschlagX,
    yPx: hoehe * 0.5 + Math.sin(sekunden * 0.47 + 1.2) * hoehe * 0.3,
    halbeKante,
  };
}
