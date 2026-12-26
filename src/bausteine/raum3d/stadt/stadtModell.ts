// ═══════════════════════════════════════════════════════════════════
// STADT-MODELL: Nürnberger Altstadt als Punktwolke (reine Geometrie)
// Baut aus wenigen Grundkörpern (Giebelhaus, Rundturm, Kirche, Mauer) die
// Altstadt mit Kaiserburg und tastet sie wie ein Laserscan ab. Ergebnis:
//   punkte   = Lichtpunkte (Position, Zufallswert, Art)
//   verdeck  = dunkle Körper, die Dahinterliegendes verdecken, damit die
//              Stadt räumlich wirkt statt durchsichtig
//   ziele    = Dachpunkte, an denen ein Angriff einschlagen kann
// Kein three.js, kein DOM: deterministisch und ohne Browser testbar.
// Achsen: x = Osten, y = oben, z = zum Betrachter (Süden).
// ═══════════════════════════════════════════════════════════════════

export type Punkt3 = [number, number, number];

export const ART = { flaeche: 0, kante: 1, fenster: 2, fluss: 3, boden: 4 } as const;
type Art = (typeof ART)[keyof typeof ART];

export interface StadtModell {
  /** xyz je Punkt */
  positionen: Float32Array;
  /** je Punkt: Zufallswert 0..1, Art */
  merkmale: Float32Array;
  anzahl: number;
  /** xyz je Dreiecksecke */
  verdeck: Float32Array;
  ziele: Punkt3[];
}

