// ═══════════════════════════════════════════════════════════════════
// KOMPOSITION: Systemfilm (Hero-Loop der Webseite)
// Bildidee: Eine Infrastruktur als ruhiges Netz. Eine Prüf-Linie fährt
// darüber, jeder überstrichene Knoten leuchtet kurz auf, einzelne Knoten
// bleiben als "Befund" markiert. Genau das, was die Firma tut: Angriffs-
// fläche sichtbar machen, Schwachstellen finden, bevor es andere tun.
//
// Alles ist periodisch über LOOP_BILDER gerechnet → Bild 0 == letztes Bild,
// der Film läuft im Browser als nahtlose Schleife ohne sichtbaren Sprung.
// Kein Text im Film: die Botschaft steht im HTML (lesbar, übersetzbar, SEO).
// ═══════════════════════════════════════════════════════════════════

import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useMemo } from "react";
import { AKZENT_RGB, FARBEN, LOOP_BILDER } from "./marke";
import { erzeugeNetz, nachleuchten, phaseNachScan } from "../../../src/hilfsmittel/angriffsflaeche";

export type SystemfilmEigenschaften = {
  /** Seed des Netzes. Anderer Wert = anderes, aber wieder deterministisches Netz. */
  startwert: number;
  /** Deckkraft des Rasters (0..1). Für Standbilder etwas kräftiger. */
  rasterStaerke: number;
};

const TAU = Math.PI * 2;

