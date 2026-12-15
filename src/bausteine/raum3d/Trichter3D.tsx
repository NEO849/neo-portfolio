// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: Trichter3D — der 3D-Prüf-Trichter für "So wird gefunden"
// Canvas-Hülle um TrichterSzene: transparenter WebGL-Layer, Bloom lässt
// die aktive Stufe und die Befund-Partikel glühen, eine Kamerafahrt folgt
// der aktiven Stufe. Gleiche Fehler-Grenze wie Pruefstand3D → bei WebGL-
// Problemen fällt alles auf `fallback` (die bestehende 2D-Liste) zurück.
// Lazy geladen in PipelineView → three.js bleibt im bestehenden 3D-Chunk.
// ═══════════════════════════════════════════════════════════════════

import { Component, Suspense, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import TrichterSzene from "./TrichterSzene";

interface Props {
  aktiv: number;
  breiten: readonly number[];
  bewegt: boolean;
  klassen?: string;
  fallback?: ReactNode;
}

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

export default function Trichter3D({ aktiv, breiten, bewegt, klassen = "", fallback = null }: Props) {
  return (
    <WebGLGrenze fallback={fallback}>
      <div className={klassen}>
        <Canvas
          dpr={[1, 1.75]}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }}
          camera={{ position: [0, 0.4, 10.4], fov: 42 }}
          frameloop="always"
          style={{ background: "transparent" }}
        >
          <fog attach="fog" args={["#0d0c0b", 11, 26]} />
          <Suspense fallback={null}>
            <TrichterSzene aktiv={aktiv} breiten={breiten} bewegt={bewegt} />
          </Suspense>
          <EffectComposer enableNormalPass={false}>
            <Bloom luminanceThreshold={0.55} luminanceSmoothing={0.3} intensity={1.05} radius={0.72} mipmapBlur />
          </EffectComposer>
        </Canvas>
      </div>
    </WebGLGrenze>
  );
}
