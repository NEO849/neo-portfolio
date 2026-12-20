// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: HeimatSignatur — die Signatur-Animation des Welcome-Screens
// "Verteidigungsfeld": aus fließenden Datenpartikeln formt sich eine ruhig
// atmende Schutz-Kuppel aus Bernstein-Licht über einer minimalen Nürnberg-
// Silhouette (angedeutete Dächer + zwei Burg-Türme). Angreifer-Impulse
// laufen von außen ein, werden an der Feldhülle abgelenkt und lassen dort
// einen Bernstein-Glühpuls aufflammen. Subtiler Parallax auf Maus/Scroll,
// Bloom lässt nur die hellen Treffer und die Kuppel selbst glühen.
//
// SELBST-GEKAPSELT: die Seite ruft nur <HeimatSignatur klassen="absolute inset-0" />.
// Intern entscheidet die Komponente: three.js-Szene NUR bei WebGL + erlaubter
// Bewegung + ≥768px, sonst ein ruhiges, gestyltes SVG-Standbild (nie leerer
// Rahmen). WebGL-Fehler → interne Grenze → dasselbe Standbild. Schwerer
// three-Code eigener Default-Export → die Seite lädt ihn via React.lazy.
// ═══════════════════════════════════════════════════════════════════

import {
  Component, Suspense, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { hatWebGL } from "./webgl";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { useMedienAbfrage } from "../../bewegung/hooks/useMedienAbfrage";

interface Props {
  klassen?: string;
}

// Feld-Maße in Weltkoordinaten
const RADIUS = 6; // Kuppel-Radius
const KUPPEL_PUNKTE = 2200; // Partikel auf der Kuppelhülle (dichter = präsenter)
const IMPULS_ANZAHL = 28; // gleichzeitige Angreifer-Impulse
// Die Kuppel sitzt bewusst rechts der Mitte, damit die Botschaft links frei liegt.
const FELD_OFFSET_X = 2.8;
const FELD_OFFSET_Y = -2.6;

// Bernstein (#e0a65a) als normalisierte RGB-Komponenten für die Vertex-Farben
const AMBER_R = 0.878;
const AMBER_G = 0.651;
const AMBER_B = 0.353;

// ── WebGL-Fehler fangen → sauberes Standbild statt weißer Seite ──────
class WebGLGrenze extends Component<{ fallback: ReactNode; children: ReactNode }, { kaputt: boolean }> {
  state = { kaputt: false };
  static getDerivedStateFromError() {
    return { kaputt: true };
  }
  render() {
    if (this.state.kaputt) return <>{this.props.fallback}</>;
    return <>{this.props.children}</>;
  }
}

interface Impuls {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  abgelenkt: boolean;
}

// Eine Angreifer-Bahn neu würfeln: Start weit außen (eher oben/seitlich,
// nie von unten durch die Silhouette), Ziel nahe der Feldmitte.
function neuBahn(imp: Impuls): void {
  const phi = Math.random() * Math.PI * 2;
  const y = 0.05 + Math.random() * 0.85; // Höhen-Anteil 0.05..0.9
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  imp.pos.set(Math.cos(phi) * r, y, Math.sin(phi) * r).multiplyScalar(RADIUS * 2.05);
  imp.vel
    .set((Math.random() - 0.5) * 1.2, 0.3 + Math.random() * RADIUS * 0.5, (Math.random() - 0.5) * 1.2)
    .sub(imp.pos)
    .normalize()
    .multiplyScalar(4.5 + Math.random() * 3);
  imp.abgelenkt = false;
}

// Weiche, runde Punkt-Textur (radialer Verlauf) → Partikel glühen statt
// als harte Quadrate zu wirken. Einmal erzeugt, beim Unmount entsorgt.
function erzeugePunktTextur(): THREE.CanvasTexture {
  const groesse = 64;
  const leinwand = document.createElement("canvas");
  leinwand.width = groesse;
  leinwand.height = groesse;
  const ctx = leinwand.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(groesse / 2, groesse / 2, 0, groesse / 2, groesse / 2, groesse / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,236,205,0.8)");
    g.addColorStop(1, "rgba(255,236,205,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, groesse, groesse);
  }
  const textur = new THREE.CanvasTexture(leinwand);
  textur.needsUpdate = true;
  return textur;
}

// ── Die 3D-Szene (nur gemountet, wenn 3D freigeschaltet ist) ─────────
function VerteidigungsSzene() {
  const feldRef = useRef<THREE.Group>(null);
  const maus = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);

  // Alle THREE-Objekte EINMAL deterministisch aufbauen.
  const bau = useMemo(() => {
    const ga = Math.PI * (3 - Math.sqrt(5)); // goldener Winkel

    // Kuppel-Partikel auf oberer Halbkugel (Fibonacci-Verteilung)
    const positionen = new Float32Array(KUPPEL_PUNKTE * 3);
    const farben = new Float32Array(KUPPEL_PUNKTE * 3);
    const flash = new Float32Array(KUPPEL_PUNKTE);
    const richtungen: THREE.Vector3[] = [];
    for (let i = 0; i < KUPPEL_PUNKTE; i++) {
      const hoehe = i / (KUPPEL_PUNKTE - 1); // 0 Basis .. 1 Scheitel
      const ring = Math.sqrt(Math.max(0, 1 - hoehe * hoehe));
      const th = i * ga;
      const dir = new THREE.Vector3(Math.cos(th) * ring, hoehe, Math.sin(th) * ring);
      richtungen.push(dir);
      positionen[i * 3] = dir.x * RADIUS;
      positionen[i * 3 + 1] = dir.y * RADIUS;
      positionen[i * 3 + 2] = dir.z * RADIUS;
    }
    const kuppelGeo = new THREE.BufferGeometry();
    kuppelGeo.setAttribute("position", new THREE.BufferAttribute(positionen, 3));
    kuppelGeo.setAttribute("color", new THREE.BufferAttribute(farben, 3));

    // Struktur-Arcs (Längs-/Breitenbögen) → der "Schild" liest als Kuppel
    const arcPunkte: number[] = [];
    const LAENGEN = 8;
    const BREITEN = 3;
    for (let l = 0; l < LAENGEN; l++) {
      const a = (l / LAENGEN) * Math.PI * 2;
      for (let s = 0; s < 22; s++) {
        const y0 = s / 22;
        const y1 = (s + 1) / 22;
        const r0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
        const r1 = Math.sqrt(Math.max(0, 1 - y1 * y1));
        arcPunkte.push(Math.cos(a) * r0 * RADIUS, y0 * RADIUS, Math.sin(a) * r0 * RADIUS);
        arcPunkte.push(Math.cos(a) * r1 * RADIUS, y1 * RADIUS, Math.sin(a) * r1 * RADIUS);
      }
    }
    for (let b = 1; b <= BREITEN; b++) {
      const y = b / (BREITEN + 1);
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      for (let s = 0; s < 48; s++) {
        const a0 = (s / 48) * Math.PI * 2;
        const a1 = ((s + 1) / 48) * Math.PI * 2;
        arcPunkte.push(Math.cos(a0) * r * RADIUS, y * RADIUS, Math.sin(a0) * r * RADIUS);
        arcPunkte.push(Math.cos(a1) * r * RADIUS, y * RADIUS, Math.sin(a1) * r * RADIUS);
      }
    }
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute("position", new THREE.Float32BufferAttribute(arcPunkte, 3));

    // Silhouette: niedrige Horizontlinie mit Dächern + zwei Burg-Türme
    const silPunkte: number[] = [];
    const breite = 9;
    const schritt = 0.22;
    let vorX = -breite;
    const hoeheBei = (x: number): number => {
      let h = 0.22 + 0.1 * Math.sin(x * 1.7) + 0.07 * Math.sin(x * 3.3 + 1.1);
      h += 1.0 * Math.exp(-((x + 1.1) ** 2) / 0.1); // Turm links
      h += 1.25 * Math.exp(-((x - 1.1) ** 2) / 0.08); // Turm rechts (höher)
      return Math.max(0.12, h);
    };
    let vorY = hoeheBei(vorX);
    for (let x = -breite + schritt; x <= breite; x += schritt) {
      const y = hoeheBei(x);
      silPunkte.push(vorX, vorY, 0, x, y, 0);
      vorX = x;
      vorY = y;
    }
    const silGeo = new THREE.BufferGeometry();
    silGeo.setAttribute("position", new THREE.Float32BufferAttribute(silPunkte, 3));

    // Impuls-Partikel (Angreifer) — eigenes Punkt-System, heller
    const impulsPos = new Float32Array(IMPULS_ANZAHL * 3);
    const impulse: Impuls[] = [];
    for (let i = 0; i < IMPULS_ANZAHL; i++) {
      const imp: Impuls = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), abgelenkt: false };
      neuBahn(imp);
      // Startphase streuen, damit nicht alle gleichzeitig einschlagen
      imp.pos.addScaledVector(imp.vel, -Math.random() * 1.6);
      impulsPos[i * 3] = imp.pos.x;
      impulsPos[i * 3 + 1] = imp.pos.y;
      impulsPos[i * 3 + 2] = imp.pos.z;
      impulse.push(imp);
    }
    const impulsGeo = new THREE.BufferGeometry();
    impulsGeo.setAttribute("position", new THREE.BufferAttribute(impulsPos, 3));

    const textur = erzeugePunktTextur();

    return { kuppelGeo, farben, flash, richtungen, arcGeo, silGeo, impulsGeo, impulsPos, impulse, textur };
  }, []);

  // Beim Unmount alles entsorgen, was imperativ erzeugt wurde (kein Leak).
  useEffect(() => {
    const b = bau;
    return () => {
      b.kuppelGeo.dispose();
      b.arcGeo.dispose();
      b.silGeo.dispose();
      b.impulsGeo.dispose();
      b.textur.dispose();
    };
  }, [bau]);

  // Parallax-Quellen: Maus (normalisiert) + Scroll. Nur Werte merken,
  // gelesen im Frame-Loop (kein Re-Render pro Bewegung).
  useEffect(() => {
    const beiMaus = (e: PointerEvent) => {
      maus.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      maus.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const beiScroll = () => {
      scroll.current = window.scrollY;
    };
    window.addEventListener("pointermove", beiMaus, { passive: true });
    window.addEventListener("scroll", beiScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", beiMaus);
      window.removeEventListener("scroll", beiScroll);
    };
  }, []);

  const normale = useMemo(() => new THREE.Vector3(), []);

  // Glühpuls an der Trefferstelle: Kuppel-Partikel im Umkreis aufhellen.
  // Weiterer Radius (dp > 0.9) + höhere Kappe → der Einschlag flammt sichtbar auf.
  const trefferGluehen = (n: THREE.Vector3, staerke: number): void => {
    const { richtungen, flash } = bau;
    for (let j = 0; j < richtungen.length; j++) {
      const dp = richtungen[j].dot(n);
      if (dp > 0.9) flash[j] = Math.min(3.0, flash[j] + ((dp - 0.9) / 0.1) * staerke);
    }
  };

  useFrame((state, delta) => {
    const feld = feldRef.current;
    if (!feld) return;
    const t = state.clock.elapsedTime;
    const d = Math.min(delta, 0.05); // Tab-Rückkehr abfedern

    // Ruhiges Atmen + sanfter Parallax (Maus/Scroll + langsamer Eigen-Drift)
    const atem = 1 + Math.sin(t * 0.5) * 0.015;
    feld.scale.setScalar(atem);
    const zielY = maus.current.x * 0.14 + Math.sin(t * 0.08) * 0.05;
    const zielX = -maus.current.y * 0.05 + Math.min(0.12, scroll.current * 0.0002) + 0.02;
    feld.rotation.y += (zielY - feld.rotation.y) * 0.04;
    feld.rotation.x += (zielX - feld.rotation.x) * 0.04;

    // Impulse bewegen, am Feld ablenken, draußen neu würfeln
    const { impulse, impulsPos, impulsGeo } = bau;
    for (let i = 0; i < impulse.length; i++) {
      const imp = impulse[i];
      imp.pos.addScaledVector(imp.vel, d);
      const dist = imp.pos.length();
      if (!imp.abgelenkt && dist <= RADIUS) {
        normale.copy(imp.pos).normalize();
        imp.vel.reflect(normale).multiplyScalar(0.92);
        imp.abgelenkt = true;
        trefferGluehen(normale, 1.8);
      }
      if (dist > RADIUS * 2.4) neuBahn(imp);
      impulsPos[i * 3] = imp.pos.x;
      impulsPos[i * 3 + 1] = imp.pos.y;
      impulsPos[i * 3 + 2] = imp.pos.z;
    }
    impulsGeo.attributes.position.needsUpdate = true;

    // Kuppel-Farben: kräftige Grundglut (atmend) + abklingende Treffer-Glut.
    // Grundglut ~0.9 → die Kuppel leuchtet jetzt satt, nicht nur angedeutet.
    const { farben, flash, kuppelGeo } = bau;
    const grund = 0.9 + 0.1 * Math.sin(t * 0.5);
    for (let j = 0; j < flash.length; j++) {
      flash[j] = Math.max(0, flash[j] - d * 1.8);
      const helligkeit = grund + flash[j];
      farben[j * 3] = AMBER_R * helligkeit;
      farben[j * 3 + 1] = AMBER_G * helligkeit;
      farben[j * 3 + 2] = AMBER_B * helligkeit;
    }
    kuppelGeo.attributes.color.needsUpdate = true;
  });

  return (
    // Äußere Gruppe = feste Position (rechts der Mitte). Innere Gruppe atmet
    // und dreht sanft — so bleibt die Drehung auf die Kuppel zentriert.
    <group position={[FELD_OFFSET_X, FELD_OFFSET_Y, 0]}>
      <group ref={feldRef}>
        {/* Weicher Kern-/Zentralglow: die "satt glühende Kugel" hinter dem Schild.
            Zwei additive Sprites (breiter Halo + heller Kern) → Bloom greift hier
            am stärksten und gibt dem Hero sein präsentes Leucht-Zentrum. */}
        <sprite position={[0, RADIUS * 0.44, 0]} scale={[RADIUS * 3.1, RADIUS * 3.1, 1]}>
          <spriteMaterial
            map={bau.textur}
            color="#e0a65a"
            transparent
            opacity={0.42}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite position={[0, RADIUS * 0.44, 0]} scale={[RADIUS * 1.35, RADIUS * 1.35, 1]}>
          <spriteMaterial
            map={bau.textur}
            color="#f3e2c8"
            transparent
            opacity={0.6}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Struktur-Bögen der Kuppel — der "Schild" liest jetzt klar als Kuppel */}
        <lineSegments geometry={bau.arcGeo}>
          <lineBasicMaterial color="#c98b3c" transparent opacity={0.32} toneMapped={false} />
        </lineSegments>

        {/* Silhouette (Dächer + Burg-Andeutung) als Horizontlinie */}
        <lineSegments geometry={bau.silGeo}>
          <lineBasicMaterial color="#e0a65a" transparent opacity={0.65} toneMapped={false} />
        </lineSegments>

        {/* Schutz-Kuppel aus glühenden Datenpartikeln */}
        <points geometry={bau.kuppelGeo}>
          <pointsMaterial
            size={0.13}
            map={bau.textur}
            vertexColors
            transparent
            opacity={1}
            sizeAttenuation
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Angreifer-Impulse — hell, glühend */}
        <points geometry={bau.impulsGeo}>
          <pointsMaterial
            color="#f3e2c8"
            size={0.22}
            map={bau.textur}
            transparent
            opacity={1}
            sizeAttenuation
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </group>
  );
}

