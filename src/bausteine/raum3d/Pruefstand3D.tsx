// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: Pruefstand3D — der interaktive 3D-Hero ("Live-Prüfstand")
// Rendert das Angriffsflächen-Netz als begehbares 3D-Observatorium plus
// ein schwebendes Prüf-Terminal (DOM-Overlay mit Perspektive — gestochen
// scharf und immer sichtbar, statt mit dem WebGL-Layer zu kämpfen).
// Gleiche Schnittstelle wie die 2D-AngriffsflaechenKarte (beiZaehler),
// damit er ein Drop-in ist. Fehler → interne Grenze → `fallback` (2D).
// Lazy geladen in FirmaHeroView → three.js bleibt ein eigener Chunk.
// ═══════════════════════════════════════════════════════════════════

import { Component, Suspense, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { NetzSzene, type SzeneZaehler } from "./NetzSzene";

interface Props {
  beiZaehler: (z: SzeneZaehler) => void;
  bewegt: boolean;
  klassen?: string;
  fallback?: ReactNode;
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

export default function Pruefstand3D({ beiZaehler, bewegt, klassen = "", fallback = null }: Props) {
  const [log, setLog] = useState<string[]>(START_LOG);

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
            <NetzSzene beiZaehler={beiZaehler} beiLog={setLog} bewegt={bewegt} />
          </Suspense>
        </Canvas>
        <PruefTerminal zeilen={log} />
      </div>
    </WebGLGrenze>
  );
}
