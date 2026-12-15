// ═══════════════════════════════════════════════════════════════════
// HOOK: useMedienAbfrage — reagiert auf eine CSS-Media-Query
// Damit teure Komponenten (Canvas-Animation) nur EINMAL gerendert werden,
// statt doppelt mit CSS ausgeblendet. Startwert synchron aus matchMedia,
// danach live bei Änderung (Drehen, Fenstergröße).
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useState } from "react";

export function useMedienAbfrage(abfrage: string): boolean {
  const [trifftZu, setTrifftZu] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(abfrage).matches : true,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const liste = window.matchMedia(abfrage);
    const beiAenderung = () => setTrifftZu(liste.matches);
    beiAenderung();
    liste.addEventListener("change", beiAenderung);
    return () => liste.removeEventListener("change", beiAenderung);
  }, [abfrage]);
  return trifftZu;
}
