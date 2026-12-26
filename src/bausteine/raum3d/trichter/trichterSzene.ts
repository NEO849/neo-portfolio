// ═══════════════════════════════════════════════════════════════════
// TRICHTER-SZENE: three.js-Laufzeit der Prüf-Pipeline
// Die Kamera fährt je Stufe eine Etage tiefer. Drei Zeichenaufrufe je Bild
// (Hof, Punkte, Kometen), alles andere rechnet der Shader.
// ═══════════════════════════════════════════════════════════════════

import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer,
} from "three";
import { PUNKT_FRAGMENT } from "../stadt/stadtShader";
import { baueTrichter, hoeheBei, trichterRadius } from "./trichterModell";
import { ANGREIFER, KOMET_VERTEX, TRICHTER_VERTEX } from "./trichterShader";

interface Einstellungen {
  stufe: number;
  /** true = Standbild je Stufe statt Schleife (reduzierte Bewegung). */
  ruhig: boolean;
  beiAusfall: () => void;
}

export interface TrichterSteuerung {
  zeigeStufe: (stufe: number) => void;
  beenden: () => void;
}

/** Kamera je Stufe: Steigung (Bogenmaß), sichtbare halbe Breite, Blickhöhe. */
const BLICKE = [
  { steigung: 0.6, breite: 11.2, y: 4.6 },
  { steigung: 0.36, breite: 8.2, y: 2.6 },
  { steigung: 0.2, breite: 7.6, y: 0.3 },
  { steigung: 0.3, breite: 5.0, y: -2.3 },
  { steigung: 0.1, breite: 4.6, y: -6.9 },
] as const;

const KOMET_PUNKTE = 90;
const ANFLUG = 0.8;

