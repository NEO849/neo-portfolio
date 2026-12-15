// ═══════════════════════════════════════════════════════════════════
// 3D-SZENE: Der Prüf-Trichter ("So wird gefunden")
// Fünf Ringe verengen sich von der gesamten Angriffsfläche (viele, weit)
// bis zum bewiesenen Befund (wenige, eng). Datenpartikel fallen von oben
// durch den Trichter; ihre Dichte nimmt nach unten ab (die meisten werden
// ausgefiltert), unten glühen die wenigen echten Befunde. Die aktive Stufe
// leuchtet bernstein, die Kamera fährt sanft auf ihre Höhe und zoomt leicht
// hinein. Reine Darstellung — die Stufen-Daten kommen von aussen.
// ═══════════════════════════════════════════════════════════════════

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// Hausfarben
const FARBE_RUHE = new THREE.Color("#6a6054");
const FARBE_AKZENT = new THREE.Color("#e0a65a");
const FARBE_PARTIKEL_OBEN = new THREE.Color("#5f5648");
const FARBE_PARTIKEL_BEFUND = new THREE.Color("#f0b878");

// Trichter-Geometrie in Weltkoordinaten
const Y_OBEN = 3.3;
const Y_UNTEN = -3.3;
const TOP_RADIUS = 3.25;
const PARTIKEL_ANZAHL = 900;

interface Props {
  /** Index der aktiven Stufe (0-basiert). */
  aktiv: number;
  /** Radien-Faktoren der Stufen (breite), oben → unten. */
  breiten: readonly number[];
  /** Läuft die Animation (sonst statisches Standbild). */
  bewegt: boolean;
}

