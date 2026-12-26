// ═══════════════════════════════════════════════════════════════════
// STADT-SZENE: three.js-Laufzeit der Startseiten-Animation
// Baut Renderer, Kamera und vier Zeichenobjekte (Verdeck, Punkte, Hof, Bahn),
// führt das Angriffs-Drehbuch und meldet die Marke an die Oberfläche.
// Bewusst ohne React und ohne Nachbearbeitung (Bloom): ein Bild kostet so
// vier Zeichenaufrufe, das trägt auch auf dem Handy.
// ═══════════════════════════════════════════════════════════════════

import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera, Plane, Points, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer,
} from "three";
import { baueStadt, gelaende } from "./stadtModell";
import { ANGRIFF_GESAMT, AUFBAU_DAUER, DAUER, phaseNach, type Phase } from "./ablauf";
import { BAHN_VERTEX, PUNKT_FRAGMENT, PUNKT_VERTEX, VERDECK_FRAGMENT, VERDECK_VERTEX } from "./stadtShader";

export interface Marke {
  phase: Phase;
  x: number;
  y: number;
  /** true = am rechten Rand, Schild muss nach links klappen. */
  nachLinks: boolean;
}

interface Einstellungen {
  /** Schmales Gerät: weniger Punkte, Stadt oben statt rechts. */
  schmal: boolean;
  /** true = ein fertiges Standbild, keine Schleife (reduzierte Bewegung). */
  ruhig: boolean;
  beiMarke: (marke: Marke) => void;
  beiAusfall: () => void;
}

export interface StadtSteuerung {
  /** Angriff auf ein zufälliges Ziel, oder auf den Ort unter dem Zeiger. */
  angriff: (bildschirm?: { x: number; y: number }) => void;
  beenden: () => void;
}

const BAHN_PUNKTE = 220;
/** Text und Stadt nebeneinander. Muss der Abfrage in global.css (.heimat-hero) gleichen. */
const SPALTEN = "(min-width: 1024px), (min-width: 640px) and (max-height: 500px)";
/** Platz über dem Ziel für Navigation und Schild, in Pixeln. */
const SCHILD_LUFT = 165;
const BLICK = new Vector3(0, 0.6, -0.6);