// ── Ruhiges Standbild: Fallback für mobil / kein WebGL / reduzierte Bewegung ──
function StatischesFeld({ klassen, bewegt }: { klassen: string; bewegt: boolean }) {
  const cx = 400;
  const cy = 330;
  const r = 250;
  // Punkte entlang des oberen Kuppelbogens
  const punkte: { x: number; y: number }[] = [];
  for (let i = 0; i <= 30; i++) {
    const a = Math.PI + (i / 30) * Math.PI; // oberer Halbkreis
    punkte.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  // Silhouette als Polyline
  const sil: string[] = [];
  const hoeheBei = (x: number): number => {
    const u = (x - 400) / 60;
    let h = 14 + 8 * Math.sin(u * 1.7) + 6 * Math.sin(u * 3.3 + 1.1);
    h += 64 * Math.exp(-((u + 1.1) ** 2) / 0.1);
    h += 80 * Math.exp(-((u - 1.1) ** 2) / 0.08);
    return cy - Math.max(8, h);
  };
  for (let x = 40; x <= 760; x += 14) sil.push(`${x},${hoeheBei(x).toFixed(1)}`);

  return (
    <div className={`${klassen} overflow-hidden bg-grund-950`} aria-hidden>
      {/* Weicher Kern-/Zentralglow in mehreren Lagen = die "glühende Kugel".
          Pulsiert sanft (nur bei erlaubter Bewegung), sonst ruhiges Standbild. */}
      <div
        className={`absolute left-1/2 bottom-[16%] -translate-x-1/2 w-[80%] aspect-square rounded-full blur-[90px] bg-akzent-500/25 ${
          bewegt ? "animate-puls-langsam" : ""
        }`}
      />
      <div
        className={`absolute left-1/2 bottom-[22%] -translate-x-1/2 w-[46%] aspect-square rounded-full blur-[60px] bg-akzent-300/30 ${
          bewegt ? "animate-puls-langsam" : ""
        }`}
        style={{ animationDelay: "1.3s" }}
      />
      <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="hs-kuppel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3e2c8" stopOpacity="1" />
            <stop offset="100%" stopColor="#c98b3c" stopOpacity="0.25" />
          </linearGradient>
          <radialGradient id="hs-kern" cx="50%" cy="100%" r="75%">
            <stop offset="0%" stopColor="#f3e2c8" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#e0a65a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e0a65a" stopOpacity="0" />
          </radialGradient>
          <filter id="hs-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        {/* Kern-Glühfläche direkt in der Kuppelmitte */}
        <circle cx={cx} cy={cy} r={r * 0.9} fill="url(#hs-kern)" />
        {/* Kuppelbogen doppelt: weicher Glührand + scharfe Linie */}
        <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`} fill="none" stroke="url(#hs-kuppel)" strokeWidth="5" opacity="0.5" filter="url(#hs-glow)" />
        <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`} fill="none" stroke="url(#hs-kuppel)" strokeWidth="2" />
        {/* Kuppel-Partikel mit weichem Schein darunter */}
        <g fill="#f3e2c8" filter="url(#hs-glow)" opacity="0.8">
          {punkte.map((p, i) => (
            <circle key={`g${i}`} cx={p.x} cy={p.y} r={i % 3 === 0 ? 3.4 : 2.2} />
          ))}
        </g>
        <g fill="#f3e2c8">
          {punkte.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={i % 3 === 0 ? 2.4 : 1.5} opacity={0.95} />
          ))}
        </g>
        <polyline points={sil.join(" ")} fill="none" stroke="#e0a65a" strokeWidth="2" opacity="0.75" />
      </svg>
    </div>
  );
}