export function Systemfilm({ startwert, rasterStaerke }: SystemfilmEigenschaften) {
  const bild = useCurrentFrame();
  const { width: breite, height: hoehe } = useVideoConfig();
  const fortschritt = (bild % LOOP_BILDER) / LOOP_BILDER;

  const { knotenListe, kantenListe } = useMemo(() => erzeugeNetz(16, 9, startwert), [startwert]);

  // Sehr langsame Kamera-Drift (eine volle Periode pro Loop → nahtlos).
  const driftX = Math.sin(fortschritt * TAU) * 14;
  const driftY = Math.cos(fortschritt * TAU) * 8;

  // Scan-Linie: läuft mit 6 % Überstand links/rechts, damit sie sauber
  // außerhalb des Bildes "springt" und der Sprung unsichtbar bleibt.
  const scanX = (-0.06 + fortschritt * 1.12) * breite;
  const scanAnteil = scanX / breite;

  const punkt = (xPos: number, yPos: number) => ({ x: xPos * breite, y: yPos * hoehe });

  return (
    <AbsoluteFill style={{ backgroundColor: FARBEN.grund }}>
      <svg width={breite} height={hoehe} viewBox={`0 0 ${breite} ${hoehe}`}>
        <defs>
          <pattern id="raster-fein" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={FARBEN.linie} strokeWidth="1" />
          </pattern>
          <pattern id="raster-grob" width="200" height="200" patternUnits="userSpaceOnUse">
            <path d="M 200 0 L 0 0 0 200" fill="none" stroke={FARBEN.linieStark} strokeWidth="1" />
          </pattern>
          <linearGradient id="scan-schweif" x1="1" x2="0" y1="0" y2="0">
            <stop offset="0%" stopColor={`rgba(${AKZENT_RGB},0.16)`} />
            <stop offset="100%" stopColor={`rgba(${AKZENT_RGB},0)`} />
          </linearGradient>
          <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.6)" />
          </radialGradient>
        </defs>

        <g transform={`translate(${driftX} ${driftY})`}>
          <rect x={-40} y={-40} width={breite + 80} height={hoehe + 80} fill="url(#raster-fein)" opacity={rasterStaerke} />
          <rect x={-40} y={-40} width={breite + 80} height={hoehe + 80} fill="url(#raster-grob)" opacity={rasterStaerke} />

          {/* Kanten: dünne Verbindungen + wandernde Datenpakete */}
          {kantenListe.map((kante, index) => {
            const start = punkt(knotenListe[kante.von].xPos, knotenListe[kante.von].yPos);
            const ende = punkt(knotenListe[kante.nach].xPos, knotenListe[kante.nach].yPos);
            const paketAnteil = (fortschritt * 2 + kante.versatz) % 1;
            const paketX = start.x + (ende.x - start.x) * paketAnteil;
            const paketY = start.y + (ende.y - start.y) * paketAnteil;
            const mitteX = (start.x + ende.x) / 2 / breite;
            const kantenGlut = nachleuchten(phaseNachScan(scanAnteil, mitteX), 0.18);
            return (
              <g key={`kante-${index}`}>
                <line
                  x1={start.x} y1={start.y} x2={ende.x} y2={ende.y}
                  stroke={kantenGlut > 0.02 ? `rgba(${AKZENT_RGB},${0.12 + kantenGlut * 0.4})` : FARBEN.linieStark}
                  strokeWidth={1}
                />
                <rect
                  x={paketX - 1.5} y={paketY - 1.5} width={3} height={3}
                  fill={`rgba(239,233,223,${0.18 + kantenGlut * 0.6})`}
                />
              </g>
            );
          })}

          {/* Knoten: Quadrate (kantig, kein Kreis-Klischee) */}
          {knotenListe.map((knoten) => {
            const { x, y } = punkt(knoten.xPos, knoten.yPos);
            const phase = phaseNachScan(scanAnteil, knoten.xPos);
            const glut = nachleuchten(phase, knoten.befund ? 0.62 : 0.2);
            const halb = knoten.groesse / 2;
            const klammer = halb + 6 + (1 - glut) * 10;
            return (
              <g key={`knoten-${knoten.id}`}>
                <rect
                  x={x - halb} y={y - halb} width={knoten.groesse} height={knoten.groesse}
                  fill={glut > 0.02 ? `rgba(${AKZENT_RGB},${glut * (knoten.befund ? 0.9 : 0.55)})` : FARBEN.erhaben}
                  stroke={glut > 0.02 ? `rgba(${AKZENT_RGB},${0.35 + glut * 0.65})` : FARBEN.linieStark}
                  strokeWidth={1}
                />
                {/* Fadenkreuz-Klammern: nur bei Befund-Knoten, ziehen sich beim Treffer zusammen */}
                {knoten.befund && glut > 0.02 && (
                  <g stroke={`rgba(${AKZENT_RGB},${glut})`} strokeWidth={1.2} fill="none">
                    <path d={`M ${x - klammer} ${y - klammer + 6} V ${y - klammer} H ${x - klammer + 6}`} />
                    <path d={`M ${x + klammer - 6} ${y - klammer} H ${x + klammer} V ${y - klammer + 6}`} />
                    <path d={`M ${x - klammer} ${y + klammer - 6} V ${y + klammer} H ${x - klammer + 6}`} />
                    <path d={`M ${x + klammer - 6} ${y + klammer} H ${x + klammer} V ${y + klammer - 6}`} />
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Prüf-Linie mit Schweif (läuft über dem Netz, ohne Drift: wirkt wie ein Instrument) */}
        <rect x={scanX - 220} y={0} width={220} height={hoehe} fill="url(#scan-schweif)" />
        <rect x={scanX} y={0} width={1.5} height={hoehe} fill={`rgba(${AKZENT_RGB},0.85)`} />

        {/* Messinstrument-Ecken: statisch, geben dem Bild einen Rahmen */}
        <g stroke={FARBEN.linieStark} strokeWidth={1} fill="none">
          <path d={`M 28 52 V 28 H 52`} />
          <path d={`M ${breite - 52} 28 H ${breite - 28} V 52`} />
          <path d={`M 28 ${hoehe - 52} V ${hoehe - 28} H 52`} />
          <path d={`M ${breite - 52} ${hoehe - 28} H ${breite - 28} V ${hoehe - 52}`} />
        </g>

        <rect x={0} y={0} width={breite} height={hoehe} fill="url(#vignette)" />
      </svg>
    </AbsoluteFill>
  );
}
