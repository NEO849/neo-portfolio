// ═══════════════════════════════════════════════════════════════════
// KOMPOSITION: Markenbild (Standbild für README-Hero und Social-Vorschau)
// Gleiche Bildwelt wie der Systemfilm (eine Quelle), plus Wortmarke und
// eine klare Leistungs-Zeile. Wird per `remotion still` gerendert.
// ═══════════════════════════════════════════════════════════════════

import { AbsoluteFill, continueRender, delayRender, staticFile } from "remotion";
import { useEffect, useState } from "react";
import { FARBEN, SCHRIFTEN } from "./marke";
import { Systemfilm } from "./Systemfilm";

export type MarkenbildEigenschaften = {
  zeileOben: string;
  titel: string;
  unterzeile: string;
  fusszeile: string;
};

const SCHRIFT_DATEIEN = [
  { familie: "Manrope", gewicht: "700", datei: "schriften/manrope-latin-700-normal.woff2" },
  { familie: "Manrope", gewicht: "800", datei: "schriften/manrope-latin-800-normal.woff2" },
  { familie: "JetBrains Mono", gewicht: "500", datei: "schriften/jetbrains-mono-latin-500-normal.woff2" },
];

/** Lädt die lokalen Schriften und hält das Rendern an, bis sie bereit sind. */
export function useSchriftenGeladen(): boolean {
  const [griff] = useState(() => delayRender("Schriften laden"));
  const [bereit, setBereit] = useState(false);
  useEffect(() => {
    const ladeVorgaenge = SCHRIFT_DATEIEN.map(async (eintrag) => {
      const schrift = new FontFace(eintrag.familie, `url(${staticFile(eintrag.datei)})`, { weight: eintrag.gewicht });
      await schrift.load();
      document.fonts.add(schrift);
    });
    Promise.all(ladeVorgaenge)
      .then(() => setBereit(true))
      .catch((fehler: unknown) => {
        // Kein stilles Scheitern: im Render-Log sichtbar, Rendern läuft mit Ersatzschrift weiter.
        console.error("[Markenbild] Schrift konnte nicht geladen werden:", fehler);
        setBereit(true);
      })
      .finally(() => continueRender(griff));
  }, [griff]);
  return bereit;
}

export function Markenbild({ zeileOben, titel, unterzeile, fusszeile }: MarkenbildEigenschaften) {
  const bereit = useSchriftenGeladen();
  return (
    <AbsoluteFill style={{ backgroundColor: FARBEN.grund }}>
      <Systemfilm startwert={849} rasterStaerke={1} />
      {/* Links abdunkeln, damit der Text ruhig steht */}
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${FARBEN.grund} 0%, rgba(13,12,11,0.92) 42%, rgba(13,12,11,0.2) 75%, rgba(13,12,11,0) 100%)` }} />
      {bereit && (
        <AbsoluteFill style={{ padding: "0 84px", justifyContent: "center" }}>
          <div style={{ fontFamily: SCHRIFTEN.mono, fontSize: 18, letterSpacing: "0.22em", color: FARBEN.akzent, textTransform: "uppercase", marginBottom: 26 }}>
            {zeileOben}
          </div>
          <div style={{ fontFamily: SCHRIFTEN.anzeige, fontWeight: 800, fontSize: 62, lineHeight: 1.06, letterSpacing: "-0.03em", color: FARBEN.text, whiteSpace: "pre-line" }}>
            {titel}
          </div>
          <div style={{ fontFamily: SCHRIFTEN.anzeige, fontWeight: 700, fontSize: 28, lineHeight: 1.35, color: FARBEN.textGedimmt, maxWidth: 680, marginTop: 26 }}>
            {unterzeile}
          </div>
          <div style={{ fontFamily: SCHRIFTEN.mono, fontSize: 17, color: FARBEN.textGedimmt, marginTop: 44, display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ width: 10, height: 10, background: FARBEN.akzent, display: "inline-block" }} />
            {fusszeile}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
