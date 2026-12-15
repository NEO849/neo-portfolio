// ═══════════════════════════════════════════════════════════════════
// 3D-SZENE: Das Netz der Angriffsfläche als begehbares Observatorium
// Instanced-Boxes = Systeme (kantig, Hausstil), Linien = Verbindungen,
// ein Scan-Strahl streicht durchs Feld und prüft Knoten. Befunde flammen
// bernstein/rot auf und werden in ein schwebendes 3D-Terminal getippt.
// Reine Darstellung — Netz-Logik kommt aus hilfsmittel/angriffsflaeche.
// ═══════════════════════════════════════════════════════════════════

import { useCallback, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { erzeugeNetz, zufallsQuelle } from "../../hilfsmittel/angriffsflaeche";

// Feldmaße in Weltkoordinaten
const FELD_B = 15;
const FELD_H = 8.5;
const TIEFE = 3.4;
const LOOP_S = 7.5; // Dauer eines vollständigen Scan-Durchlaufs

// Hausfarben als THREE-Farben (warmes Graphit + ein Bernstein-Akzent)
const FARBE_RUHE = new THREE.Color("#6a6054");
const FARBE_SCAN = new THREE.Color("#e0a65a");
const FARBE_BEFUND = new THREE.Color("#f1646c");
const FARBE_KANTE = new THREE.Color("#2b2824");
const ACHSE = new THREE.Vector3(0.4, 1, 0.2).normalize();

export interface SzeneZaehler {
  gesamt: number;
  geprueft: number;
  befunde: number;
}

export interface HoverInfo {
  etikett: string;
  befund: boolean;
  x: number;
  y: number;
}

interface Props {
  beiZaehler: (z: SzeneZaehler) => void;
  beiLog: (zeilen: string[]) => void;
  beiHover: (info: HoverInfo | null) => void;
  bewegt: boolean;
  scanToken: number;
  beiScanFertig: () => void;
}

interface KnotenLauf {
  pos: THREE.Vector3;
  groesse: number;
  befund: boolean;
  phase: number; // relative x-Position 0..1 für die Scan-Reihenfolge
  zustand: 0 | 1 | 2; // 0 ruhe, 1 geprüft, 2 befund
  blitz: number; // Aufflamm-Timer
  etikett: string;
}

const HEX = "0123456789abcdef";
function kennung(zufall: () => number, laenge = 4): string {
  let s = "";
  for (let i = 0; i < laenge; i++) s += HEX[Math.floor(zufall() * 16)];
  return s;
}

const PFADE = ["/api/v2/konto", "/auth/token", "/upload", "/intern/export", "/graphql", "/.git/config", "/admin", "/webhook", "/report/pdf"];
const START_LOG = ["› prüfstand bereit", "› netz geladen — 0 Befunde"];

export function NetzSzene({ beiZaehler, beiLog, beiHover, bewegt, scanToken, beiScanFertig }: Props) {
  const gruppeRef = useRef<THREE.Group>(null);
  const instanzRef = useRef<THREE.InstancedMesh>(null);
  const strahlRef = useRef<THREE.Mesh>(null);
  const strahlGlutRef = useRef<THREE.Mesh>(null);
  const hoverRef = useRef(-1);
  const gl = useThree((s) => s.gl);

  // Netz einmal deterministisch bauen und in Weltkoordinaten überführen.
  const { knoten, kantenGeo } = useMemo(() => {
    const { knotenListe, kantenListe } = erzeugeNetz(11, 7, 20260714);
    const zufall = zufallsQuelle(99173);

    const knoten: KnotenLauf[] = knotenListe.map((k) => {
      const x = (k.xPos - 0.5) * FELD_B;
      const y = (0.5 - k.yPos) * FELD_H;
      const z = (zufall() - 0.5) * 2 * TIEFE;
      const pfad = PFADE[Math.floor(zufall() * PFADE.length)];
      return {
        pos: new THREE.Vector3(x, y, z),
        groesse: 0.16 + (k.groesse - 5) * 0.03,
        befund: k.befund,
        phase: k.xPos,
        zustand: 0 as const,
        blitz: 0,
        etikett: k.befund ? `BEFUND ${pfad} 0x${kennung(zufall)}` : `node 0x${kennung(zufall)}`,
      };
    });

    const punkte: number[] = [];
    for (const kante of kantenListe) {
      const a = knoten[kante.von];
      const b = knoten[kante.nach];
      if (!a || !b) continue;
      punkte.push(a.pos.x, a.pos.y, a.pos.z, b.pos.x, b.pos.y, b.pos.z);
    }
    const kantenGeo = new THREE.BufferGeometry();
    kantenGeo.setAttribute("position", new THREE.Float32BufferAttribute(punkte, 3));

    return { knoten, kantenGeo };
  }, []);

  // Laufzeit-Status (nie über React-State pro Frame — das wäre Gift für die FPS).
  const lauf = useRef({
    fortschritt: 0,
    zaehlerUhr: 0,
    letzteGeprueft: -1,
    letzteBefunde: -1,
    log: [...START_LOG],
    logSchmutzig: false,
    logUhr: 0,
    scanStart: 0,
    scanLaeuft: false,
    gestartet: false,
    letzterToken: -1,
    fertigGemeldet: false,
  });

  // Pointer über einem Knoten: Etikett + Befund-Status an den Cursor melden
  // und den Knoten im Frame-Loop hervorheben (hoverRef wird dort gelesen).
  const beiZeiger = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      const id = e.instanceId;
      if (id == null) return;
      hoverRef.current = id;
      const k = knoten[id];
      if (k) beiHover({ etikett: k.etikett, befund: k.befund, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
      gl.domElement.style.cursor = "pointer";
    },
    [knoten, beiHover, gl],
  );

  const beiZeigerRaus = useCallback(() => {
    hoverRef.current = -1;
    beiHover(null);
    gl.domElement.style.cursor = "";
  }, [beiHover, gl]);

  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);

  function logSchreiben(zeile: string) {
    lauf.current.log.push(zeile);
    if (lauf.current.log.length > 7) lauf.current.log = lauf.current.log.slice(-7);
    lauf.current.logSchmutzig = true;
  }

  useFrame((state, delta) => {
    const netz = instanzRef.current;
    if (!netz) return;
    const t = state.clock.elapsedTime;
    const L = lauf.current;

    // Scan on-demand: erster Frame ODER neuer Token (Knopf) startet einen Durchlauf.
    if (bewegt && (L.letzterToken !== scanToken || !L.gestartet)) {
      L.letzterToken = scanToken;
      L.gestartet = true;
      L.scanStart = t;
      L.scanLaeuft = true;
      L.fertigGemeldet = false;
      for (const k of knoten) { k.zustand = 0; k.blitz = 0; }
      L.log = [...START_LOG, "› scan gestartet …"];
      L.logSchmutzig = true;
    }

    // Fortschritt: während des Scans 0→1, danach rechts geparkt (Befunde bleiben).
    let fortschritt: number;
    if (!bewegt) {
      fortschritt = 1;
    } else if (L.scanLaeuft) {
      const roh = (t - L.scanStart) / LOOP_S;
      fortschritt = roh >= 1 ? 1 : roh;
      if (roh >= 1) L.scanLaeuft = false;
    } else {
      fortschritt = 1;
    }
    L.fortschritt = fortschritt;
    const scanAktiv = bewegt && L.scanLaeuft;

    // Scan fertig → genau einmal nach außen melden (setzt den Knopf zurück).
    if (bewegt && !L.scanLaeuft && L.gestartet && !L.fertigGemeldet) {
      L.fertigGemeldet = true;
      beiScanFertig();
    }

    // Sanftes, begrenztes Eigen-Schwenken der Szene (Leben auch im Leerlauf).
    if (gruppeRef.current && bewegt) {
      gruppeRef.current.rotation.y = Math.sin(t * 0.14) * 0.16;
      gruppeRef.current.rotation.x = Math.sin(t * 0.09) * 0.05;
    }

    const strahlX = (fortschritt - 0.5) * FELD_B;
    // Strahl nur während eines aktiven Scans sichtbar, im Leerlauf ausgeblendet.
    if (strahlRef.current) {
      strahlRef.current.position.x = strahlX;
      (strahlRef.current.material as THREE.MeshBasicMaterial).opacity = scanAktiv ? 0.85 : 0;
    }
    if (strahlGlutRef.current) {
      strahlGlutRef.current.position.x = strahlX;
      (strahlGlutRef.current.material as THREE.MeshBasicMaterial).opacity = scanAktiv ? 0.08 : 0;
    }

    const hover = hoverRef.current;
    let geprueft = 0;
    let befunde = 0;

    for (let i = 0; i < knoten.length; i++) {
      const k = knoten[i];
      const knotenX = (k.phase - 0.5) * FELD_B;

      if (scanAktiv && k.zustand === 0 && strahlX >= knotenX) {
        k.zustand = k.befund ? 2 : 1;
        k.blitz = 1;
        if (k.befund) logSchreiben(`‼ ${k.etikett}`);
        else if (i % 6 === 0) logSchreiben(`› scanne ${k.etikett} … ok`);
      } else if (!bewegt) {
        k.zustand = k.befund ? 2 : 1;
      }

      if (k.zustand >= 1) geprueft++;
      if (k.zustand === 2) befunde++;
      if (k.blitz > 0) k.blitz = Math.max(0, k.blitz - delta * 2.2);

      const basis = k.zustand === 2 ? FARBE_BEFUND : k.zustand === 1 ? FARBE_SCAN : FARBE_RUHE;
      const naheStrahl = scanAktiv ? Math.max(0, 1 - Math.abs(knotenX - strahlX) / 0.9) : 0;
      // Befunde pulsieren dauerhaft rot — "hier ist etwas" liest sofort als Alarm.
      const befundPuls = k.zustand === 2 ? 0.7 + 0.5 * Math.sin(t * 4 + i) : 0;
      const istHover = i === hover;
      const helligkeit = 1 + k.blitz * 0.9 + naheStrahl * 0.6 + befundPuls + (istHover ? 0.8 : 0);

      const groesse = k.groesse * (1 + k.blitz * 0.55 + naheStrahl * 0.2 + (k.zustand === 2 ? 0.5 : 0) + (istHover ? 0.45 : 0));
      scale.set(groesse, groesse, groesse);
      quat.setFromAxisAngle(ACHSE, t * 0.15 + i);
      matrix.compose(k.pos, quat, scale);
      netz.setMatrixAt(i, matrix);
      netz.setColorAt(i, basis.clone().multiplyScalar(helligkeit));
    }

    netz.instanceMatrix.needsUpdate = true;
    if (netz.instanceColor) netz.instanceColor.needsUpdate = true;

    // Zähler gedrosselt nach außen (≈6×/s), nie pro Frame.
    lauf.current.zaehlerUhr += delta;
    if (lauf.current.zaehlerUhr > 0.16) {
      lauf.current.zaehlerUhr = 0;
      if (geprueft !== lauf.current.letzteGeprueft || befunde !== lauf.current.letzteBefunde) {
        lauf.current.letzteGeprueft = geprueft;
        lauf.current.letzteBefunde = befunde;
        beiZaehler({ gesamt: knoten.length, geprueft, befunde });
      }
    }

    // Terminal-Text niederfrequent nach außen geben (max ≈5×/s).
    lauf.current.logUhr += delta;
    if (lauf.current.logSchmutzig && lauf.current.logUhr > 0.2) {
      lauf.current.logUhr = 0;
      lauf.current.logSchmutzig = false;
      beiLog([...lauf.current.log]);
    }
  });

  return (
    <>
    <group ref={gruppeRef}>
      <lineSegments geometry={kantenGeo}>
        <lineBasicMaterial color={FARBE_KANTE} transparent opacity={0.55} />
      </lineSegments>

      <instancedMesh
        ref={instanzRef}
        args={[undefined as unknown as THREE.BufferGeometry, undefined as unknown as THREE.Material, knoten.length]}
        onPointerMove={beiZeiger}
        onPointerOut={beiZeigerRaus}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Scan-Strahl: dünne helle Ebene + breiter Glutschleier */}
      <mesh ref={strahlRef}>
        <planeGeometry args={[0.05, FELD_H + 3]} />
        <meshBasicMaterial color={FARBE_SCAN} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={strahlGlutRef}>
        <planeGeometry args={[1.4, FELD_H + 3]} />
        <meshBasicMaterial color={FARBE_SCAN} transparent opacity={0.08} toneMapped={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

    </group>

    {/* Interaktion: Ziehen zum Umkreisen (eng begrenzt, Komposition bleibt stehen) */}
    <OrbitControls
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={Math.PI * 0.34}
      maxPolarAngle={Math.PI * 0.64}
      minAzimuthAngle={-0.5}
      maxAzimuthAngle={0.5}
      rotateSpeed={0.45}
      makeDefault
    />
    </>
  );
}