// Kleiner, schneller Zufallsgenerator mit festem Startwert: jede Ansicht
// zeigt exakt dieselbe Stadt.
function zufallAb(startwert: number): () => number {
  let a = startwert;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const weich = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Geländehöhe: der Burgfelsen im Norden, sonst flach. */
export function gelaende(x: number, z: number): number {
  return 3.1 * weich(-4.2, -8.6, z) * Math.exp(-((x + 0.6) ** 2) / 62);
}

/** Verlauf der Pegnitz: z-Mitte des Flusses an der Stelle x. */
export function flussMitte(x: number): number {
  return 2.5 + Math.sin(x * 0.28 + 0.6) * 0.9;
}
const FLUSS_BREITE = 0.8;

// Umriss der Altstadt (Ellipse), darauf steht die Stadtmauer.
const STADT_RX = 14.5;
const STADT_RZ = 9.6;

export function baueStadt(dichte = 1): StadtModell {
  const zufall = zufallAb(1050); // Stadtplan: Lage und Form der Häuser
  const streu = zufallAb(7); // Punkte darauf. Getrennt, damit jede Dichte dieselbe Stadt zeigt
  const pos: number[] = [];
  const merk: number[] = [];
  const verdeck: number[] = [];
  const ziele: Punkt3[] = [];

  const punkt = (x: number, y: number, z: number, art: Art) => {
    pos.push(x, y, z);
    merk.push(streu(), art);
  };
  const misch = (a: Punkt3, b: Punkt3, t: number): Punkt3 => [
    a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
  ];
  const abstand = (a: Punkt3, b: Punkt3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  const kante = (a: Punkt3, b: Punkt3, jeEinheit = 15) => {
    const n = Math.max(2, Math.round(abstand(a, b) * jeEinheit * dichte));
    for (let i = 0; i <= n; i++) {
      const p = misch(a, b, i / n);
      punkt(p[0], p[1], p[2], ART.kante);
    }
  };

  // Viereck a-b-c-d (a-b unten, d-c oben): Verdeck + Punkte in Scan-Zeilen.
  const flaeche = (a: Punkt3, b: Punkt3, c: Punkt3, d: Punkt3, zeilenAbstand = 0.17, jeEinheit = 6.5) => {
    verdeck.push(...a, ...b, ...c, ...a, ...c, ...d);
    const zeilen = Math.max(1, Math.round(abstand(a, d) / zeilenAbstand));
    for (let r = 1; r < zeilen; r++) {
      const li = misch(a, d, r / zeilen);
      const re = misch(b, c, r / zeilen);
      const n = Math.round(abstand(li, re) * jeEinheit * dichte);
      for (let i = 0; i < n; i++) {
        const p = misch(li, re, (i + streu()) / n);
        punkt(p[0], p[1], p[2], ART.flaeche);
      }
    }
  };

  const fensterReihe = (a: Punkt3, b: Punkt3, y: number, abstandFenster = 0.3) => {
    const n = Math.floor(abstand(a, b) / abstandFenster);
    for (let i = 1; i < n; i++) {
      if (streu() < 0.45) continue;
      const p = misch(a, b, i / n);
      // Ein Fenster = zwei Punkte übereinander, damit es als Fenster liest
      punkt(p[0], y, p[2], ART.fenster);
      punkt(p[0], y + 0.07, p[2], ART.fenster);
    }
  };

  // Lokales Koordinatensystem eines Gebäudes: Drehung um y + Verschiebung
  const lage = (mx: number, mz: number, dreh: number, basis: number) => {
    const c = Math.cos(dreh);
    const s = Math.sin(dreh);
    return (x: number, y: number, z: number): Punkt3 => [mx + x * c + z * s, basis + y, mz - x * s + z * c];
  };

  // Giebelhaus: First läuft entlang der lokalen x-Achse
  const haus = (mx: number, mz: number, breite: number, tiefe: number, wand: number, dach: number, dreh: number, gauben = 0) => {
    const basis = gelaende(mx, mz) - 0.05;
    const w = lage(mx, mz, dreh, basis);
    const b = breite / 2;
    const t = tiefe / 2;
    const u = [w(-b, 0, t), w(b, 0, t), w(b, 0, -t), w(-b, 0, -t)];
    const o = [w(-b, wand, t), w(b, wand, t), w(b, wand, -t), w(-b, wand, -t)];
    const f0 = w(-b, wand + dach, 0);
    const f1 = w(b, wand + dach, 0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      flaeche(u[i], u[j], o[j], o[i], 0.24, 4);
      kante(u[i], o[i], 9);
      kante(o[i], o[j], 10);
      for (let y = 0.24; y < wand - 0.1; y += 0.32) fensterReihe(u[i], u[j], basis + y);
    }
    flaeche(o[0], o[1], f1, f0);
    flaeche(o[2], o[3], f0, f1);
    verdeck.push(...o[1], ...o[2], ...f1, ...o[3], ...o[0], ...f0);
    kante(f0, f1, 20);
    for (const [ecke, first] of [[o[0], f0], [o[3], f0], [o[1], f1], [o[2], f1]] as const) kante(ecke, first, 14);
    // Gaubenreihen: helle Lichtpunkte in der vorderen Dachfläche
    for (let g = 0; g < gauben; g++) fensterReihe(misch(o[0], f0, 0.25 + g * 0.24), misch(o[1], f1, 0.25 + g * 0.24), basis + wand + dach * (0.25 + g * 0.24) + 0.04, 0.42);
    return w(0, wand + dach, 0);
  };

  const ring = (mx: number, y: number, mz: number, r: number, jeEinheit = 13) => {
    const n = Math.max(8, Math.round(Math.PI * 2 * r * jeEinheit * dichte));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      punkt(mx + Math.cos(a) * r, y, mz + Math.sin(a) * r, ART.kante);
    }
  };

  // Mantel eines runden Körpers zwischen zwei Radien (auch Kegel: r1 = 0)
  const mantel = (mx: number, mz: number, y0: number, r0: number, y1: number, r1: number, jeEinheit = 7) => {
    const ECKEN = 14;
    for (let i = 0; i < ECKEN; i++) {
      const a = (i / ECKEN) * Math.PI * 2;
      const b = ((i + 1) / ECKEN) * Math.PI * 2;
      const p = (w: number, r: number, y: number): Punkt3 => [mx + Math.cos(w) * r, y, mz + Math.sin(w) * r];
      verdeck.push(...p(a, r0, y0), ...p(b, r0, y0), ...p(b, r1, y1), ...p(a, r0, y0), ...p(b, r1, y1), ...p(a, r1, y1));
    }
    const zeilen = Math.max(2, Math.round((y1 - y0) / 0.13));
    for (let z = 0; z <= zeilen; z++) {
      const t = z / zeilen;
      const r = r0 + (r1 - r0) * t;
      const n = Math.round(Math.PI * 2 * r * jeEinheit * dichte);
      for (let i = 0; i < n; i++) {
        const a = ((i + streu()) / n) * Math.PI * 2;
        punkt(mx + Math.cos(a) * r, y0 + (y1 - y0) * t, mz + Math.sin(a) * r, ART.flaeche);
      }
    }
  };

  const rundturm = (mx: number, mz: number, r: number, hoehe: number, haube: number): Punkt3 => {
    const y = gelaende(mx, mz);
    mantel(mx, mz, y, r, y + hoehe, r * 0.94);
    ring(mx, y + hoehe * 0.86, mz, r * 1.02);
    mantel(mx, mz, y + hoehe, r * 1.14, y + hoehe + haube, 0.02, 9);
    ring(mx, y + hoehe, mz, r * 1.14, 18);
    kante([mx, y + hoehe + haube, mz], [mx, y + hoehe + haube + 0.35, mz], 26);
    return [mx, y + hoehe + haube, mz];
  };

  // Vierkantturm mit Pyramidendach
  const turm = (mx: number, mz: number, seite: number, hoehe: number, helm: number, dreh = 0): Punkt3 => {
    const basis = gelaende(mx, mz) - 0.05;
    const w = lage(mx, mz, dreh, basis);
    const s = seite / 2;
    const e: Array<[number, number]> = [[-s, s], [s, s], [s, -s], [-s, -s]];
    const spitze = w(0, hoehe + helm, 0);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = e[i];
      const [bx, bz] = e[(i + 1) % 4];
      const ua = w(ax, 0, az), ub = w(bx, 0, bz), oa = w(ax, hoehe, az), ob = w(bx, hoehe, bz);
      flaeche(ua, ub, ob, oa, 0.2, 7);
      kante(ua, oa, 13);
      kante(oa, ob, 20);
      kante(oa, spitze, 16);
      verdeck.push(...oa, ...ob, ...spitze);
      fensterReihe(ua, ub, basis + hoehe * 0.82, seite / 3);
      fensterReihe(ua, ub, basis + hoehe * 0.55, seite / 3);
    }
    return spitze;
  };

  // Kirche mit Doppelturmfront im Westen (Sankt Sebald, Sankt Lorenz)
  const kirche = (mx: number, mz: number, laenge: number, turmHoehe: number, helm: number) => {
    const first = haus(mx + 0.5, mz, laenge, 1.7, 1.55, 1.35, 0, 1);
    haus(mx + laenge * 0.42, mz, 1.5, 2.3, 1.7, 1.1, Math.PI / 2);
    const a = turm(mx - laenge / 2, mz + 0.62, 0.74, turmHoehe, helm);
    turm(mx - laenge / 2, mz - 0.62, 0.74, turmHoehe, helm);
    ziele.push(first, a);
  };

  // ── Kaiserburg auf dem Felsen ──────────────────────────────────────
  const sinwell = rundturm(-1.5, -8.6, 0.72, 3.5, 0.95); // Sinwellturm
  haus(-5.1, -8.9, 4.2, 1.5, 1.25, 1.15, 0.06, 1); // Palas
  const heiden = turm(-2.75, -9.0, 0.92, 2.7, 0.7); // Heidenturm
  haus(-6.9, -8.0, 1.5, 2.4, 1.05, 0.95, 0.12);
  haus(0.3, -8.9, 1.9, 1.1, 0.85, 0.75, 0.05);
  turm(1.75, -8.8, 1.0, 1.9, 0.75); // Fünfeckturm
  const stallung = haus(4.2, -8.7, 4.3, 1.75, 1.35, 1.85, -0.05, 3); // Kaiserstallung
  const lug = turm(6.95, -8.6, 0.95, 3.4, 0.85, -0.05); // Luginsland
  for (const [dx, dz] of [[-0.42, 0.42], [0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) turm(6.95 + dx, -8.6 + dz, 0.24, 3.65, 0.42);
  ziele.push(sinwell, heiden, stallung, lug);

  // ── Kirchen ────────────────────────────────────────────────────────
  kirche(-3.4, -2.0, 3.6, 3.3, 1.35); // Sankt Sebald
  kirche(2.6, 5.7, 3.9, 3.5, 1.6); // Sankt Lorenz

  // ── Bürgerhäuser in Straßenzeilen ──────────────────────────────────
  const frei = (x: number, z: number, rand: number) => {
    const imKreis = (cx: number, cz: number, rx: number, rz: number) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
    if ((x / (STADT_RX - rand)) ** 2 + (z / (STADT_RZ - rand)) ** 2 > 1) return false;
    if (Math.abs(z - flussMitte(x)) < FLUSS_BREITE + 0.75) return false;
    if (z < -6.6) return false; // Burgfelsen
    if (imKreis(-3.2, -2.0, 3.5, 1.9) || imKreis(2.8, 5.7, 3.7, 1.9)) return false; // Kirchen
    if (imKreis(0.9, -1.1, 1.7, 1.3)) return false; // Hauptmarkt
    if (Math.abs(x - 0.9 + z * 0.06) < 0.42) return false; // Königstraße
    return true;
  };
  let zeile = 0;
  for (let z = -6.3; z < STADT_RZ; z += 1.42, zeile++) {
    for (let x = -STADT_RX + (zeile % 2) * 0.6; x < STADT_RX; ) {
      const breite = 0.95 + zufall() * 1.0;
      const hx = x + breite / 2;
      const hz = z + (zufall() - 0.5) * 0.3;
      x += breite + 0.12 + zufall() * 0.22;
      if (!frei(hx, hz, 1.0)) continue;
      const quer = zufall() < 0.3;
      const spitze = haus(
        hx, hz,
        quer ? 0.98 : breite, quer ? breite * 0.85 : 0.94,
        0.62 + zufall() * 0.5, 0.52 + zufall() * 0.36,
        (quer ? Math.PI / 2 : 0) + (zufall() - 0.5) * 0.16,
        zufall() < 0.4 ? 1 : 0,
      );
      if (zufall() < 0.16 && hx > -4 && hz > -5) ziele.push(spitze);
    }
  }

  // ── Stadtmauer mit Türmen ──────────────────────────────────────────
  const SEGMENTE = 40;
  const mauerPunkt = (i: number): [number, number] => {
    const a = (i / SEGMENTE) * Math.PI * 2;
    return [Math.cos(a) * STADT_RX, Math.sin(a) * STADT_RZ];
  };
  for (let i = 0; i < SEGMENTE; i++) {
    const [ax, az] = mauerPunkt(i);
    const [bx, bz] = mauerPunkt(i + 1);
    const ya = gelaende(ax, az);
    const yb = gelaende(bx, bz);
    flaeche([ax, ya, az], [bx, yb, bz], [bx, yb + 0.62, bz], [ax, ya + 0.62, az], 0.15, 6);
    kante([ax, ya + 0.62, az], [bx, yb + 0.62, bz], 15);
    if (i % 10 === 5) rundturm(ax, az, 0.6, 1.9, 0.32); // die dicken Rundtürme an den Toren
    else if (i % 2 === 1) turm(ax, az, 0.55, 1.05, 0.5, -Math.atan2(bz - az, bx - ax));
  }

  // ── Pegnitz: fließende Punkte, dazu drei Brücken ───────────────────
  const flussPunkte = Math.round(5200 * dichte);
  for (let i = 0; i < flussPunkte; i++) {
    const x = (streu() * 2 - 1) * 24;
    const quer = streu() * 2 - 1;
    punkt(x, 0.02, flussMitte(x) + quer * FLUSS_BREITE, ART.fluss);
  }
  for (const x of [-7.5, 0.75, 7.6]) {
    const z = flussMitte(x);
    for (const dx of [-0.24, 0.24]) {
      for (let s = 0; s < 12; s++) {
        const h = (t: number) => 0.12 + 0.13 * Math.sin(t * Math.PI);
        const p = (k: number): Punkt3 => [x + dx, h(k / 12), z + (k / 12 - 0.5) * 2.5];
        kante(p(s), p(s + 1), 16);
      }
    }
  }

  // ── Umland: Höhenlinien, nach außen dünner ─────────────────────────
  const bodenPunkte = Math.round(9000 * dichte);
  for (let i = 0; i < bodenPunkte; i++) {
    const a = streu() * Math.PI * 2;
    const ringNr = Math.floor(streu() ** 1.5 * 22);
    const r = 1.05 + ringNr * 0.085;
    const x = Math.cos(a) * STADT_RX * r;
    const z = Math.sin(a) * STADT_RZ * r;
    if (Math.abs(z - flussMitte(x)) < FLUSS_BREITE + 0.15) continue;
    punkt(x, gelaende(x, z), z, ART.boden);
  }
  // Felskante der Burg, damit der Hügel lesbar wird
  for (let h = 0; h < 9; h++) {
    const z = -5.1 - h * 0.36;
    const n = Math.round(150 * dichte);
    for (let i = 0; i < n; i++) {
      const x = -9.5 + ((i + streu()) / n) * 18.5;
      punkt(x, gelaende(x, z) + 0.02, z, ART.boden);
    }
  }
  // Dunkler Stadtboden, damit Plätze und Gassen nicht durchscheinen
  for (let i = 0; i < SEGMENTE; i++) {
    const [ax, az] = mauerPunkt(i);
    const [bx, bz] = mauerPunkt(i + 1);
    verdeck.push(0, -0.06, 0, ax, -0.06, az, bx, -0.06, bz);
  }
  const RASTER = 0.6;
  for (let x = -12; x < 12; x += RASTER) {
    for (let z = -12; z < -3.6; z += RASTER) {
      const e = (px: number, pz: number): Punkt3 => [px, gelaende(px, pz) - 0.06, pz];
      verdeck.push(...e(x, z), ...e(x + RASTER, z), ...e(x + RASTER, z + RASTER), ...e(x, z), ...e(x + RASTER, z + RASTER), ...e(x, z + RASTER));
    }
  }

  return mischeReihenfolge(pos, merk, verdeck, ziele, streu);
}

// Punkte zufällig umsortieren: so lässt sich auf schwachen Geräten einfach
// "nur die erste Hälfte zeichnen" und die Stadt wird gleichmäßig dünner.
function mischeReihenfolge(pos: number[], merk: number[], verdeck: number[], ziele: Punkt3[], zufall: () => number): StadtModell {
  const anzahl = merk.length / 2;
  const reihenfolge = new Uint32Array(anzahl);
  for (let i = 0; i < anzahl; i++) reihenfolge[i] = i;
  for (let i = anzahl - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    const t = reihenfolge[i];
    reihenfolge[i] = reihenfolge[j];
    reihenfolge[j] = t;
  }
  const positionen = new Float32Array(anzahl * 3);
  const merkmale = new Float32Array(anzahl * 2);
  for (let i = 0; i < anzahl; i++) {
    const q = reihenfolge[i];
    positionen[i * 3] = pos[q * 3];
    positionen[i * 3 + 1] = pos[q * 3 + 1];
    positionen[i * 3 + 2] = pos[q * 3 + 2];
    merkmale[i * 2] = merk[q * 2];
    merkmale[i * 2 + 1] = merk[q * 2 + 1];
  }
  return { positionen, merkmale, anzahl, verdeck: new Float32Array(verdeck), ziele };
}
