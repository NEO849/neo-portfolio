// ═══════════════════════════════════════════════════════════════════
// TESTS: Firmenauftritt — Netz, Prüf-Linse, Belege, Protokoll
// ═══════════════════════════════════════════════════════════════════

import { erzeugeNetz, nachleuchten, phaseNachScan } from "../hilfsmittel/angriffsflaeche";
import { automatischeLinse, glutSeit, inLinse, neuerKartenZustand, pruefeKnoten } from "../hilfsmittel/pruefLinse";
import { ABLAUF, berechneBelege, FIRMA, GRUNDSAETZE, VERSPRECHEN } from "../models/firmaDaten";
import { REPORTE, WEITERE_BEFUNDE } from "../models/referenzenDaten";
import {
  maskiereKontext,
  maskiereText,
  neueFehlerReferenz,
  protokollAbonnieren,
  protokollEintraege,
  protokollFuer,
  protokollZuruecksetzen,
  setzeKonsole,
} from "../dienste/protokoll";
import { istDuplikat, ohneAbfrage } from "../dienste/fehlerUeberwachung";

describe("Angriffsfläche (Netz-Logik, geteilt mit Remotion)", () => {
  it("ist deterministisch: gleicher Startwert → identisches Netz", () => {
    expect(erzeugeNetz(16, 9, 849)).toEqual(erzeugeNetz(16, 9, 849));
  });

  it("liefert anderes Netz bei anderem Startwert", () => {
    expect(erzeugeNetz(16, 9, 1)).not.toEqual(erzeugeNetz(16, 9, 2));
  });

  it("hält alle Knoten im Bild und Kanten zeigen auf gültige Knoten", () => {
    const { knotenListe, kantenListe } = erzeugeNetz(12, 8, 849);
    expect(knotenListe.length).toBeGreaterThan(40);
    for (const knoten of knotenListe) {
      expect(knoten.xPos).toBeGreaterThan(0);
      expect(knoten.xPos).toBeLessThan(1);
      expect(knoten.yPos).toBeGreaterThan(0);
      expect(knoten.yPos).toBeLessThan(1);
    }
    for (const kante of kantenListe) {
      expect(knotenListe[kante.von]).toBeDefined();
      expect(knotenListe[kante.nach]).toBeDefined();
    }
  });

  it("Scan-Phase ist periodisch (nahtloser Loop)", () => {
    expect(phaseNachScan(0.25, 0.25)).toBe(0);
    expect(phaseNachScan(1.25, 0.25)).toBeCloseTo(0);
    expect(phaseNachScan(0.1, 0.3)).toBeCloseTo(0.8);
    expect(nachleuchten(0)).toBe(1);
    expect(nachleuchten(0.5)).toBe(0);
  });
});

describe("Prüf-Linse", () => {
  const knotenListe = [
    { id: 0, xPos: 0.5, yPos: 0.5, groesse: 6, befund: true },
    { id: 1, xPos: 0.1, yPos: 0.1, groesse: 6, befund: false },
  ];

  it("prüft nur Knoten im Linsenbereich und zählt Befunde", () => {
    const zustand = neuerKartenZustand();
    const neu = pruefeKnoten(zustand, knotenListe, 1000, 1000, { xPx: 500, yPx: 500, halbeKante: 50 }, -100, -100, 1000);
    expect(neu).toBe(1);
    expect(zustand.geprueftAnzahl).toBe(1);
    expect(zustand.befundAnzahl).toBe(1);
  });

  it("zählt einen Knoten nie doppelt", () => {
    const zustand = neuerKartenZustand();
    const linse = { xPx: 500, yPx: 500, halbeKante: 50 };
    pruefeKnoten(zustand, knotenListe, 1000, 1000, linse, -100, -100, 1000);
    pruefeKnoten(zustand, knotenListe, 1000, 1000, linse, -100, -100, 1100);
    expect(zustand.geprueftAnzahl).toBe(1);
  });

  it("die Prüf-Linie erfasst Knoten auch bei großen Sprüngen pro Bild", () => {
    const zustand = neuerKartenZustand();
    pruefeKnoten(zustand, knotenListe, 1000, 1000, null, 60, 140, 0); // Sprung über x=100
    expect(zustand.geprueftAm.has(1)).toBe(true);
  });

  it("beim Loop-Rücksprung der Linie wird nichts gezählt", () => {
    const zustand = neuerKartenZustand();
    pruefeKnoten(zustand, knotenListe, 1000, 1000, null, 1060, -60, 0);
    expect(zustand.geprueftAnzahl).toBe(0);
  });

  it("Glut klingt ab und Automatik-Linse bleibt im Bild", () => {
    expect(glutSeit(undefined, 0)).toBe(0);
    expect(glutSeit(0, 0)).toBe(1);
    expect(glutSeit(0, 5000)).toBe(0);
    expect(inLinse({ xPx: 0, yPx: 0, halbeKante: 10 }, 10, -10)).toBe(true);
    for (let zeit = 0; zeit < 60_000; zeit += 1700) {
      const linse = automatischeLinse(zeit, 1440, 900, 90);
      expect(linse.xPx).toBeGreaterThanOrEqual(0);
      expect(linse.xPx).toBeLessThanOrEqual(1440);
      expect(linse.yPx).toBeGreaterThanOrEqual(0);
      expect(linse.yPx).toBeLessThanOrEqual(900);
    }
  });
});

