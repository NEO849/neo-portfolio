// ═══════════════════════════════════════════════════════════════════
// KOMPOSITION: MarkenIntro — animiertes Logo-Reveal über der Angriffsfläche
// Dramaturgie (150 Bilder @30fps ≈ 5 s):
//   0–24   Netz blendet aus Schwarz auf, leichter Push-in (Tiefe)
//   12+    Bernstein-Marke (Quadrat) setzt sich mit Feder
//   30/44  Wortmarke steigt wortweise aus der Grundlinie (Clip-Maske)
//   54–80  Leistungszeile blendet ein
//   72–96  Fußzeile (Domain) blendet ein, danach ruhiger Halt
// Eine Bildquelle (Systemfilm) → Film und Standbild sprechen dieselbe Sprache.
// ═══════════════════════════════════════════════════════════════════

import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AKZENT_RGB, FARBEN, SCHRIFTEN } from "./marke";
import { Systemfilm } from "./Systemfilm";
import { useSchriftenGeladen } from "./Markenbild";

export type MarkenIntroEigenschaften = {
  zeileOben: string;
  wortA: string;      // kräftig gesetzte Wortmarke, z. B. "FREE DATA"
  wortB: string;      // ruhiger Zusatz, z. B. "Solutions"
  unterzeile: string;
  fusszeile: string;
};

/** Ein Wort, das aus seiner Grundlinie nach oben in den Blick steigt (Clip-Maske). */
function AufsteigendesWort({
  text, auf, groesse, gewicht, farbe,
}: { text: string; auf: number; groesse: number; gewicht: number; farbe: string }) {
  const y = (1 - auf) * groesse * 0.9;
  return (
    <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.12em", verticalAlign: "bottom" }}>
      <span
        style={{
          display: "inline-block",
          transform: `translateY(${y}px)`,
          opacity: auf,
          fontFamily: SCHRIFTEN.anzeige,
          fontWeight: gewicht,
          fontSize: groesse,
          lineHeight: 1,
          letterSpacing: "-0.03em",
          color: farbe,
        }}
      >
        {text}
      </span>
    </span>
  );
}

export function MarkenIntro({ zeileOben, wortA, wortB, unterzeile, fusszeile }: MarkenIntroEigenschaften) {
  const bereit = useSchriftenGeladen();
  const bild = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Netz aus Schwarz + sehr leichter Push-in für Tiefe.
  const netzAuf = interpolate(bild, [0, 24], [0, 1], { extrapolateRight: "clamp" });
  const pushIn = interpolate(bild, [0, 150], [1.05, 1.0], { extrapolateRight: "clamp" });

  // Marke (Quadrat) setzt sich mit Feder.
  const markFeder = spring({ frame: bild - 12, fps, config: { damping: 15, mass: 0.7 } });

  // Wortmarke wortweise.
  const wortAAuf = spring({ frame: bild - 30, fps, config: { damping: 18, mass: 0.8 } });
  const wortBAuf = spring({ frame: bild - 44, fps, config: { damping: 18, mass: 0.8 } });

  const zeileObenAuf = interpolate(bild, [16, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const unterAuf = interpolate(bild, [54, 80], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fussAuf = interpolate(bild, [72, 96], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: FARBEN.grund }}>
      {/* Hintergrund: die Angriffsfläche, mit Push-in und Auf-Blende */}
      <AbsoluteFill style={{ opacity: netzAuf, transform: `scale(${pushIn})`, transformOrigin: "60% 50%" }}>
        <Systemfilm startwert={849} rasterStaerke={1} />
      </AbsoluteFill>

      {/* Links abdunkeln, damit die Wortmarke ruhig steht */}
      <AbsoluteFill
        style={{ background: `linear-gradient(90deg, ${FARBEN.grund} 0%, rgba(13,12,11,0.9) 40%, rgba(13,12,11,0.15) 74%, rgba(13,12,11,0) 100%)` }}
      />

      {bereit && (
        <AbsoluteFill style={{ padding: "0 96px", justifyContent: "center" }}>
          {/* Zeile oben */}
          <div
            style={{
              fontFamily: SCHRIFTEN.mono, fontSize: 19, letterSpacing: "0.22em",
              color: FARBEN.akzent, textTransform: "uppercase",
              opacity: zeileObenAuf, transform: `translateY(${(1 - zeileObenAuf) * 10}px)`,
              marginBottom: 28,
            }}
          >
            {zeileOben}
          </div>

          {/* Marke + Wortmarke */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26 }}>
            <div
              style={{
                width: 54, height: 54, flexShrink: 0, marginBottom: 10,
                background: FARBEN.akzent,
                opacity: markFeder,
                transform: `scale(${0.5 + markFeder * 0.5}) rotate(${(1 - markFeder) * -18}deg)`,
                boxShadow: `0 0 40px rgba(${AKZENT_RGB},${markFeder * 0.5})`,
              }}
            />
            <div style={{ display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: "0 22px" }}>
              <AufsteigendesWort text={wortA} auf={wortAAuf} groesse={94} gewicht={800} farbe={FARBEN.text} />
              <AufsteigendesWort text={wortB} auf={wortBAuf} groesse={94} gewicht={400} farbe={FARBEN.textGedimmt} />
            </div>
          </div>

          {/* Leistungszeile */}
          <div
            style={{
              fontFamily: SCHRIFTEN.anzeige, fontWeight: 600, fontSize: 30, lineHeight: 1.34,
              color: FARBEN.textGedimmt, maxWidth: 760, marginTop: 30,
              opacity: unterAuf, transform: `translateY(${(1 - unterAuf) * 14}px)`,
            }}
          >
            {unterzeile}
          </div>

          {/* Fußzeile */}
          <div
            style={{
              fontFamily: SCHRIFTEN.mono, fontSize: 18, color: FARBEN.textGedimmt,
              marginTop: 46, display: "flex", alignItems: "center", gap: 14,
              opacity: fussAuf,
            }}
          >
            <span style={{ width: 10, height: 10, background: FARBEN.akzent, display: "inline-block" }} />
            {fusszeile}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
