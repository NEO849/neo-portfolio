// ═══════════════════════════════════════════════════════════════════
// LOGIK: Deterministisches Netz (Knoten + Kanten) der Angriffsfläche
// EINE Quelle für die Live-Karte im Hero UND den Remotion-Systemfilm.
// Reine Funktionen, kein DOM, kein Zufall zur Laufzeit: Ein fester Seed
// erzeugt bei jedem Render exakt dasselbe Bild (Remotion-Determinismus-
// Vertrag). Dadurch ist der Film reproduzierbar und cache-fähig.
// ═══════════════════════════════════════════════════════════════════

export interface Knoten {
  readonly id: number;
  readonly xPos: number;      // 0..1 relativ zur Breite
  readonly yPos: number;      // 0..1 relativ zur Höhe
  readonly groesse: number;   // Kantenlänge des Knoten-Quadrats in px
  readonly befund: boolean;   // markierter Knoten: hier "findet" der Scan etwas
}

export interface Kante {
  readonly von: number;
  readonly nach: number;
  readonly versatz: number;   // Phasenversatz des Datenpakets (0..1)
}

/** Mulberry32: kleiner, schneller, deterministischer Zufallsgenerator. */
export function zufallsQuelle(startwert: number): () => number {
  let zustand = startwert >>> 0;
  return () => {
    zustand = (zustand + 0x6d2b79f5) >>> 0;
    let wert = zustand;
    wert = Math.imul(wert ^ (wert >>> 15), wert | 1);
    wert ^= wert + Math.imul(wert ^ (wert >>> 7), wert | 61);
    return ((wert ^ (wert >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Baut ein lockeres Raster-Netz: Knoten sitzen leicht versetzt auf einem
 * Gitter (wirkt geordnet wie eine echte Infrastruktur, nicht wie Konfetti).
 * Kanten verbinden nur Nachbarn, damit keine Linien quer übers Bild laufen.
 */
export function erzeugeNetz(spalten: number, zeilen: number, startwert: number) {
  const zufall = zufallsQuelle(startwert);
  const knotenListe: Knoten[] = [];
  for (let zeile = 0; zeile < zeilen; zeile++) {
    for (let spalte = 0; spalte < spalten; spalte++) {
      // Manche Gitterplätze bleiben leer: wirkt organischer.
      if (zufall() < 0.22) continue;
      const xPos = (spalte + 0.5 + (zufall() - 0.5) * 0.55) / spalten;
      const yPos = (zeile + 0.5 + (zufall() - 0.5) * 0.55) / zeilen;
      knotenListe.push({
        id: knotenListe.length,
        xPos,
        yPos,
        groesse: 5 + Math.round(zufall() * 5),
        befund: zufall() < 0.09,
      });
    }
  }

  const kantenListe: Kante[] = [];
  const maxAbstand = 1.55 / Math.min(spalten, zeilen);
  for (const quelle of knotenListe) {
    const nachbarn = knotenListe
      .filter((ziel) => ziel.id > quelle.id)
      .map((ziel) => ({ ziel, abstand: Math.hypot(ziel.xPos - quelle.xPos, (ziel.yPos - quelle.yPos) * 0.6) }))
      .filter((eintrag) => eintrag.abstand < maxAbstand)
      .sort((links, rechts) => links.abstand - rechts.abstand)
      .slice(0, 2);
    for (const { ziel } of nachbarn) {
      kantenListe.push({ von: quelle.id, nach: ziel.id, versatz: zufall() });
    }
  }
  return { knotenListe, kantenListe };
}

/**
 * Periodischer Abstand eines Punktes zur Scan-Linie in "Loop-Anteilen".
 * Ergebnis 0 = Linie liegt genau auf dem Punkt; wächst danach bis < 1.
 * Weil alles modulo 1 gerechnet wird, ist der Film nahtlos loopbar.
 */
export function phaseNachScan(fortschritt: number, xPos: number): number {
  const roh = fortschritt - xPos;
  return ((roh % 1) + 1) % 1;
}

/** Leuchtkurve nach dem Überstreichen: schneller Anstieg, ruhiges Abklingen. */
export function nachleuchten(phase: number, abklingDauer = 0.22): number {
  if (phase > abklingDauer) return 0;
  const anteil = phase / abklingDauer;
  return Math.pow(1 - anteil, 2.2);
}