describe("Firmen-Daten", () => {
  it("Belege werden aus den Referenzen berechnet, nicht ausgedacht", () => {
    const belege = berechneBelege();
    expect(belege.gesamt).toBe(REPORTE.length + WEITERE_BEFUNDE.length);
    const summe = Object.values(belege.nachSchwere).reduce((a, b) => a + b, 0);
    expect(summe).toBe(belege.gesamt);
  });

  it("Ablauf hat 5 Phasen in richtiger Reihenfolge", () => {
    expect(ABLAUF.map((phase) => phase.nummer)).toEqual(["01", "02", "03", "04", "05"]);
  });

  it("sichtbare Texte enthalten keine Gedankenstriche (Hausstil-Bann)", () => {
    const texte = [
      ...Object.values(FIRMA),
      ...VERSPRECHEN,
      ...ABLAUF.flatMap((phase) => [phase.titel, phase.text, phase.ergebnis]),
      ...GRUNDSAETZE.flatMap((grundsatz) => [grundsatz.titel, grundsatz.text]),
    ];
    for (const text of texte) expect(text).not.toMatch(/[–—]/);
  });

  it("die Freigabe-Regel ist sichtbar zugesagt (§ 202a StGB)", () => {
    expect(VERSPRECHEN.some((zeile) => zeile.includes("Freigabe"))).toBe(true);
  });
});

describe("Protokoll-Dienst", () => {
  beforeEach(() => {
    setzeKonsole(false);
    protokollZuruecksetzen();
  });

  it("maskiert E-Mail, Telefon und Token", () => {
    const text = maskiereText("Mail max@firma.de, Tel +49 172 5555 1234, Token abcdefghijklmnopqrstuvwxyz123456");
    expect(text).not.toContain("max@firma.de");
    expect(text).not.toContain("5555");
    expect(text).not.toContain("abcdefghijklmnopqrstuvwxyz123456");
  });

  it("lässt Datum und lange deutsche Wörter stehen, maskiert URL-kodierte Mails", () => {
    expect(maskiereText("am 2026-12-14 um 10:00")).toBe("am 2026-12-14 um 10:00");
    expect(maskiereText("Datenschutzgrundverordnungsprüfung")).toBe("Datenschutzgrundverordnungsprüfung");
    expect(maskiereText("q=max%40firma.de")).not.toContain("firma.de");
    expect(ohneAbfrage("https://x.de/bild.png?token=abc#frag")).toBe("https://x.de/bild.png");
  });

  it("entfernt sensible Schlüssel komplett", () => {
    const ergebnis = maskiereKontext({ passwort: "geheim123", tiefer: { apiKey: "x", sicher: "ok" } }) as Record<string, Record<string, string>>;
    expect(ergebnis.passwort).toBe("[entfernt]");
    expect(ergebnis.tiefer.apiKey).toBe("[entfernt]");
    expect(ergebnis.tiefer.sicher).toBe("ok");
  });

  it("schreibt strukturierte Einträge mit Bereich und Sitzung", () => {
    protokollFuer("test").info("Hallo", { zahl: 1 });
    const [eintrag] = protokollEintraege();
    expect(eintrag.bereich).toBe("test");
    expect(eintrag.stufe).toBe("info");
    expect(eintrag.sitzung).toMatch(/^[A-Z2-9]{6}$/);
    expect(eintrag.kontext).toEqual({ zahl: 1 });
  });

  it("Fehler bekommen eine vorlesbare Referenz", () => {
    const referenz = protokollFuer("test").fehler("kaputt");
    expect(referenz).toMatch(/^F-[A-Z2-9]{4}$/);
    expect(neueFehlerReferenz()).toMatch(/^F-[A-Z2-9]{4}$/);
    expect(protokollEintraege().slice(-1)[0]?.referenz).toBe(referenz);
  });

  it("Ringpuffer ist begrenzt (kein Speicherleck)", () => {
    const log = protokollFuer("last");
    for (let index = 0; index < 450; index++) log.fein(`eintrag ${index}`);
    expect(protokollEintraege().length).toBe(200);
  });

  it("ein defekter Zuhörer bricht das Logging nicht", () => {
    const abmelden = protokollAbonnieren(() => { throw new Error("kaputt"); });
    expect(() => protokollFuer("test").warnung("trotzdem")).not.toThrow();
    abmelden();
  });

  it("Duplikat-Schutz fasst gleiche Meldungen im Zeitfenster zusammen", () => {
    expect(istDuplikat("x", 1000)).toBe(false);
    expect(istDuplikat("x", 2000)).toBe(true);
    expect(istDuplikat("x", 9000)).toBe(false);
  });
});

