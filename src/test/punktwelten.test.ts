import { describe, expect, it } from "vitest";
import { hatFoto } from "../bausteine/feed/feedTypen";
import { baueWelt } from "../bausteine/feed/punktwelt";
import { istLand } from "../bausteine/feed/weltkarte";
import { baueTrichter, hoeheBei, SCHRANKEN, TEIL, trichterRadius } from "../bausteine/raum3d/trichter/trichterModell";
import { PIPELINE } from "../models/angebotDaten";

/** Zeichenfläche, die nur mitschreibt, wo Punkte landen. */
function schreiber() {
  const punkte: number[] = [];
  const verlauf = { addColorStop: () => {} };
  const ctx = new Proxy({}, {
    get: (_, name) => {
      if (name === "createRadialGradient" || name === "createLinearGradient") return () => verlauf;
      if (name === "fillRect") return (...w: number[]) => punkte.push(...w);
      return () => {};
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, punkte };
}

describe("Weltkarte", () => {
  it("kennt Land und Meer", () => {
    expect(istLand(49.45, 11.08)).toBe(true); // Nürnberg
    expect(istLand(-25, 134)).toBe(true); // Australien
    expect(istLand(30, -45)).toBe(false); // Atlantik
    expect(istLand(0, -150)).toBe(false); // Pazifik
  });
});

describe("Feed-Punktwelten", () => {
  it.each(["news", "angriffe", "schwachstellen", "ki-durchbrueche"] as const)("%s zeichnet gültige, wiederholbare Punkte", (rubrik) => {
    const male = () => {
      const { ctx, punkte } = schreiber();
      baueWelt(rubrik, 7)(ctx, 640, 360, 12.5);
      return punkte;
    };
    const eins = male();
    expect(eins.length).toBeGreaterThan(400);
    expect(eins.every(Number.isFinite)).toBe(true);
    expect(male()).toEqual(eins);
  });

  it("ersetzt nur Platzhalter-Cover, echte Fotos bleiben", () => {
    const eintrag = (bild: string) => ({ bild }) as unknown as Parameters<typeof hatFoto>[0];
    expect(hatFoto(eintrag("/daten/feed/cover-news.svg"))).toBe(false);
    expect(hatFoto(eintrag(""))).toBe(false);
    expect(hatFoto(eintrag("https://beispiel.example/foto.jpg"))).toBe(true);
  });
});

describe("Trichter-Modell", () => {
  it("wird nach unten enger und trägt alle Teile", () => {
    for (let t = 0.1; t <= 1.001; t += 0.1) {
      expect(trichterRadius(t)).toBeLessThan(trichterRadius(t - 0.1));
      expect(hoeheBei(t)).toBeLessThan(hoeheBei(t - 0.1));
    }
    const { anzahl, positionen, merkmale } = baueTrichter(0.62);
    expect(positionen).toHaveLength(anzahl * 3);
    expect(positionen.every(Number.isFinite)).toBe(true);
    const teile = new Set<number>();
    const schranken = new Set<number>();
    for (let i = 0; i < anzahl; i++) {
      teile.add(merkmale[i * 3 + 1]);
      if (merkmale[i * 3 + 1] === TEIL.schranke) schranken.add(merkmale[i * 3 + 2]);
    }
    expect([...teile].sort()).toEqual(Object.values(TEIL));
    // Die Seite verspricht 12 Prüfschranken: genau so viele sind zu sehen
    expect(schranken.size).toBe(SCHRANKEN);
    expect(PIPELINE.some((s) => JSON.stringify(s).includes(`${SCHRANKEN} Prüfschranken`))).toBe(true);
    expect(PIPELINE).toHaveLength(5);
  });
});
