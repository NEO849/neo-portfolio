// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: AngriffsflaechenKarte, interaktive Live-Karte im Hero
//
// Ein Netz aus Systemen (Knoten) und Verbindungen. Eine Prüf-Linse folgt
// der Maus (Touch/ohne Maus: ruhige Automatik-Bahn), dazu fährt eine
// Prüf-Linie periodisch durchs Bild. Erreichte Knoten werden "geprüft",
// Befund-Knoten bekommen ein Fadenkreuz. Die Zähler gehen per Callback
// an die View. Gleiche Netz-Logik wie der Remotion-Systemfilm.
//
// Performance-Regeln: Canvas 2D, Raster einmal vorgerendert, DPR max. 2,
// Pause wenn unsichtbar (IntersectionObserver + Tab-Wechsel), Zähler nur
// alle 250 ms an React (kein Re-Render pro Bild).
// Barrierefreiheit: dekorativ (aria-hidden); bei reduzierter Bewegung ein
// einziges statisches Bild ohne Animation.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef, type RefObject } from "react";
import { erzeugeNetz, type Kante, type Knoten } from "../hilfsmittel/angriffsflaeche";
import { automatischeLinse, glutSeit, inLinse, neuerKartenZustand, pruefeKnoten, type Linse } from "../hilfsmittel/pruefLinse";
import { useBewegungErlaubt } from "../bewegung/hooks/useBewegungErlaubt";
import { protokollFuer } from "../dienste/protokoll";

const log = protokollFuer("angriffsflaeche");

const AKZENT = "224, 166, 90";
const HELL = "239, 233, 223";
const SCAN_PERIODE_MS = 9000;
const MAUS_RUHEZEIT_MS = 2600;
const ZAEHLER_TAKT_MS = 250;
const STARTWERT = 849;

export interface KartenZaehler {
  readonly gesamt: number;
  readonly geprueft: number;
  readonly befunde: number;
}

interface Eigenschaften {
  /** Element, dessen Mausbewegungen die Linse steuern (meist die Hero-Sektion). */
  readonly bereichReferenz: RefObject<HTMLElement | null>;
  readonly beiZaehler?: (zaehler: KartenZaehler) => void;
  readonly klassen?: string;
}

interface Netz {
  knotenListe: Knoten[];
  kantenListe: Kante[];
}

/** Rastert das feine Gitter einmal in ein Offscreen-Canvas (statt jedes Bild). */
function zeichneRaster(breite: number, hoehe: number, pixelDichte: number): HTMLCanvasElement {
  const raster = document.createElement("canvas");
  raster.width = Math.ceil(breite * pixelDichte);
  raster.height = Math.ceil(hoehe * pixelDichte);
  const stift = raster.getContext("2d");
  if (!stift) return raster;
  stift.scale(pixelDichte, pixelDichte);
  for (const [abstand, farbe] of [[40, "rgba(255,244,228,0.035)"], [200, "rgba(255,244,228,0.07)"]] as const) {
    stift.strokeStyle = farbe;
    stift.lineWidth = 1;
    stift.beginPath();
    for (let x = 0.5; x < breite; x += abstand) { stift.moveTo(x, 0); stift.lineTo(x, hoehe); }
    for (let y = 0.5; y < hoehe; y += abstand) { stift.moveTo(0, y); stift.lineTo(breite, y); }
    stift.stroke();
  }
  return raster;
}

function zeichneKlammern(stift: CanvasRenderingContext2D, mitteX: number, mitteY: number, halbe: number, laenge: number) {
  const links = mitteX - halbe, rechts = mitteX + halbe, oben = mitteY - halbe, unten = mitteY + halbe;
  stift.beginPath();
  stift.moveTo(links, oben + laenge); stift.lineTo(links, oben); stift.lineTo(links + laenge, oben);
  stift.moveTo(rechts - laenge, oben); stift.lineTo(rechts, oben); stift.lineTo(rechts, oben + laenge);
  stift.moveTo(links, unten - laenge); stift.lineTo(links, unten); stift.lineTo(links + laenge, unten);
  stift.moveTo(rechts - laenge, unten); stift.lineTo(rechts, unten); stift.lineTo(rechts, unten - laenge);
  stift.stroke();
}