describe("Hausstil: keine Gedankenstriche in sichtbaren Daten", () => {
  it("Datenmodule enthalten weder – noch —", async () => {
    const module = await Promise.all([
      import("../models/daten"),
      import("../models/referenzenDaten"),
      import("../models/programmDaten"),
      import("../models/firmaDaten"),
    ]);
    for (const modul of module) expect(JSON.stringify(modul)).not.toMatch(/[–—]/);
  });
});

import { aktionLaeuft, deutschesDatum, euroKompakt, rabattPreis, restTage } from "../hilfsmittel/preise";
import { anteilAmSchaden, empfehlePaket } from "../hilfsmittel/empfehlung";
import { EINFUEHRUNG, ERFOLGSMODELL, PAKETE, PIPELINE, SCHWEREGRADE } from "../models/angebotDaten";

describe("Preise und Einführungsaktion (UWG: Zeitraum Pflicht)", () => {
  it("Aktion gilt nur im Zeitraum, Enddatum ganztägig", () => {
    expect(aktionLaeuft(new Date(2026, 11, 14, 23, 59), "2026-12-15", "2027-03-31")).toBe(false);
    expect(aktionLaeuft(new Date(2026, 11, 15, 0, 0), "2026-12-15", "2027-03-31")).toBe(true);
    expect(aktionLaeuft(new Date(2027, 2, 31, 23, 59), "2026-12-15", "2027-03-31")).toBe(true);
    expect(aktionLaeuft(new Date(2027, 3, 1, 0, 0), "2026-12-15", "2027-03-31")).toBe(false);
  });

  it("Resttage zählen den heutigen Tag mit und werden nie negativ", () => {
    expect(restTage(new Date(2027, 2, 31, 15), "2027-03-31")).toBe(1);
    expect(restTage(new Date(2027, 2, 30), "2027-03-31")).toBe(2);
    expect(restTage(new Date(2027, 5, 1), "2027-03-31")).toBe(0);
  });

  it("15 % werden auf glatte 5 € gerundet", () => {
    expect(rabattPreis(4900, 15)).toBe(4165);
    expect(rabattPreis(2900, 15)).toBe(2465);
    expect(rabattPreis(8900, 15)).toBe(7565);
    expect(rabattPreis(1000, 0)).toBe(1000);
  });

  it("Aktionsdaten sind gültig und Pflichtangaben vorhanden", () => {
    expect(EINFUEHRUNG.rabattProzent).toBe(15);
    expect(deutschesDatum(EINFUEHRUNG.endDatum)).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
    expect(EINFUEHRUNG.bedingung.length).toBeGreaterThan(10);
  });

  it("Pakete steigen im Preis, genau eines ist empfohlen", () => {
    const preise = PAKETE.map((paket) => paket.listenpreis);
    expect([...preise].sort((a, b) => a - b)).toEqual(preise);
    expect(PAKETE.filter((paket) => paket.empfohlen)).toHaveLength(1);
  });

  it("Erfolgsprämien fallen mit dem Schweregrad", () => {
    const werte = SCHWEREGRADE.map((stufe) => ERFOLGSMODELL.praemien[stufe.stufe]);
    for (let index = 1; index < werte.length; index++) expect(werte[index]).toBeLessThanOrEqual(werte[index - 1]);
  });

  it("Pipeline-Trichter wird nach unten schmaler", () => {
    for (let index = 1; index < PIPELINE.length; index++) expect(PIPELINE[index].breite).toBeLessThan(PIPELINE[index - 1].breite);
  });

  it("kompakte Euro-Anzeige", () => {
    expect(euroKompakt(4_250_000)).toBe("4,25 Mio. €");
  });
});

describe("Nutzen-Rechner", () => {
  it("empfiehlt nach nachvollziehbaren Regeln", () => {
    expect(empfehlePaket(new Set()).paketId).toBeNull();
    expect(empfehlePaket(new Set(["kiFunktion"])).paketId).toBe("ki-check");
    expect(empfehlePaket(new Set(["webApp"])).paketId).toBe("web-pentest");
    expect(empfehlePaket(new Set(["api", "kiFunktion"])).paketId).toBe("komplett");
    expect(empfehlePaket(new Set(["kundendaten"])).paketId).toBeNull();
  });

  it("Anteil am Schaden ist korrekt berechnet", () => {
    expect(anteilAmSchaden(4165, 4_250_000)).toBe(0.1);
    expect(anteilAmSchaden(100, 0)).toBe(0);
  });
});