export default function HeimatSignatur({ klassen = "" }: Props) {
  const bewegungErlaubt = useBewegungErlaubt();
  const istBreit = useMedienAbfrage("(min-width: 768px)");
  const [montiert, setMontiert] = useState(false);
  useEffect(() => setMontiert(true), []);
  const webgl = useMemo(() => hatWebGL(), []);

  const zeige3d = montiert && webgl && bewegungErlaubt && istBreit;

  if (!zeige3d) return <StatischesFeld klassen={klassen} bewegt={montiert && bewegungErlaubt} />;

  return (
    <WebGLGrenze fallback={<StatischesFeld klassen={klassen} bewegt={bewegungErlaubt} />}>
      <div className={klassen}>
        <Canvas
          dpr={[1, 1.75]}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }}
          camera={{ position: [0, 0.8, 14.5], fov: 46 }}
          frameloop="always"
          style={{ background: "transparent" }}
        >
          <fog attach="fog" args={["#0d0c0b", 18, 40]} />
          <Suspense fallback={null}>
            <VerteidigungsSzene />
          </Suspense>
          {/* Bloom: niedrigere Schwelle + höhere Intensität → die ganze Kuppel
              glüht satt, Treffer flammen hell auf (geschmackvoll, kein Neon). */}
          <EffectComposer enableNormalPass={false}>
            <Bloom luminanceThreshold={0.38} luminanceSmoothing={0.2} intensity={1.25} radius={0.85} mipmapBlur />
          </EffectComposer>
        </Canvas>
      </div>
    </WebGLGrenze>
  );
}
