// TEST: Stadtmodell und Angriffs-Drehbuch der Startseiten-Animation
import { describe, expect, it } from "vitest";
import { ART, baueStadt, gelaende } from "../bausteine/raum3d/stadt/stadtModell";
import { ANGRIFF_GESAMT, DAUER, phaseNach } from "../bausteine/raum3d/stadt/ablauf";

describe("Stadtmodell", () => {
  const voll = baueStadt(1);
  const mobil = baueStadt(0.62);

  it("liefert nur gültige Koordinaten und Arten", () => {
    expect(voll.positionen.length).toBe(voll.anzahl * 3);
    expect(voll.positionen.every(Number.isFinite)).toBe(true);
    expect(voll.verdeck.every(Number.isFinite)).toBe(true);
    expect(voll.verdeck.length % 9).toBe(0);
    const arten = new Set<number>();
    for (let i = 0; i < voll.anzahl; i++) arten.add(voll.merkmale[i * 2 + 1]);
    expect([...arten].sort()).toEqual(Object.values(ART).sort());
  });

  it("bleibt im Punkte-Budget (Ladezeit und Bildrate)", () => {
    expect(voll.anzahl).toBeLessThan(80_000);
    expect(mobil.anzahl).toBeLessThan(voll.anzahl * 0.75);
  });

  it("zeigt in jeder Dichte dieselbe Stadt", () => {
    expect(mobil.ziele).toEqual(voll.ziele);
    expect(mobil.verdeck).toEqual(voll.verdeck);
  });

  it("stellt die Burg auf den Felsen, die Altstadt bleibt flach", () => {
    expect(gelaende(-1.5, -8.6)).toBeGreaterThan(2.5);
    expect(gelaende(0, 4)).toBe(0);
  });
});

describe("Angriffs-Drehbuch", () => {
  it("läuft Anflug, Lücke, geschlossen, Ruhe in dieser Reihenfolge", () => {
    expect(phaseNach(0)).toBe("anflug");
    expect(phaseNach(DAUER.anflug)).toBe("offen");
    expect(phaseNach(DAUER.anflug + DAUER.offen)).toBe("geschlossen");
    expect(phaseNach(ANGRIFF_GESAMT)).toBe("ruhe");
  });
});
