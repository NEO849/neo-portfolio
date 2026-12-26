// ═══════════════════════════════════════════════════════════════════
// TRICHTER-MODELL: Punktdaten der Prüf-Pipeline, ohne three.js (testbar)
// Oben liegt die Angriffsfläche (Datenlandschaft), darunter der Trichter
// mit fünf Ringen, zwölf Prüfschranken und unten das Siegel.
// Je Punkt: position (Ziel oder Zufallswerte), merkmal (Zufall, Art, Zusatz).
// ═══════════════════════════════════════════════════════════════════

import { zufallAus } from "../../feed/punktwelt";

export const TEIL = { fluss: 0, wand: 1, ring: 2, landschaft: 3, schranke: 4, siegel: 5 } as const;

export const HOEHE_OBEN = 6;
export const HOEHE_UNTEN = -6;
export const SCHRANKEN = 12;
export const SIEGEL_Y = -8.6;
const RADIUS = 6;

/** Radius an Position t (0 oben, 1 unten). Muss trichterRadius() im Shader gleichen. */
export const trichterRadius = (t: number) => RADIUS * (0.1 + 0.9 * Math.pow(1 - t, 1.35));
export const hoeheBei = (t: number) => HOEHE_OBEN + (HOEHE_UNTEN - HOEHE_OBEN) * t;

export interface TrichterModell {
  anzahl: number;
  positionen: Float32Array;
  merkmale: Float32Array;
}

export function baueTrichter(dichte: number): TrichterModell {
  const zufall = zufallAus(849);
  const pos: number[] = [];
  const mer: number[] = [];
  const setze = (x: number, y: number, z: number, teil: number, zusatz = 0) => {
    pos.push(x, y, z);
    mer.push(zufall(), teil, zusatz);
  };
  const menge = (n: number) => Math.round(n * dichte);

  for (let i = 0; i < menge(17000); i++) setze(zufall(), zufall(), zufall(), TEIL.fluss);

  // Wand: gedrehte Fäden, zusatz = Position t
  const faeden = 56;
  const jeFaden = menge(110);
  for (let f = 0; f < faeden; f++) {
    for (let i = 0; i < jeFaden; i++) {
      const t = i / (jeFaden - 1);
      const w = (f / faeden) * Math.PI * 2 + t * 2.6;
      setze(Math.cos(w), t, Math.sin(w), TEIL.wand, t);
    }
  }

  for (let r = 0; r < 5; r++) {
    // Punktzahl nach Umfang, sonst brennen die engen Ringe aus
    const n = menge(150 + 105 * trichterRadius(r / 4));
    for (let i = 0; i < n; i++) {
      const w = (i / n) * Math.PI * 2;
      setze(Math.cos(w), i % 3, Math.sin(w), TEIL.ring, r / 4);
    }
  }

  // Landschaft: Blöcke wie Server und Dienste, nur Kanten und Dächer
  const raster = 0.92;
  const abstand = dichte < 0.8 ? 0.17 : 0.125;
  for (let gx = -13; gx <= 13; gx++) {
    for (let gz = -13; gz <= 13; gz++) {
      const cx = gx * raster;
      const cz = gz * raster;
      const weit = Math.hypot(cx, cz);
      if (weit < RADIUS + 0.75 || weit > 11.6 || zufall() < 0.24) continue;
      const b = 0.2 + zufall() * 0.17;
      const hoch = 0.12 + Math.pow(zufall(), 2.6) * 1.9;
      for (let k = -b; k <= b; k += abstand) {
        for (const y of [0, hoch]) {
          setze(cx + k, y, cz - b, TEIL.landschaft, y);
          setze(cx + k, y, cz + b, TEIL.landschaft, y);
          setze(cx - b, y, cz + k, TEIL.landschaft, y);
          setze(cx + b, y, cz + k, TEIL.landschaft, y);
        }
      }
      for (let y = 0; y < hoch; y += abstand) {
        for (const [sx, sz] of [[-b, -b], [b, -b], [-b, b], [b, b]]) setze(cx + sx, y, cz + sz, TEIL.landschaft, y);
      }
    }
  }

  // Zwölf Prüfschranken zwischen den Ringen "Angreifen" und "Beweisen"
  const jeSchranke = menge(230);
  for (let s = 0; s < SCHRANKEN; s++) {
    for (let i = 0; i < jeSchranke; i++) {
      const w = (i / jeSchranke) * Math.PI * 2;
      if (Math.floor((i / jeSchranke) * 24) % 4 === 3) continue; // Lücken: liest als Schleuse
      setze(Math.cos(w), 0, Math.sin(w), TEIL.schranke, s);
    }
  }

  // Siegel: Schild mit Haken, zeigt immer zur Kamera (x, y im Bild)
  const schildRand = (w: number): [number, number] => {
    // w 0..1 läuft um den Umriss, oben gerade, unten Spitze
    if (w < 0.3) return [-1.35 + (w / 0.3) * 2.7, 1.35 + Math.sin((w / 0.3) * Math.PI) * 0.28];
    const seite = w < 0.65 ? 1 : -1;
    const q = seite > 0 ? (w - 0.3) / 0.35 : (1 - w) / 0.35;
    return [seite * 1.35 * Math.pow(1 - q, 0.46) * (1 - 0.12 * q), 1.35 - q * 3.25];
  };
  const rand = menge(1100);
  for (let i = 0; i < rand; i++) {
    const [x, y] = schildRand(i / rand);
    const innen = i % 3 === 2 ? 0.84 : 1 - (i % 3) * 0.03;
    setze(x * innen, y * innen, (zufall() - 0.5) * 0.1, TEIL.siegel, i % 3 === 2 ? 0.5 : 1);
  }
  for (let i = 0; i < menge(460); i++) {
    const w = i / menge(460);
    const [x, y] = w < 0.34
      ? [-0.62 + (w / 0.34) * 0.48, 0.08 - (w / 0.34) * 0.52]
      : [-0.14 + ((w - 0.34) / 0.66) * 0.88, -0.44 + ((w - 0.34) / 0.66) * 1.08];
    setze(x + (zufall() - 0.5) * 0.13, y + (zufall() - 0.5) * 0.13, 0.08, TEIL.siegel, 1.6);
  }

  return { anzahl: mer.length / 3, positionen: new Float32Array(pos), merkmale: new Float32Array(mer) };
}