export function starteStadt(huelle: HTMLElement, { schmal, ruhig, beiMarke, beiAusfall }: Einstellungen): StadtSteuerung {
  const renderer = new WebGLRenderer({ alpha: true, antialias: !schmal, powerPreference: "high-performance" });
  let pixelDichte = Math.min(window.devicePixelRatio || 1, schmal ? 2 : 1.75);
  const leinwand = renderer.domElement;
  leinwand.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  huelle.appendChild(leinwand);

  const modell = baueStadt(schmal ? 0.62 : 1);
  const szene = new Scene();
  const kamera = new PerspectiveCamera(30, 1, 1, 160);

  const uBau = { value: ruhig ? 1.4 : 0 };
  const uScroll = { value: 0 };
  const uPixel = { value: 1 };
  const uZeit = { value: ruhig ? 7 : 0 };
  const uTreffer = { value: new Vector4(0, 0, 0, -1) };
  const uHeilung = { value: -1 };
  const uLupe = { value: new Vector3(0, 0, 0) };

  const mischung = {
    transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
    blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  } as const;

  const verdeckGeo = new BufferGeometry();
  verdeckGeo.setAttribute("position", new BufferAttribute(modell.verdeck, 3));
  const verdeckMat = new ShaderMaterial({
    vertexShader: VERDECK_VERTEX, fragmentShader: VERDECK_FRAGMENT, uniforms: { uBau, uScroll },
    side: 2, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4,
  });
  const verdeck = new Mesh(verdeckGeo, verdeckMat);

  const punktGeo = new BufferGeometry();
  punktGeo.setAttribute("position", new BufferAttribute(modell.positionen, 3));
  punktGeo.setAttribute("aMerkmal", new BufferAttribute(modell.merkmale, 2));
  const punktMat = new ShaderMaterial({
    vertexShader: PUNKT_VERTEX, fragmentShader: PUNKT_FRAGMENT, ...mischung,
    uniforms: { uBau, uScroll, uPixel, uZeit, uTreffer, uHeilung, uLupe, uHof: { value: 0 } },
  });
  const punkte = new Points(punktGeo, punktMat);

  // Lichthof: teilt sich die Punktdaten, zeichnet aber nur einen Bruchteil.
  // Ohne Tiefentest, damit der Schein weich über Kanten läuft.
  const hofGeo = new BufferGeometry();
  hofGeo.setAttribute("position", punktGeo.getAttribute("position"));
  hofGeo.setAttribute("aMerkmal", punktGeo.getAttribute("aMerkmal"));
  hofGeo.setDrawRange(0, Math.floor(modell.anzahl * (schmal ? 0.16 : 0.2)));
  const hofMat = punktMat.clone();
  hofMat.uniforms = { ...punktMat.uniforms, uHof: { value: 1 } };
  hofMat.depthTest = false;
  const hof = new Points(hofGeo, hofMat);

  const bahnGeo = new BufferGeometry();
  const lauf = new Float32Array(BAHN_PUNKTE);
  for (let i = 0; i < BAHN_PUNKTE; i++) lauf[i] = i / (BAHN_PUNKTE - 1);
  bahnGeo.setAttribute("position", new BufferAttribute(new Float32Array(BAHN_PUNKTE * 3), 3));
  bahnGeo.setAttribute("aLauf", new BufferAttribute(lauf, 1));
  const uKopf = { value: -1 };
  const uVon = { value: new Vector3() };
  const uNach = { value: new Vector3() };
  const bahnMat = new ShaderMaterial({
    vertexShader: BAHN_VERTEX, fragmentShader: PUNKT_FRAGMENT, ...mischung, uniforms: { uKopf, uVon, uNach, uPixel, uHof: { value: 0 } },
  });
  const bahn = new Points(bahnGeo, bahnMat);

  for (const objekt of [verdeck, hof, punkte, bahn]) {
    objekt.frustumCulled = false; // Positionen entstehen im Shader
    szene.add(objekt);
  }
  verdeck.renderOrder = 0;
  hof.renderOrder = 1;
  punkte.renderOrder = 2;
  bahn.renderOrder = 3;

  // ── Größe: die Stadt sitzt rechts (breit) oder oben (schmal) ───────
  let breite = 1;
  let hoehe = 1;
  let entfernung = 40;
  let hochkant = false;
  const anpassen = () => {
    breite = Math.max(1, huelle.clientWidth);
    hoehe = Math.max(1, huelle.clientHeight);
    renderer.setPixelRatio(pixelDichte);
    renderer.setSize(breite, hoehe, false);
    kamera.aspect = breite / hoehe;
    hochkant = !window.matchMedia(SPALTEN).matches;
    // Entfernung so, dass die Stadt die gewünschte Breite füllt
    const halbeBreite = hochkant ? (breite < 768 ? 9.8 : 14.5) : 18.5;
    const tan = Math.tan((kamera.fov * Math.PI) / 360);
    entfernung = Math.min(hochkant ? 90 : 46, halbeBreite / (tan * kamera.aspect));
    if (!hochkant) entfernung = Math.max(entfernung, 33);
    const versatzX = hochkant ? 0 : -breite * 0.225;
    // Hochkant: Stadtmitte auf feste Höhe unter der Navigation legen
    const versatzY = hochkant ? hoehe / 2 - (breite < 768 ? 236 : 320) : -hoehe * 0.05;
    kamera.setViewOffset(breite, hoehe, versatzX, versatzY, breite, hoehe);
    uPixel.value = (hoehe * pixelDichte) / (2 * tan);
  };

  // ── Zeiger als Lupe ────────────────────────────────────────────────
  const strahl = new Raycaster();
  const boden = new Plane(new Vector3(0, 1, 0), -0.7);
  const zeiger = new Vector2(0, 0);
  const treffpunkt = new Vector3();
  let lupeZiel = 0;
  const bodenUnter = (x: number, y: number): Vector3 | null => {
    const r = huelle.getBoundingClientRect();
    strahl.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), kamera);
    return strahl.ray.intersectPlane(boden, treffpunkt);
  };
  const beiZeiger = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    zeiger.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const p = bodenUnter(e.clientX, e.clientY);
    if (p) {
      uLupe.value.x = p.x;
      uLupe.value.y = p.z;
    }
    lupeZiel = p ? 1 : 0;
  };

  // ── Angriffs-Drehbuch ──────────────────────────────────────────────
  let angriffZeit = -1; // Sekunden seit Start, <0 = noch keiner
  let letztesZiel = -1;
  const ort = new Vector3();
  const starteAngriff = (bildschirm?: { x: number; y: number }) => {
    if (ruhig || uBau.value < 1) return;
    let ziel: Vector3 | null = null;
    if (bildschirm) {
      const p = bodenUnter(bildschirm.x, bildschirm.y);
      if (p && (p.x / 15) ** 2 + (p.z / 10.5) ** 2 < 1) ziel = new Vector3(p.x, gelaende(p.x, p.z) + 1, p.z);
    }
    if (!ziel) {
      // Nur Ziele, die im Bild liegen, und nie zweimal dasselbe
      const waehlbar = modell.ziele.map((_, i) => i).filter((i) => {
        ort.set(...modell.ziele[i]).project(kamera);
        return i !== letztesZiel && ort.x > (hochkant ? -0.85 : 0) && ort.x < 0.85 && (0.5 - ort.y * 0.5) * hoehe > SCHILD_LUFT;
      });
      letztesZiel = waehlbar[Math.floor(Math.random() * waehlbar.length)] ?? 0;
      ziel = new Vector3(...modell.ziele[letztesZiel]);
    }
    uNach.value.copy(ziel);
    uVon.value.set(ziel.x + (ziel.x > 0 ? 17 : -17), 9, ziel.z + 9);
    uTreffer.value.set(ziel.x, ziel.y, ziel.z, -1);
    uHeilung.value = -1;
    angriffZeit = 0;
  };

  const spieleAngriff = (d: number) => {
    if (angriffZeit < 0) return;
    angriffZeit += d;
    uKopf.value = angriffZeit / DAUER.anflug;
    uTreffer.value.w = angriffZeit >= DAUER.anflug ? angriffZeit - DAUER.anflug : -1;
    const seitHeilung = angriffZeit - DAUER.anflug - DAUER.offen;
    uHeilung.value = seitHeilung >= 0 ? seitHeilung : -1;
    ort.copy(uNach.value).project(kamera);
    const x = (ort.x * 0.5 + 0.5) * breite;
    beiMarke({ phase: phaseNach(angriffZeit), x, y: (-ort.y * 0.5 + 0.5) * hoehe, nachLinks: x > breite - 180 });
    if (angriffZeit > ANGRIFF_GESAMT) starteAngriff();
  };

  // ── Bild zeichnen ──────────────────────────────────────────────────
  let gier = 0;
  let neigung = 0;
  const zeichne = (d: number) => {
    const t = uZeit.value;
    // Kameraflug: startet tief und nah, steigt beim Aufbau in die Endlage
    const auf = 1 - Math.pow(1 - Math.min(1, uBau.value / 1.05), 3);
    gier += (zeiger.x * 0.09 - gier) * Math.min(1, d * 2.5);
    neigung += (zeiger.y * 0.035 - neigung) * Math.min(1, d * 2.5);
    const winkel = 0.2 + (1 - auf) * -0.75 + Math.sin(t * 0.09) * 0.1 + gier;
    const steigung = 0.2 + auf * 0.24 + neigung + uScroll.value * 0.35;
    const r = entfernung * (0.78 + auf * 0.22) * (1 - uScroll.value * 0.22);
    kamera.position.set(
      BLICK.x + Math.sin(winkel) * Math.cos(steigung) * r,
      BLICK.y + Math.sin(steigung) * r,
      BLICK.z + Math.cos(winkel) * Math.cos(steigung) * r,
    );
    kamera.lookAt(BLICK);
    kamera.updateMatrixWorld();
    uLupe.value.z += (lupeZiel - uLupe.value.z) * Math.min(1, d * 6);
    spieleAngriff(d);
    renderer.render(szene, kamera);
  };

  // ── Schleife: läuft nur, wenn sichtbar. Passt sich langsamen Geräten an
  let bild = 0;
  let zuletzt = 0;
  let imBild = true;
  // Sparstufen: erst weniger Pixel, dann weniger Punkte. Bringt eine Stufe
  // nichts, liegt es am Bildtakt (z. B. 30 Hz im Stromsparmodus) und nicht an
  // der Grafikkarte: dann zurücknehmen und in voller Qualität bleiben.
  const vollDichte = pixelDichte;
  const stufen = [
    ...(vollDichte > 1.2 ? [{ an: () => { pixelDichte = 1.2; }, aus: () => { pixelDichte = vollDichte; } }] : []),
    {
      an: () => punktGeo.setDrawRange(0, Math.floor(modell.anzahl * 0.55)),
      aus: () => punktGeo.setDrawRange(0, modell.anzahl),
    },
  ];
  let stufe = 0;
  let gemessen = 0;
  let summe = 0;
  let vorher = 0;
  let eingependelt = false;
  const drossle = (d: number) => {
    if (eingependelt) return;
    summe += d;
    if (++gemessen < 45) return;
    const mittel = summe / gemessen;
    gemessen = 0;
    summe = 0;
    if (vorher > 0 && mittel > vorher * 0.88) {
      stufen[stufe - 1].aus();
      eingependelt = true;
    } else if (mittel > 0.026 && stufe < stufen.length) {
      vorher = mittel;
      stufen[stufe].an();
      stufe += 1;
    } else {
      vorher = 0;
      return;
    }
    anpassen();
  };
  const schleife = (jetzt: number) => {
    bild = requestAnimationFrame(schleife);
    const roh = (jetzt - zuletzt) / 1000;
    zuletzt = jetzt;
    if (roh < 0.5) drossle(roh);
    const d = Math.min(roh, 0.05); // Rückkehr aus anderem Tab abfedern
    uZeit.value += d;
    if (uBau.value < 1.4) {
      uBau.value += (d / AUFBAU_DAUER) * 1.05;
      if (uBau.value >= 1.12 && angriffZeit < 0) starteAngriff();
    }
    zeichne(d);
  };
  const schalte = () => {
    cancelAnimationFrame(bild);
    if (ruhig || !imBild || document.hidden) return;
    zuletzt = performance.now();
    bild = requestAnimationFrame(schleife);
  };

  const beiScroll = () => {
    const r = huelle.getBoundingClientRect();
    uScroll.value = ruhig ? 0 : Math.min(1, Math.max(0, -r.top / (r.height * 0.85)));
  };
  const beiVerlust = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(bild);
    beiAusfall();
  };

  const groesse = new ResizeObserver(() => {
    anpassen();
    zeichne(0); // Größenänderung leert die Leinwand: sofort neu malen
  });
  const sicht = new IntersectionObserver((eintraege) => {
    imBild = eintraege[eintraege.length - 1].isIntersecting;
    schalte();
  });
  anpassen();
  beiScroll();
  zeichne(0);
  groesse.observe(huelle);
  sicht.observe(huelle);
  leinwand.addEventListener("webglcontextlost", beiVerlust);
  document.addEventListener("visibilitychange", schalte);
  window.addEventListener("scroll", beiScroll, { passive: true });
  if (!ruhig) window.addEventListener("pointermove", beiZeiger, { passive: true });

  return {
    angriff: starteAngriff,
    beenden: () => {
      cancelAnimationFrame(bild);
      groesse.disconnect();
      sicht.disconnect();
      leinwand.removeEventListener("webglcontextlost", beiVerlust);
      document.removeEventListener("visibilitychange", schalte);
      window.removeEventListener("scroll", beiScroll);
      window.removeEventListener("pointermove", beiZeiger);
      for (const g of [verdeckGeo, punktGeo, hofGeo, bahnGeo]) g.dispose();
      for (const m of [verdeckMat, punktMat, hofMat, bahnMat]) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      leinwand.remove();
    },
  };
}