export function starteTrichter(huelle: HTMLElement, { stufe: start, ruhig, beiAusfall }: Einstellungen): TrichterSteuerung {
  const schmal = window.matchMedia("(max-width: 767px)").matches;
  const renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
  // three wirft bei Shader-Fehlern nicht: melden und auf den Ersatz wechseln
  renderer.debug.onShaderError = (gl, programm) => {
    console.error("Trichter-Shader:", gl.getProgramInfoLog(programm));
    queueMicrotask(beiAusfall);
  };
  let pixelDichte = Math.min(window.devicePixelRatio || 1, schmal ? 2 : 1.75);
  const leinwand = renderer.domElement;
  leinwand.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  huelle.appendChild(leinwand);

  const szene = new Scene();
  const kamera = new PerspectiveCamera(34, 1, 0.5, 120);
  const modell = baueTrichter(schmal ? 0.62 : 1);

  const u = {
    uZeit: { value: 6 },
    uBau: { value: ruhig ? 1 : 0 },
    uStufe: { value: start },
    uSeit: { value: ruhig ? 1.5 : 9 },
    uPixel: { value: 1 },
    uGier: { value: 0 },
    uSiegel: { value: ruhig && start === 4 ? 1 : 0 },
    uTreffer: { value: Array.from({ length: ANGREIFER }, () => new Vector4(0, 0, 0, -1)) },
  };
  const mischung = {
    transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendEquation: AddEquation,
    blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  } as const;

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(modell.positionen, 3));
  geo.setAttribute("aMerkmal", new BufferAttribute(modell.merkmale, 3));
  const punktMat = new ShaderMaterial({
    vertexShader: TRICHTER_VERTEX, fragmentShader: PUNKT_FRAGMENT, ...mischung, uniforms: { ...u, uHof: { value: 0 } },
  });
  const hofMat = new ShaderMaterial({
    vertexShader: TRICHTER_VERTEX, fragmentShader: PUNKT_FRAGMENT, ...mischung, uniforms: { ...u, uHof: { value: 1 } },
  });

  const kometGeo = new BufferGeometry();
  const lauf = new Float32Array(ANGREIFER * KOMET_PUNKTE * 2);
  for (let i = 0; i < ANGREIFER * KOMET_PUNKTE; i++) {
    lauf[i * 2] = (i % KOMET_PUNKTE) / (KOMET_PUNKTE - 1);
    lauf[i * 2 + 1] = Math.floor(i / KOMET_PUNKTE);
  }
  kometGeo.setAttribute("position", new BufferAttribute(new Float32Array(ANGREIFER * KOMET_PUNKTE * 3), 3));
  kometGeo.setAttribute("aLauf", new BufferAttribute(lauf, 2));
  const uVon = { value: Array.from({ length: ANGREIFER }, () => new Vector3()) };
  const uNach = { value: Array.from({ length: ANGREIFER }, () => new Vector4(0, 0, 0, -1)) };
  const uKraft = { value: 0 };
  const kometMat = new ShaderMaterial({
    vertexShader: KOMET_VERTEX, fragmentShader: PUNKT_FRAGMENT, ...mischung,
    uniforms: { uVon, uNach, uKraft, uPixel: u.uPixel, uHof: { value: 0 } },
  });

  [new Points(geo, hofMat), new Points(geo, punktMat), new Points(kometGeo, kometMat)].forEach((objekt, nr) => {
    objekt.frustumCulled = false; // Positionen entstehen im Shader
    objekt.renderOrder = nr;
    szene.add(objekt);
  });

  let ziel = start;
  const blick = { ...BLICKE[start] } as { steigung: number; breite: number; y: number };
  const tan = Math.tan((kamera.fov * Math.PI) / 360);

  const anpassen = () => {
    const b = Math.max(1, huelle.clientWidth);
    const h = Math.max(1, huelle.clientHeight);
    renderer.setPixelRatio(pixelDichte);
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    kamera.updateProjectionMatrix();
    u.uPixel.value = (h * pixelDichte) / (2 * tan);
  };

  // ── Angreifer: jeder fliegt an, schlägt ein und sucht ein neues Ziel ──
  const uhr = Array.from({ length: ANGREIFER }, (_, i) => -0.3 - i * 0.33);
  const neuesZiel = (i: number) => {
    const w = Math.random() * Math.PI * 2;
    const t = 0.42 + Math.random() * 0.2;
    const r = trichterRadius(t) * 1.05;
    const n = uNach.value[i].set(Math.cos(w) * r, hoeheBei(t), Math.sin(w) * r, -1);
    const seite = w + (Math.random() - 0.5) * 1.1;
    uVon.value[i].set(Math.cos(seite) * 13, n.y + 1 + Math.random() * 5, Math.sin(seite) * 13);
  };
  for (let i = 0; i < ANGREIFER; i++) neuesZiel(i);
  const spieleAngriffe = (d: number) => {
    const an = ziel === 2;
    uKraft.value += ((an ? 1 : 0) - uKraft.value) * Math.min(1, d * 4);
    for (let i = 0; i < ANGREIFER; i++) {
      const treffer = u.uTreffer.value[i];
      if (treffer.w >= 0) treffer.w = treffer.w > 3 ? -1 : treffer.w + d;
      const vorher = uhr[i];
      if (vorher <= 0 && !an) continue; // neue Angriffe nur in dieser Stufe
      uhr[i] += d;
      uNach.value[i].w = uhr[i] / ANFLUG;
      if (vorher < ANFLUG && uhr[i] >= ANFLUG) treffer.set(uNach.value[i].x, uNach.value[i].y, uNach.value[i].z, 0);
      if (uhr[i] > ANFLUG + 1.15) {
        uhr[i] = -Math.random() * 0.5;
        neuesZiel(i);
      }
    }
  };

  const zeichne = (d: number) => {
    const soll = BLICKE[ziel];
    const k = ruhig ? 1 : 1 - Math.exp(-d * 2.6);
    blick.steigung += (soll.steigung - blick.steigung) * k;
    blick.breite += (soll.breite - blick.breite) * k;
    blick.y += (soll.y - blick.y) * k;
    u.uStufe.value += (ziel - u.uStufe.value) * (ruhig ? 1 : 1 - Math.exp(-d * 3.4));
    u.uSiegel.value += ((ziel === 4 ? 1 : 0) - u.uSiegel.value) * (ruhig ? 1 : 1 - Math.exp(-d * (ziel === 4 ? 1.7 : 6)));
    // Schmale Bühne: Breite bestimmt den Abstand, flache Bühne: die Höhe
    const r = Math.max(blick.breite / (tan * kamera.aspect), (blick.breite * 0.74) / tan);
    const gier = u.uZeit.value * 0.07 + (1 - u.uBau.value) * -0.9;
    u.uGier.value = gier;
    kamera.position.set(Math.sin(gier) * Math.cos(blick.steigung) * r, blick.y + Math.sin(blick.steigung) * r, Math.cos(gier) * Math.cos(blick.steigung) * r);
    kamera.lookAt(0, blick.y, 0);
    kamera.updateMatrixWorld();
    if (!ruhig) spieleAngriffe(d);
    renderer.render(szene, kamera);
  };

  // ── Schleife: nur wenn sichtbar, mit einer Sparstufe für schwache Geräte
  let bild = 0;
  let zuletzt = 0;
  let imBild = false;
  let gemessen = 0;
  let summe = 0;
  let vorSparen = 0;
  let fertigGemessen = false;
  const vollDichte = pixelDichte;
  const drossle = (d: number) => {
    if (fertigGemessen || u.uBau.value < 1) return;
    summe += d;
    if (++gemessen < 45) return;
    const mittel = summe / gemessen;
    gemessen = 0;
    summe = 0;
    if (vorSparen > 0) {
      // Bringt weniger Auflösung nichts, liegt es am Bildtakt (30 Hz): zurück
      if (mittel > vorSparen * 0.88) pixelDichte = vollDichte;
      fertigGemessen = true;
    } else if (mittel > 0.026 && vollDichte > 1.2) {
      vorSparen = mittel;
      pixelDichte = 1.2;
    } else return;
    anpassen();
  };
  const schleife = (jetzt: number) => {
    bild = requestAnimationFrame(schleife);
    const roh = (jetzt - zuletzt) / 1000;
    zuletzt = jetzt;
    if (roh < 0.5) drossle(roh);
    const d = Math.min(roh, 0.05);
    u.uZeit.value += d;
    u.uSeit.value += d;
    u.uBau.value = Math.min(1, u.uBau.value + d / 1.9);
    zeichne(d);
  };
  const schalte = () => {
    cancelAnimationFrame(bild);
    if (ruhig || !imBild || document.hidden) return;
    zuletzt = performance.now();
    bild = requestAnimationFrame(schleife);
  };
  const beiVerlust = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(bild);
    beiAusfall();
  };

  const groesse = new ResizeObserver(() => {
    anpassen();
    zeichne(0);
  });
  const sicht = new IntersectionObserver((e) => {
    imBild = e[e.length - 1].isIntersecting;
    schalte();
  });
  anpassen();
  zeichne(0);
  groesse.observe(huelle);
  sicht.observe(huelle);
  leinwand.addEventListener("webglcontextlost", beiVerlust);
  document.addEventListener("visibilitychange", schalte);

  return {
    zeigeStufe: (stufe) => {
      if (stufe === ziel) return;
      ziel = stufe;
      if (ruhig) zeichne(0);
      else u.uSeit.value = 0;
    },
    beenden: () => {
      cancelAnimationFrame(bild);
      groesse.disconnect();
      sicht.disconnect();
      leinwand.removeEventListener("webglcontextlost", beiVerlust);
      document.removeEventListener("visibilitychange", schalte);
      for (const g of [geo, kometGeo]) g.dispose();
      for (const m of [punktMat, hofMat, kometMat]) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      leinwand.remove();
    },
  };
}
