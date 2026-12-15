// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: Pruefstand3D — der interaktive 3D-Hero ("Live-Prüfstand")
// Rendert das Angriffsflächen-Netz als begehbares 3D-Observatorium plus
// ein schwebendes Prüf-Terminal (DOM-Overlay mit Perspektive — gestochen
// scharf und immer sichtbar, statt mit dem WebGL-Layer zu kämpfen).
// Knoten reagieren auf Hover (Tooltip), ein Scan läuft on-demand, und ein
// Bloom-Pass lässt nur die hellen Bernstein-/Befund-Knoten glühen.
// Gleiche Schnittstelle wie die 2D-AngriffsflaechenKarte (beiZaehler),
// damit er ein Drop-in ist. Fehler → interne Grenze → `fallback` (2D).
// Lazy geladen in FirmaHeroView → three.js bleibt ein eigener Chunk.
// ═══════════════════════════════════════════════════════════════════

import {
  Component, Suspense, forwardRef, useCallback, useImperativeHandle, useRef, useState,
  type ReactNode,
} from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { NetzSzene, type HoverInfo, type SzeneZaehler } from "./NetzSzene";

interface Props {
  beiZaehler: (z: SzeneZaehler) => void;
  bewegt: boolean;
  klassen?: string;
  fallback?: ReactNode;
  scanToken: number;
  beiScanFertig: () => void;
}

const START_LOG = ["› prüfstand bereit", "› netz geladen — 0 Befunde"];

class WebGLGrenze extends Component<{ fallback?: ReactNode; children: ReactNode }, { kaputt: boolean }> {
  state = { kaputt: false };
  static getDerivedStateFromError() {
    return { kaputt: true };
  }
  render() {
    if (this.state.kaputt) return <>{this.props.fallback ?? null}</>;
    return <>{this.props.children}</>;
  }
}

// Schwebendes Prüf-Terminal: DOM-Overlay mit leichter 3D-Neigung (Perspektive),
// liegt über dem WebGL-Feld. Dekorativ, kein Pointer-Fang.
function PruefTerminal({ zeilen }: { zeilen: string[] }) {
  return (
    <div
      aria-hidden
      className="absolute right-[3%] top-[26%] z-10 hidden lg:block pointer-events-none"
      style={{ perspective: "1000px" }}
    >
      <div
        className="w-[300px] border border-akzent-400/25 bg-grund-950/80 backdrop-blur-md shadow-tief-4 rounded-md px-3.5 py-3 font-mono text-[11px] leading-[1.55]"
        style={{ transform: "rotateY(-17deg) rotateX(4deg)", transformStyle: "preserve-3d" }}
      >
        <div className="flex items-center gap-2 mb-2 text-akzent-400 uppercase tracking-[0.18em] text-[9px]">
          <span className="w-1.5 h-1.5 bg-akzent-400 inline-block glow-atmen" />
          prüf-protokoll
          <span className="ml-auto flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
            <span className="w-1.5 h-1.5 rounded-full bg-akzent-400/60" />
          </span>
        </div>
        <div className="space-y-0.5">
          {zeilen.map((z, i) => (
            <div
              key={i}
              className={`whitespace-nowrap overflow-hidden text-ellipsis ${z.startsWith("‼") ? "text-signal-rot" : "text-white/70"}`}
            >
              {z}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Hover-Tooltip am Cursor: imperativ gesteuert (zeige), damit Pointer-Bewegung
// NICHT den Canvas neu rendert — nur dieser kleine Overlay-Knoten aktualisiert.
export interface TooltipGriff {
  zeige: (info: HoverInfo | null) => void;
}
const HoverTooltip = forwardRef<TooltipGriff>(function HoverTooltip(_props, ref) {
  const [info, setInfo] = useState<HoverInfo | null>(null);
  useImperativeHandle(ref, () => ({ zeige: setInfo }), []);
  if (!info) return null;
  return (
    <div
      aria-hidden
      className="fixed z-20 hidden lg:block pointer-events-none"
      style={{ left: info.x + 16, top: info.y + 16 }}
    >
      <div
        className={`border bg-grund-950/90 backdrop-blur-md rounded-md px-3 py-2 font-mono text-[11px] shadow-tief-4 ${
          info.befund ? "border-signal-rot/50" : "border-akzent-400/30"
        }`}
      >
        <div className={`flex items-center gap-2 ${info.befund ? "text-signal-rot" : "text-akzent-300"}`}>
          <span className={`w-1.5 h-1.5 inline-block ${info.befund ? "bg-signal-rot" : "bg-akzent-400"}`} />
          {info.befund ? "Befund" : "System geprüft"}
        </div>
        <div className="mt-1 text-white/75 whitespace-nowrap">{info.etikett}</div>
      </div>
    </div>
  );
});

export default function Pruefstand3D({ beiZaehler, bewegt, klassen = "", fallback = null, scanToken, beiScanFertig }: Props) {
  const [log, setLog] = useState<string[]>(START_LOG);
  const tooltipRef = useRef<TooltipGriff>(null);
  // Stabil (leere Deps) → Hover löst keinen Re-Render von NetzSzene/Canvas aus.
  const beiHover = useCallback((info: HoverInfo | null) => tooltipRef.current?.zeige(info), []);

  return (
    <WebGLGrenze fallback={fallback}>
      <div className={klassen}>
        <Canvas
          dpr={[1, 1.75]}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }}
          camera={{ position: [0, 1.6, 15.5], fov: 42 }}
          frameloop="always"
          style={{ background: "transparent" }}
        >
          <fog attach="fog" args={["#0d0c0b", 13, 32]} />
          <Suspense fallback={null}>
            <NetzSzene
              beiZaehler={beiZaehler}
              beiLog={setLog}
              beiHover={beiHover}
              bewegt={bewegt}
              scanToken={scanToken}
              beiScanFertig={beiScanFertig}
            />
          </Suspense>
          {/* Bloom: Schwelle so hoch, dass nur helle Bernstein-/Befund-Knoten
              und der Scan-Strahl glühen — die Ruhe-Knoten bleiben matt. */}
          <EffectComposer enableNormalPass={false}>
            <Bloom luminanceThreshold={0.62} luminanceSmoothing={0.25} intensity={0.9} radius={0.7} mipmapBlur />
          </EffectComposer>
        </Canvas>
        <PruefTerminal zeilen={log} />
        <HoverTooltip ref={tooltipRef} />
      </div>
    </WebGLGrenze>
  );
}
