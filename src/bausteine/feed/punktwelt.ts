// ═══════════════════════════════════════════════════════════════════
// PUNKTWELT: bewegte Vorschaubilder des Lagebilds aus Lichtpunkten
// Dieselbe Bildsprache wie die Altstadt im Hero, aber auf einer schlichten
// 2D-Leinwand: mehrere Karten gleichzeitig wären als WebGL zu teuer, denn
// Browser erlauben nur wenige WebGL-Flächen je Seite.
//   news            Erde mit laufenden Meldungen
//   angriffe        Erde mit Einschlägen (rot), die abgewehrt werden
//   schwachstellen  Platine: eine Lücke geht auf und wird geschlossen
//   ki-durchbrueche Netz aus Schichten, Impulse laufen hindurch
// ═══════════════════════════════════════════════════════════════════

import type { FeedRubrik } from "./feedTypen";
import { istLand } from "./weltkarte";

type Ort = readonly [number, number, number];
export type Maler = (ctx: CanvasRenderingContext2D, b: number, h: number, zeit: number) => void;

const BERNSTEIN = 0;
const HELL = 1;
const ROT = 2;
const FARBEN = ["224,166,90", "255,232,196", "255,92,88"];
const STUFEN = 10;

const TAU = Math.PI * 2;
const klemme = (x: number) => Math.min(1, Math.max(0, x));
const weich = (a: number, b: number, x: number) => {
  const t = klemme((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Fester Zufall: gleiche Saat, gleiches Bild. */
export function zufallAus(saat: number): () => number {
  let s = saat >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function saatAus(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Sammelt Punkte nach Farbe und Helligkeit: so wenige Farbwechsel wie möglich. */
class Sammler {
  private faecher: number[][] = Array.from({ length: FARBEN.length * STUFEN }, () => []);
  punkt(x: number, y: number, groesse: number, hell: number, farbe: number) {
    const stufe = Math.min(STUFEN, Math.round(hell * STUFEN));
    if (stufe > 0) this.faecher[farbe * STUFEN + stufe - 1].push(x, y, groesse);
  }
  male(ctx: CanvasRenderingContext2D) {
    this.faecher.forEach((f, nr) => {
      if (f.length === 0) return;
      ctx.fillStyle = `rgba(${FARBEN[Math.floor(nr / STUFEN)]},${((nr % STUFEN) + 1) / STUFEN})`;
      for (let i = 0; i < f.length; i += 3) ctx.fillRect(f[i] - f[i + 2] / 2, f[i + 1] - f[i + 2] / 2, f[i + 2], f[i + 2]);
      f.length = 0;
    });
  }
}

function schein(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, farbe: number, hell: number) {
  if (hell <= 0.01 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${FARBEN[farbe]},${hell})`);
  g.addColorStop(1, `rgba(${FARBEN[farbe]},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ─── Erde ───────────────────────────────────────────────────────────

const aufKugel = (breite: number, laenge: number): Ort => {
  const b = (breite * Math.PI) / 180;
  const l = (laenge * Math.PI) / 180;
  return [Math.cos(b) * Math.sin(l), Math.sin(b), Math.cos(b) * Math.cos(l)];
};

const HEIMAT = aufKugel(49.45, 11.08); // Nürnberg
const STAEDTE: readonly Ort[] = [
  [40.7, -74], [37.8, -122.4], [-23.5, -46.6], [51.5, -0.1], [59.3, 18], [30, 31.2], [-33.9, 18.4], [6.5, 3.4],
  [25.2, 55.3], [19.1, 72.9], [1.35, 103.8], [35.7, 139.7], [-33.9, 151.2], [55.7, 37.6], [19.4, -99.1], [64.1, -21.9],
].map(([b, l]) => aufKugel(b, l));

let landPunkte: Ort[] | null = null;
/** Gleichmäßig verteilte Punkte auf der Kugel, behalten wird nur das Land. */
export function land(): Ort[] {
  if (landPunkte) return landPunkte;
  const n = 7200;
  landPunkte = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const laenge = (((i * 137.50776) % 360) + 360) % 360 - 180;
    const breite = (Math.asin(y) * 180) / Math.PI;
    if (istLand(breite, laenge)) landPunkte.push(aufKugel(breite, laenge));
  }
  return landPunkte;
}

function erde(saat: number, angriff: boolean): Maler {
  const zufall = zufallAus(saat);
  const start = -0.5 + zufall() * 1.1;
  const sammler = new Sammler();
  const punkte = land();
  // Bahnen: Meldungen laufen zwischen Städten, Angriffe zielen auf uns
  const bahnen = Array.from({ length: angriff ? 7 : 6 }, (_, i) => {
    const von = STAEDTE[Math.floor(zufall() * STAEDTE.length)];
    let nach = i % 2 === 0 || angriff ? HEIMAT : STAEDTE[Math.floor(zufall() * STAEDTE.length)];
    if (nach === von) nach = HEIMAT;
    return { von, nach, takt: 3.4 + zufall() * 1.8, versatz: zufall() * 5 };
  });

  return (ctx, b, h, zeit) => {
    const r = h * 0.8;
    const mx = b * 0.6;
    const my = h * 0.86;
    // Schwenkt um Europa, statt minutenlang Ozean zu zeigen
    const gier = start - 0.2 + Math.sin(zeit * 0.13 + start * 4) * 0.75;
    const cg = Math.cos(-gier), sg = Math.sin(-gier);
    const cn = Math.cos(0.42), sn = Math.sin(0.42);
    const drehe = ([x, y, z]: Ort): Ort => {
      const x1 = x * cg + z * sg;
      const z1 = -x * sg + z * cg;
      return [x1, y * cn - z1 * sn, y * sn + z1 * cn];
    };
    const px = Math.max(1, h / 170);

    const luft = ctx.createRadialGradient(mx, my, r * 0.86, mx, my, r * 1.28);
    luft.addColorStop(0, "rgba(224,166,90,0)");
    luft.addColorStop(0.32, angriff ? "rgba(226,112,80,0.26)" : "rgba(224,166,90,0.26)");
    luft.addColorStop(1, "rgba(224,166,90,0)");
    ctx.fillStyle = luft;
    ctx.fillRect(0, 0, b, h);
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, TAU);
    ctx.fillStyle = "rgba(9,8,7,0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,226,184,0.3)";
    ctx.lineWidth = px * 0.6;
    ctx.stroke();

    const abtast = ((zeit * 0.22) % 1) * 2.6 - 1.3;
    for (const p of punkte) {
      const [x, y, z] = drehe(p);
      if (z < 0.02) continue;
      const scan = Math.exp(-Math.abs(x - abtast) * 9);
      sammler.punkt(mx + x * r, my - y * r, px * (1.1 + z * 0.75), 0.2 + z * 0.5 + scan * 0.45, scan > 0.45 ? HELL : BERNSTEIN);
    }

    const [hx, hy, hz] = drehe(HEIMAT);
    let treffer = 0;
    for (const bahn of bahnen) {
      const lauf = ((zeit + bahn.versatz) / bahn.takt) % 1;
      const kopf = lauf / 0.62;
      const punktAuf = (t: number): Ort => {
        // Großkreis mit Bogenhöhe
        const cos = klemme((bahn.von[0] * bahn.nach[0] + bahn.von[1] * bahn.nach[1] + bahn.von[2] * bahn.nach[2] + 1) / 2) * 2 - 1;
        const w = Math.max(0.001, Math.acos(cos));
        const a = Math.sin((1 - t) * w) / Math.sin(w);
        const c = Math.sin(t * w) / Math.sin(w);
        const hoch = 1 + Math.sin(t * Math.PI) * (0.06 + w * 0.16);
        return [0, 1, 2].map((i) => (bahn.von[i] * a + bahn.nach[i] * c) * hoch) as unknown as Ort;
      };
      for (let i = 0; i < 46; i++) {
        const t = kopf - i * 0.011;
        if (t < 0 || t > 1) continue;
        const [x, y, z] = drehe(punktAuf(t));
        if (z < 0 && x * x + y * y < 1) continue; // hinter der Erde
        const f = 1 - i / 46;
        sammler.punkt(mx + x * r, my - y * r, px * (i === 0 ? 3.4 : 0.9 + f * 1.3), f * f, i < 3 ? HELL : angriff ? ROT : BERNSTEIN);
      }
      // Ankunft: Ring breitet sich auf der Oberfläche aus
      const an = (lauf - 0.62) / 0.38;
      if (an > 0) {
        const n = bahn.nach;
        const q = Math.hypot(n[0], n[2]) || 1;
        const u: Ort = [n[2] / q, 0, -n[0] / q];
        const v: Ort = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]];
        const weit = an * (angriff ? 0.3 : 0.17);
        for (let i = 0; i < 44; i++) {
          const w = (i / 44) * TAU;
          const c = Math.cos(w) * Math.sin(weit), s = Math.sin(w) * Math.sin(weit), k = Math.cos(weit);
          const [x, y, z] = drehe([n[0] * k + u[0] * c + v[0] * s, n[1] * k + u[1] * c + v[1] * s, n[2] * k + u[2] * c + v[2] * s]);
          if (z > 0) sammler.punkt(mx + x * r, my - y * r, px * 1.5, (1 - an) * 0.95, angriff ? ROT : HELL);
        }
        if (n === HEIMAT) treffer = Math.max(treffer, 1 - an);
      }
    }
    if (hz > 0) {
      const x = mx + hx * r;
      const y = my - hy * r;
      schein(ctx, x, y, h * (0.14 + treffer * 0.2), angriff && treffer > 0.45 ? ROT : BERNSTEIN, 0.35 + treffer * 0.4);
      sammler.punkt(x, y, px * 4, 1, HELL);
      if (angriff) {
        // Schutzkuppel: leuchtet bei jedem Einschlag auf
        for (let i = 0; i < 40; i++) {
          const w = (i / 40) * TAU + zeit * 0.5;
          sammler.punkt(x + Math.cos(w) * h * 0.11, y + Math.sin(w) * h * 0.075, px * 1.3, 0.3 + treffer * 0.7, HELL);
        }
      }
    }
    sammler.male(ctx);
  };
}

// ─── Platine ────────────────────────────────────────────────────────

function platine(saat: number): Maler {
  const zufall = zufallAus(saat);
  const sammler = new Sammler();
  const fest: { o: Ort; hell: number }[] = [];
  const bahnen: Ort[][] = [];
  const kasten = (cx: number, cz: number, bx: number, bz: number, hoch: number, hell: number) => {
    for (const y of [0, hoch]) {
      for (let i = 0; i <= 1; i += (bx > 0.9 ? 0.022 : 0.05) / Math.max(bx, bz) / 1.1) {
        const x = (i * 2 - 1) * bx, z = (i * 2 - 1) * bz;
        fest.push({ o: [cx + x, y, cz - bz], hell }, { o: [cx + x, y, cz + bz], hell }, { o: [cx - bx, y, cz + z], hell }, { o: [cx + bx, y, cz + z], hell });
      }
    }
  };
  kasten(0, 0, 1, 1, 0.22, 0.95);
  for (let x = -0.8; x <= 0.81; x += 0.16) for (let z = -0.8; z <= 0.81; z += 0.16) fest.push({ o: [x, 0.22, z], hell: 0.45 });
  // Leiterbahnen: vom Kern nach außen, mit einem rechten Knick
  for (let seite = 0; seite < 4; seite++) {
    for (let i = 0; i < 9; i++) {
      const quer = -0.88 + i * 0.22;
      const knick = 1.35 + zufall() * 1.3;
      const versatz = quer * (1.6 + zufall() * 1.1);
      const ende = 3.2 + zufall() * 1.6;
      const roh: [number, number][] = [];
      for (let a = 1; a < knick; a += 0.07) roh.push([a, quer]);
      const schritte = Math.max(1, Math.ceil(Math.abs(versatz - quer) / 0.07));
      for (let k = 0; k <= schritte; k++) roh.push([knick, quer + ((versatz - quer) * k) / schritte]);
      for (let a = knick; a < ende; a += 0.07) roh.push([a, versatz]);
      bahnen.push(roh.map(([a, q]) => (seite === 0 ? [a, 0, q] : seite === 1 ? [-a, 0, q] : seite === 2 ? [q, 0, a] : [q, 0, -a]) as Ort));
    }
  }
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * TAU + zufall() * 0.4;
    const weit = 2.6 + zufall() * 1.5;
    kasten(Math.cos(w) * weit, Math.sin(w) * weit, 0.18 + zufall() * 0.2, 0.14 + zufall() * 0.2, 0.12 + zufall() * 0.45, 0.6);
  }
  const versatz = zufall() * 7;
  const TAKT = 7;

  return (ctx, b, h, zeit) => {
    const lauf = (zeit + versatz) % TAKT;
    const runde = Math.floor((zeit + versatz) / TAKT);
    const wahl = zufallAus(saat + runde * 97);
    const loch: Ort = [-0.55 + wahl() * 1.1, 0.22, -0.3 + wahl() * 0.85];
    const spur = Math.floor(wahl() * bahnen.length);
    const offen = weich(1.5, 1.7, lauf) * (1 - weich(4, 4.4, lauf));
    const gier = 0.62 + Math.sin(zeit * 0.16 + versatz) * 0.45;
    const cg = Math.cos(gier), sg = Math.sin(gier);
    const nah = h * 0.36;
    const zeige = (x: number, y: number, z: number): Ort => {
      const x1 = x * cg - z * sg;
      const z1 = x * sg + z * cg;
      const tief = 5.4 / (5.4 - z1 * 0.72 - y * 0.5);
      return [b * 0.56 + x1 * nah * tief, h * 0.56 + (z1 * 0.56 - y * 0.95) * nah * tief, tief];
    };
    const px = Math.max(1, h / 170);
    const [lx, ly] = zeige(...loch);
    schein(ctx, b * 0.56, h * 0.55, h * 0.75, BERNSTEIN, 0.2);
    schein(ctx, lx, ly, h * 0.42, ROT, offen * (0.42 + 0.12 * Math.sin(zeit * 8)));
    schein(ctx, lx, ly, h * 0.5, HELL, weich(4.1, 4.4, lauf) * (1 - weich(4.5, 5.8, lauf)) * 0.45);

    const licht = (x: number, y: number, z: number, hell: number, groesse: number, farbe: number) => {
      const d = Math.hypot(x - loch[0], z - loch[2]);
      const rotWelle = lauf > 1.5 ? Math.exp(-((d - (lauf - 1.5) * 2.4) ** 2) * 7) * Math.exp(-(lauf - 1.5)) : 0;
      const heil = lauf > 4.1 ? Math.exp(-((d - (lauf - 4.1) * 2.8) ** 2) * 5) * Math.exp(-(lauf - 4.1) * 0.7) : 0;
      const wunde = offen * (1 - weich(0.25, 0.75, d));
      const r = rotWelle + wunde;
      const [sx, sy, tief] = zeige(x, y + wunde * 0.24 * (0.6 + 0.4 * Math.sin(zeit * 9 + x * 30 + z * 17)) + heil * 0.12, z);
      const rand = 1 - weich(2.4, 4.8, Math.hypot(x, z)) * 0.85;
      sammler.punkt(sx, sy, px * groesse * tief * (1 + r * 0.6 + heil * 0.5), (hell + r + heil) * rand, r > 0.3 ? ROT : heil > 0.25 ? HELL : farbe);
    };
    for (const p of fest) licht(p.o[0], p.o[1], p.o[2], p.hell * 0.8, 1.5, p.hell > 0.9 ? HELL : BERNSTEIN);
    bahnen.forEach((bahn, nr) => {
      const kopf = ((zeit * (0.24 + (nr % 5) * 0.05) + nr * 0.37) % 1.25) * bahn.length;
      bahn.forEach((o, i) => {
        const hinter = (nr % 2 ? i : bahn.length - i) - kopf;
        const puls = hinter < 0 && hinter > -9 ? 1 + hinter / 9 : 0;
        licht(o[0], o[1], o[2], 0.34 + puls * 0.66, 1.25 + puls * 1.1, puls > 0.6 ? HELL : BERNSTEIN);
      });
      // Der Angriff kommt über genau eine Leiterbahn herein
      if (nr === spur && lauf < 1.6) {
        const wo = (1 - lauf / 1.5) * bahn.length;
        bahn.forEach((o, i) => {
          if (i < wo || i > wo + 16) return;
          const [sx, sy, tief] = zeige(...o);
          sammler.punkt(sx, sy, px * 2.8 * tief, 1 - (i - wo) / 16, ROT);
        });
      }
    });
    sammler.male(ctx);
  };
}

// ─── Netz ───────────────────────────────────────────────────────────

function netz(saat: number): Maler {
  const zufall = zufallAus(saat);
  const sammler = new Sammler();
  const schichten = [7, 13, 18, 13, 7].map((n, s) =>
    Array.from({ length: n }, (_, i): Ort => {
      const w = (i / n) * TAU + s * 0.35;
      const weit = (0.5 + n * 0.047) * (i % 3 === 2 ? 0.5 : 1);
      return [(s - 2) * 1.12, Math.cos(w) * weit, Math.sin(w) * weit];
    }));
  const faeden: { von: Ort; nach: Ort; s: number; z: number }[] = [];
  for (let s = 0; s < 4; s++) {
    for (const von of schichten[s]) {
      for (let k = 0; k < 4; k++) faeden.push({ von, nach: schichten[s + 1][Math.floor(zufall() * schichten[s + 1].length)], s, z: zufall() });
    }
  }
  const versatz = zufall() * 6;

  return (ctx, b, h, zeit) => {
    const lauf = ((zeit + versatz) % 4.6) / 4.6;
    const welle = lauf * 7.4 - 0.7; // in Schichten gezählt
    const dreh = zeit * 0.2 + versatz;
    const gier = -0.42 + Math.sin(zeit * 0.21 + versatz) * 0.34;
    const cd = Math.cos(dreh), sd = Math.sin(dreh), cg = Math.cos(gier), sg = Math.sin(gier);
    const nah = h * 0.31;
    const zeige = (x: number, y: number, z: number): Ort => {
      const y1 = y * cd - z * sd;
      const z1 = y * sd + z * cd;
      const x2 = x * cg + z1 * sg;
      const z2 = -x * sg + z1 * cg;
      const tief = 5 / (5 - z2);
      return [b * 0.54 + x2 * nah * tief, h * 0.52 - (y1 + x2 * 0.1) * nah * tief, tief];
    };
    const px = Math.max(1, h / 170);
    schein(ctx, b * 0.54, h * 0.52, h * 0.9, BERNSTEIN, 0.18);
    const durchbruch = welle > 4 ? Math.exp(-(welle - 4) * 1.1) : 0;
    const [ex, ey] = zeige(2.24, 0, 0);
    schein(ctx, ex, ey, h * 0.75, HELL, durchbruch * 0.42);

    for (const f of faeden) {
      for (let i = 0; i < 26; i++) {
        const t = i / 26;
        const ort = f.s + t - f.z * 0.5;
        const d = welle - ort;
        const puls = d > 0 ? Math.exp(-d * 4.2) : 0;
        const [x, y, tief] = zeige(
          f.von[0] + (f.nach[0] - f.von[0]) * t, f.von[1] + (f.nach[1] - f.von[1]) * t, f.von[2] + (f.nach[2] - f.von[2]) * t);
        sammler.punkt(x, y, px * (1.05 + puls * 1.5) * tief, (0.27 + puls * 0.8) * tief * tief * 0.9, puls > 0.5 ? HELL : BERNSTEIN);
      }
    }
    schichten.forEach((schicht, s) => schicht.forEach(([kx, ky, kz], nr) => {
      const d = welle - s;
      const puls = d > 0 ? Math.exp(-d * 1.7) : 0;
      const [x, y, tief] = zeige(kx, ky, kz);
      schein(ctx, x, y, h * (0.055 + puls * 0.035) * tief, BERNSTEIN, 0.3 + puls * 0.3);
      // Ein Knoten ist eine kleine Kugel aus Punkten
      for (let i = 0; i < 12; i++) {
        const w = i * 2.4 + nr + zeit * 0.6;
        const weit = px * (1.6 + puls * 3) * tief * (0.6 + (i % 4) * 0.42);
        sammler.punkt(x + Math.cos(w) * weit, y + Math.sin(w) * weit, px * 1.15 * tief, 0.4 + puls * 0.6, puls > 0.3 ? HELL : BERNSTEIN);
      }
      sammler.punkt(x, y, px * 2.4 * tief, 0.75 + puls * 0.25, HELL);
    }));
    // Durchbruch: das Ergebnis strahlt nach außen
    if (durchbruch > 0.03) {
      for (let i = 0; i < 90; i++) {
        const w = i * 2.39996;
        const weit = (1 - durchbruch) * (0.8 + (i % 7) * 0.28);
        const [x, y, tief] = zeige(2.1 + (1 - durchbruch) * (0.4 + (i % 5) * 0.32), Math.cos(w) * weit, Math.sin(w) * weit);
        sammler.punkt(x, y, px * 1.7 * tief, durchbruch, i % 3 ? BERNSTEIN : HELL);
      }
    }
    sammler.male(ctx);
  };
}

/** Baut das Motiv einer Rubrik. Die Saat sorgt dafür, dass keine Karte der anderen gleicht. */
export function baueWelt(rubrik: FeedRubrik, saat: number): Maler {
  if (rubrik === "schwachstellen") return platine(saat);
  if (rubrik === "ki-durchbrueche") return netz(saat);
  return erde(saat, rubrik === "angriffe");
}
