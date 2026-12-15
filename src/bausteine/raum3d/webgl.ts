// ═══════════════════════════════════════════════════════════════════
// HILFE: WebGL-Fähigkeit erkennen (einmalig, cache-fest)
// Der 3D-Prüfstand wird NUR gerendert, wenn der Browser WebGL kann und
// der Nutzer Bewegung erlaubt. Sonst fällt der Hero sauber auf die
// bestehende 2D-Angriffsflächen-Karte zurück (kein leerer Rahmen).
// ═══════════════════════════════════════════════════════════════════

let gemerkt: boolean | null = null;

export function hatWebGL(): boolean {
  if (gemerkt !== null) return gemerkt;
  if (typeof document === "undefined") return false;
  try {
    const leinwand = document.createElement("canvas");
    const kontext =
      leinwand.getContext("webgl2") ||
      leinwand.getContext("webgl") ||
      leinwand.getContext("experimental-webgl");
    gemerkt = Boolean(kontext);
  } catch {
    gemerkt = false;
  }
  return gemerkt;
}
