// ═══════════════════════════════════════════════════════════════════
// MARKE: Design-Tokens für den Systemfilm
// Spiegelt exakt die Webseiten-Tokens (tailwind.config.js), damit Film und
// Seite dieselbe Sprache sprechen: warmes Graphit + EIN Bernstein-Akzent.
// Hier keine Magic Numbers in den Szenen, alles kommt aus dieser Datei.
// ═══════════════════════════════════════════════════════════════════

export const FARBEN = {
  grund: "#0d0c0b",
  flaeche: "#131210",
  erhaben: "#1b1a17",
  linie: "rgba(255,244,228,0.06)",
  linieStark: "rgba(255,244,228,0.12)",
  text: "#efe9df",
  textGedimmt: "#a39b8f",
  akzent: "#e0a65a",
  akzentTief: "#c98b3c",
  akzentHell: "#ecc489",
} as const;

/** Bernstein als RGB-Tripel für rgba()-Mischungen mit variabler Deckkraft. */
export const AKZENT_RGB = "224, 166, 90";

export const SCHRIFTEN = {
  anzeige: "'Manrope', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

/** Bildrate und Loop-Länge. Der Film ist periodisch: Bild 0 == Bild DAUER. */
export const BILDRATE = 30;
export const LOOP_SEKUNDEN = 12;
export const LOOP_BILDER = BILDRATE * LOOP_SEKUNDEN;
