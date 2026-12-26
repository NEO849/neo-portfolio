// ═══════════════════════════════════════════════════════════════════
// ABLAUF: Drehbuch eines simulierten Angriffs (reine Zeitrechnung)
// Anflug → Lücke gefunden → Lücke geschlossen → Ruhe. Die Szene fragt nur
// "was gilt nach t Sekunden?" und zeichnet das Ergebnis.
// ═══════════════════════════════════════════════════════════════════

export const DAUER = { anflug: 1.5, offen: 2.6, geschlossen: 2.6, ruhe: 2.4 } as const;
export const ANGRIFF_GESAMT = DAUER.anflug + DAUER.offen + DAUER.geschlossen + DAUER.ruhe;

/** Sekunden, bis sich die Stadt nach dem Laden aufgebaut hat. */
export const AUFBAU_DAUER = 3.4;

export type Phase = "anflug" | "offen" | "geschlossen" | "ruhe";

export const PHASEN_TEXT: Record<"offen" | "geschlossen", string> = {
  offen: "Lücke gefunden",
  geschlossen: "Lücke geschlossen",
};

export function phaseNach(sekunden: number): Phase {
  if (sekunden < DAUER.anflug) return "anflug";
  if (sekunden < DAUER.anflug + DAUER.offen) return "offen";
  if (sekunden < DAUER.anflug + DAUER.offen + DAUER.geschlossen) return "geschlossen";
  return "ruhe";
}