export default function TrichterSzene({ aktiv, breiten, bewegt }: Props) {
  const anzahlStufen = breiten.length;

  // Stufen-Höhen und -Radien (einmal berechnet).
  const stufen = useMemo(() => {
    const spanne = Y_OBEN - Y_UNTEN;
    return breiten.map((b, i) => ({
      y: Y_OBEN - (spanne * i) / Math.max(1, anzahlStufen - 1),
      radius: TOP_RADIUS * b,
    }));
  }, [breiten, anzahlStufen]);

  // Trichter-Radius als stückweise-lineare Funktion der Höhe y.
  const radiusBeiY = useMemo(() => {
    return (y: number) => {
      if (y >= stufen[0].y) return stufen[0].radius;
      const letzte = stufen[stufen.length - 1];
      if (y <= letzte.y) return letzte.radius;
      for (let i = 0; i < stufen.length - 1; i++) {
        const a = stufen[i];
        const b = stufen[i + 1];
        if (y <= a.y && y >= b.y) {
          const t = (a.y - y) / (a.y - b.y);
          return a.radius + (b.radius - a.radius) * t;
        }
      }
      return letzte.radius;
    };
  }, [stufen]);

  // ── Partikel: jeder hat Winkel, Radius-Faktor, Fall-Fortschritt und eine
  //    maximale Tiefe. Die Tiefen-Verteilung ist stark zur Spitze verschoben
  //    (Math.random()² ) → die meisten Partikel "sterben" früh, nur wenige
  //    erreichen den Boden = die wenigen echten Befunde. ──
  const partikel = useMemo(() => {
    const winkel = new Float32Array(PARTIKEL_ANZAHL);
    const radiusFaktor = new Float32Array(PARTIKEL_ANZAHL);
    const fortschritt = new Float32Array(PARTIKEL_ANZAHL); // 0..maxTiefe
    const maxTiefe = new Float32Array(PARTIKEL_ANZAHL); // 0..1
    const tempo = new Float32Array(PARTIKEL_ANZAHL);
    const drall = new Float32Array(PARTIKEL_ANZAHL);
    for (let i = 0; i < PARTIKEL_ANZAHL; i++) {
      winkel[i] = Math.random() * Math.PI * 2;
      radiusFaktor[i] = 0.25 + Math.random() * 0.75;
      maxTiefe[i] = Math.max(0.08, Math.pow(Math.random(), 2));
      fortschritt[i] = Math.random() * maxTiefe[i];
      tempo[i] = 0.05 + Math.random() * 0.09;
      drall[i] = (Math.random() - 0.5) * 0.9;
    }
    return { winkel, radiusFaktor, fortschritt, maxTiefe, tempo, drall };
  }, []);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PARTIKEL_ANZAHL * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(PARTIKEL_ANZAHL * 3), 3));
    return g;
  }, []);

  const spanne = Y_OBEN - Y_UNTEN;
  const ringRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const gruppeRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const zielFarbe = new THREE.Color();

  useFrame((_, deltaRoh) => {
    const delta = Math.min(deltaRoh, 0.05);

    // ── Partikel aktualisieren ──
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    const posArr = pos.array as Float32Array;
    const colArr = col.array as Float32Array;
    for (let i = 0; i < PARTIKEL_ANZAHL; i++) {
      if (bewegt) {
        partikel.fortschritt[i] += partikel.tempo[i] * delta;
        partikel.winkel[i] += partikel.drall[i] * delta;
        if (partikel.fortschritt[i] >= partikel.maxTiefe[i]) {
          // Neu geboren oben
          partikel.fortschritt[i] = 0;
          partikel.winkel[i] = Math.random() * Math.PI * 2;
          partikel.radiusFaktor[i] = 0.25 + Math.random() * 0.75;
          partikel.maxTiefe[i] = Math.max(0.08, Math.pow(Math.random(), 2));
        }
      }
      const tiefe = partikel.fortschritt[i]; // 0..1
      const y = Y_OBEN - tiefe * spanne;
      const r = radiusBeiY(y) * partikel.radiusFaktor[i];
      const a = partikel.winkel[i];
      posArr[i * 3] = Math.cos(a) * r;
      posArr[i * 3 + 1] = y;
      posArr[i * 3 + 2] = Math.sin(a) * r;

      // Farbe: tief + nah an der eigenen Maximaltiefe = Befund (hell, glüht)
      const befundGrad = Math.min(1, Math.max(0, (tiefe - 0.55) / 0.45));
      zielFarbe.copy(FARBE_PARTIKEL_OBEN).lerp(FARBE_PARTIKEL_BEFUND, befundGrad * befundGrad);
      colArr[i * 3] = zielFarbe.r;
      colArr[i * 3 + 1] = zielFarbe.g;
      colArr[i * 3 + 2] = zielFarbe.b;
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;

    // ── Ringe: aktive Stufe glüht bernstein, Nachbarn gedämpft ──
    for (let i = 0; i < anzahlStufen; i++) {
      const mat = ringRefs.current[i];
      if (!mat) continue;
      const istAktiv = i === aktiv;
      const zielEmissiv = istAktiv ? 1.35 : i < aktiv ? 0.3 : 0.12;
      mat.emissiveIntensity += (zielEmissiv - mat.emissiveIntensity) * Math.min(1, delta * 6);
      zielFarbe.copy(istAktiv ? FARBE_AKZENT : FARBE_RUHE);
      mat.emissive.lerp(zielFarbe, Math.min(1, delta * 6));
      mat.color.lerp(zielFarbe, Math.min(1, delta * 6));
    }

    // ── Kamerafahrt: sanft auf die Höhe der aktiven Stufe, leicht hineingezoomt ──
    const zielY = stufen[Math.min(aktiv, stufen.length - 1)].y;
    const kameraZielY = zielY * 0.65 + 0.4;
    // Je tiefer/enger die Stufe, desto näher heran (Radius wird kleiner).
    const engeGrad = aktiv / Math.max(1, anzahlStufen - 1); // 0..1
    const kameraZielZ = 10.4 - engeGrad * 2.4;
    const glatt = Math.min(1, delta * 2.4);
    camera.position.y += (kameraZielY - camera.position.y) * glatt;
    camera.position.z += (kameraZielZ - camera.position.z) * glatt;
    camera.lookAt(0, zielY * 0.55, 0);

    // sanfte Eigendrehung des Trichters (nur bei Bewegung)
    if (gruppeRef.current && bewegt) {
      gruppeRef.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <group ref={gruppeRef}>
      <ambientLight intensity={0.55} />
      <pointLight position={[0, 5, 6]} intensity={28} color="#ffe6c4" distance={30} decay={1.6} />

      {/* Trichter-Ringe (Torus, fangen den Bloom) */}
      {stufen.map((s, i) => (
        <mesh key={i} position={[0, s.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[s.radius, 0.028, 8, 72]} />
          <meshStandardMaterial
            ref={(m) => { ringRefs.current[i] = m; }}
            color={FARBE_RUHE}
            emissive={FARBE_RUHE}
            emissiveIntensity={0.12}
            roughness={0.5}
            metalness={0.3}
          />
        </mesh>
      ))}

      {/* Trichter-Wand: feine Streben, die die Ringe verbinden (Kegel-Hinweis) */}
      <TrichterStreben stufen={stufen} />

      {/* Datenpartikel */}
      <points geometry={geo}>
        <pointsMaterial
          size={0.075}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// Feine vertikale Streben entlang der Trichter-Wand (dezente Struktur).
function TrichterStreben({ stufen }: { stufen: { y: number; radius: number }[] }) {
  const geo = useMemo(() => {
    const STREBEN = 24;
    const punkte: number[] = [];
    for (let s = 0; s < STREBEN; s++) {
      const a = (s / STREBEN) * Math.PI * 2;
      for (let i = 0; i < stufen.length - 1; i++) {
        const o = stufen[i];
        const u = stufen[i + 1];
        punkte.push(Math.cos(a) * o.radius, o.y, Math.sin(a) * o.radius);
        punkte.push(Math.cos(a) * u.radius, u.y, Math.sin(a) * u.radius);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(punkte), 3));
    return g;
  }, [stufen]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#38332c" transparent opacity={0.5} />
    </lineSegments>
  );
}