export function AngriffsflaechenKarte({ bereichReferenz, beiZaehler, klassen = "" }: Eigenschaften) {
  const leinwandReferenz = useRef<HTMLCanvasElement | null>(null);
  const bewegungErlaubt = useBewegungErlaubt();
  const zaehlerReferenz = useRef(beiZaehler);
  zaehlerReferenz.current = beiZaehler;

  useEffect(() => {
    const leinwand = leinwandReferenz.current;
    if (!leinwand) return;
    const stift = leinwand.getContext("2d", { alpha: false });
    if (!stift) {
      log.warnung("Canvas 2D nicht verfügbar: Karte entfällt, Poster bleibt sichtbar");
      return;
    }

    let breite = 0, hoehe = 0, pixelDichte = 1;
    let netz: Netz = { knotenListe: [], kantenListe: [] };
    let raster: HTMLCanvasElement | null = null;
    let zustand = neuerKartenZustand();
    let laufNummer = 0;
    let sichtbar = true;
    let startZeit = performance.now();
    let letzterZaehlerTakt = 0;
    let maus: { x: number; y: number; zeit: number } | null = null;
    let linseGlatt: { x: number; y: number } | null = null;
    let scanVorher = Number.NEGATIVE_INFINITY;
    let defekt = false; // nach einem Zeichenfehler endgültig aus (kein Neustart-Flackern)

    const aufbauen = () => {
      const rechteck = leinwand.getBoundingClientRect();
      breite = Math.max(1, Math.round(rechteck.width));
      hoehe = Math.max(1, Math.round(rechteck.height));
      pixelDichte = Math.min(2, window.devicePixelRatio || 1);
      leinwand.width = Math.round(breite * pixelDichte);
      leinwand.height = Math.round(hoehe * pixelDichte);
      const spalten = Math.max(6, Math.round(breite / 115));
      const zeilen = Math.max(6, Math.round(hoehe / 100));
      netz = erzeugeNetz(spalten, zeilen, STARTWERT);
      raster = zeichneRaster(breite, hoehe, pixelDichte);
      zustand = neuerKartenZustand();
      log.fein("Karte aufgebaut", { breite, hoehe, knoten: netz.knotenListe.length, kanten: netz.kantenListe.length });
    };

    const zeichne = (jetzt: number) => {
      const laufzeit = jetzt - startZeit;
      const halbeKante = breite < 768 ? 64 : 92;

      // Linse: Maus (geglättet), sonst Automatik-Bahn
      let linse: Linse;
      const mausAktiv = maus !== null && jetzt - maus.zeit < MAUS_RUHEZEIT_MS;
      const ziel = mausAktiv && maus ? { x: maus.x, y: maus.y } : (() => {
        const auto = automatischeLinse(laufzeit, breite, hoehe, halbeKante);
        return { x: auto.xPx, y: auto.yPx };
      })();
      linseGlatt = linseGlatt
        ? { x: linseGlatt.x + (ziel.x - linseGlatt.x) * 0.16, y: linseGlatt.y + (ziel.y - linseGlatt.y) * 0.16 }
        : ziel;
      linse = { xPx: linseGlatt.x, yPx: linseGlatt.y, halbeKante };

      const scanAnteil = (laufzeit % SCAN_PERIODE_MS) / SCAN_PERIODE_MS;
      const scanX = (-0.06 + scanAnteil * 1.12) * breite;

      pruefeKnoten(zustand, netz.knotenListe, breite, hoehe, bewegungErlaubt ? linse : null, scanVorher === Number.NEGATIVE_INFINITY ? scanX : scanVorher, scanX, jetzt);
      scanVorher = scanX;

      // ── Zeichnen ──
      stift.setTransform(pixelDichte, 0, 0, pixelDichte, 0, 0);
      stift.fillStyle = "#0d0c0b";
      stift.fillRect(0, 0, breite, hoehe);
      if (raster) stift.drawImage(raster, 0, 0, breite, hoehe);

      const position = (knoten: Knoten) => ({ x: knoten.xPos * breite, y: knoten.yPos * hoehe });

      // Kanten + Datenpakete
      stift.lineWidth = 1;
      for (const kante of netz.kantenListe) {
        const von = netz.knotenListe[kante.von], nach = netz.knotenListe[kante.nach];
        const a = position(von), b = position(nach);
        const glut = Math.max(glutSeit(zustand.geprueftAm.get(von.id), jetzt), glutSeit(zustand.geprueftAm.get(nach.id), jetzt));
        const imFokus = inLinse(linse, a.x, a.y) || inLinse(linse, b.x, b.y);
        const geprueft = zustand.geprueftAm.has(von.id) && zustand.geprueftAm.has(nach.id);
        stift.strokeStyle = imFokus
          ? `rgba(${AKZENT},0.55)`
          : glut > 0.02 ? `rgba(${AKZENT},${0.12 + glut * 0.4})`
          : geprueft ? `rgba(${AKZENT},0.11)` : `rgba(${HELL},0.075)`;
        stift.beginPath(); stift.moveTo(a.x, a.y); stift.lineTo(b.x, b.y); stift.stroke();

        if (bewegungErlaubt) {
          const anteil = ((laufzeit / 6000) + kante.versatz) % 1;
          stift.fillStyle = imFokus ? `rgba(${AKZENT},0.95)` : `rgba(${HELL},0.22)`;
          stift.fillRect(a.x + (b.x - a.x) * anteil - 1.5, a.y + (b.y - a.y) * anteil - 1.5, 3, 3);
        }
      }

      // Knoten
      stift.font = "500 10px 'JetBrains Mono', ui-monospace, monospace";
      for (const knoten of netz.knotenListe) {
        const { x, y } = position(knoten);
        const halb = knoten.groesse / 2;
        const glut = glutSeit(zustand.geprueftAm.get(knoten.id), jetzt);
        const imFokus = inLinse(linse, x, y);
        const geprueft = zustand.geprueftAm.has(knoten.id);

        stift.fillStyle = imFokus || glut > 0.02
          ? `rgba(${AKZENT},${imFokus ? (knoten.befund ? 0.95 : 0.7) : glut * 0.7})`
          : "#1b1a17";
        stift.fillRect(x - halb, y - halb, knoten.groesse, knoten.groesse);
        stift.strokeStyle = imFokus ? `rgba(${AKZENT},1)` : geprueft ? `rgba(${AKZENT},0.45)` : `rgba(${HELL},0.14)`;
        stift.strokeRect(x - halb + 0.5, y - halb + 0.5, knoten.groesse - 1, knoten.groesse - 1);

        if (knoten.befund && geprueft) {
          const zusammenziehen = imFokus ? 0 : (1 - glut) * 4;
          stift.strokeStyle = `rgba(${AKZENT},${imFokus ? 1 : 0.35 + glut * 0.65})`;
          stift.lineWidth = 1.2;
          zeichneKlammern(stift, x, y, halb + 7 + zusammenziehen, 5);
          stift.lineWidth = 1;
          if (imFokus) {
            stift.fillStyle = `rgba(${AKZENT},0.95)`;
            stift.fillText("BEFUND", x + halb + 12, y + 3);
          }
        }
      }

      // Prüf-Linie mit Schweif
      if (bewegungErlaubt) {
        const schweif = stift.createLinearGradient(scanX - 200, 0, scanX, 0);
        schweif.addColorStop(0, `rgba(${AKZENT},0)`);
        schweif.addColorStop(1, `rgba(${AKZENT},0.12)`);
        stift.fillStyle = schweif;
        stift.fillRect(scanX - 200, 0, 200, hoehe);
        stift.fillStyle = `rgba(${AKZENT},0.8)`;
        stift.fillRect(scanX, 0, 1.5, hoehe);

        // Linse: quadratischer Prüfbereich mit Fadenkreuz-Ecken + Koordinaten
        stift.fillStyle = `rgba(${AKZENT},0.035)`;
        stift.fillRect(linse.xPx - halbeKante, linse.yPx - halbeKante, halbeKante * 2, halbeKante * 2);
        stift.strokeStyle = `rgba(${AKZENT},0.9)`;
        stift.lineWidth = 1.4;
        zeichneKlammern(stift, linse.xPx, linse.yPx, halbeKante, 14);
        stift.lineWidth = 1;
        stift.strokeStyle = `rgba(${AKZENT},0.35)`;
        stift.beginPath();
        stift.moveTo(linse.xPx - 6, linse.yPx); stift.lineTo(linse.xPx + 6, linse.yPx);
        stift.moveTo(linse.xPx, linse.yPx - 6); stift.lineTo(linse.xPx, linse.yPx + 6);
        stift.stroke();
        stift.fillStyle = `rgba(${AKZENT},0.85)`;
        stift.fillText(
          `PRÜFBEREICH  X${String(Math.round(linse.xPx)).padStart(4, "0")} Y${String(Math.round(linse.yPx)).padStart(4, "0")}`,
          linse.xPx - halbeKante, linse.yPx - halbeKante - 8,
        );
      }

      if (jetzt - letzterZaehlerTakt > ZAEHLER_TAKT_MS) {
        letzterZaehlerTakt = jetzt;
        zaehlerReferenz.current?.({ gesamt: netz.knotenListe.length, geprueft: zustand.geprueftAnzahl, befunde: zustand.befundAnzahl });
      }
    };

    const schleife = (jetzt: number) => {
      if (!sichtbar || defekt) { laufNummer = 0; return; }
      try {
        zeichne(jetzt);
      } catch (fehler) {
        // Ein Zeichenfehler darf nicht in jeder Bildwiederholung erneut feuern.
        log.fehler("Zeichnen der Angriffsflächen-Karte fehlgeschlagen: Animation dauerhaft gestoppt", { fehler });
        defekt = true;
        laufNummer = 0;
        return;
      }
      laufNummer = requestAnimationFrame(schleife);
    };

    const starten = () => {
      if (defekt) return;
      if (!bewegungErlaubt) { zeichne(performance.now()); return; }
      if (laufNummer === 0 && sichtbar) laufNummer = requestAnimationFrame(schleife);
    };

    aufbauen();
    startZeit = performance.now();
    starten();
    log.info("Live-Karte gestartet", { animiert: bewegungErlaubt, knoten: netz.knotenListe.length });

    // Größe ändert sich → Netz neu aufbauen (entprellt)
    let groessenTimer = 0;
    // Nur bei echter Breitenänderung neu aufbauen: iOS ändert beim Ein-/Ausblenden
    // der Adressleiste nur die Höhe. Dann nur Leinwand anpassen, Zähler behalten.
    const groessenBeobachter = new ResizeObserver(() => {
      window.clearTimeout(groessenTimer);
      groessenTimer = window.setTimeout(() => {
        const neueBreite = Math.round(leinwand.getBoundingClientRect().width);
        if (neueBreite !== breite) {
          aufbauen();
        } else {
          hoehe = Math.max(1, Math.round(leinwand.getBoundingClientRect().height));
          leinwand.height = Math.round(hoehe * pixelDichte);
          raster = zeichneRaster(breite, hoehe, pixelDichte);
        }
        starten();
      }, 120);
    });
    groessenBeobachter.observe(leinwand);

    // Nur zeichnen, wenn sichtbar
    const sichtBeobachter = new IntersectionObserver(([eintrag]) => {
      sichtbar = Boolean(eintrag?.isIntersecting) && !document.hidden;
      if (sichtbar) starten();
    });
    sichtBeobachter.observe(leinwand);
    const beiTabWechsel = () => { sichtbar = !document.hidden; if (sichtbar) starten(); };
    document.addEventListener("visibilitychange", beiTabWechsel);

    // Maus steuert die Linse (nur echte Zeiger, Touch nutzt die Automatik)
    const bereich = bereichReferenz.current;
    const beiZeiger = (ereignis: PointerEvent) => {
      if (ereignis.pointerType !== "mouse") return;
      const rechteck = leinwand.getBoundingClientRect();
      maus = { x: ereignis.clientX - rechteck.left, y: ereignis.clientY - rechteck.top, zeit: performance.now() };
    };
    bereich?.addEventListener("pointermove", beiZeiger, { passive: true });

    return () => {
      cancelAnimationFrame(laufNummer);
      window.clearTimeout(groessenTimer);
      groessenBeobachter.disconnect();
      sichtBeobachter.disconnect();
      document.removeEventListener("visibilitychange", beiTabWechsel);
      bereich?.removeEventListener("pointermove", beiZeiger);
    };
  }, [bewegungErlaubt, bereichReferenz]);

  return <canvas ref={leinwandReferenz} aria-hidden className={`block w-full h-full ${klassen}`} />;
}
