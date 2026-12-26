// ═══════════════════════════════════════════════════════════════════
// TRICHTER-SHADER: der ganze Ablauf der Prüfung auf der Grafikkarte
// Jeder Flusspunkt ist ein Einstiegspunkt. Er fällt, wird an einem Ring
// aussortiert (fliegt grau nach außen) oder kommt durch. Was durchkommt,
// wird erst zum Verdacht (rot), dann geschlossen (hell).
// Fragment-Shader und Mischung stammen aus der Stadt-Szene.
// ═══════════════════════════════════════════════════════════════════

import { SIEGEL_Y } from "./trichterModell";

export const ANGREIFER = 6;

export const TRICHTER_VERTEX = /* glsl */ `
  attribute vec3 aMerkmal;   // x = Zufall, y = Teil, z = Zusatz
  uniform float uZeit;
  uniform float uBau;        // 0..1 Aufbau beim ersten Anblick
  uniform float uStufe;      // 0..4, gleitet beim Wechsel
  uniform float uSeit;       // Sekunden seit dem Wechsel
  uniform float uPixel;
  uniform float uHof;
  uniform float uGier;       // Blickrichtung, damit das Siegel zur Kamera zeigt
  uniform float uSiegel;     // 0..1
  uniform vec4 uTreffer[${ANGREIFER}]; // xyz = Einschlag, w = Sekunden danach (<0: keiner)
  varying vec4 vFarbe;

  const vec3 BERNSTEIN = vec3(0.90, 0.63, 0.30);
  const vec3 STAUB = vec3(0.66, 0.49, 0.28);
  const vec3 HELL = vec3(1.0, 0.89, 0.70);
  const vec3 ROT = vec3(1.0, 0.30, 0.29);

  float trichterRadius(float t) { return 6.0 * (0.1 + 0.9 * pow(max(0.0, 1.0 - t), 1.35)); }
  float hoeheBei(float t) { return 6.0 - 12.0 * t; }
  float nahe(float stufe) { return 1.0 - smoothstep(0.35, 1.0, abs(uStufe - stufe)); }
  mat2 dreh(float w) { float c = cos(w), s = sin(w); return mat2(c, -s, s, c); }

  void main() {
    float zufall = aMerkmal.x;
    float teil = aMerkmal.y;
    float zusatz = aMerkmal.z;
    vec3 ort = position;
    vec3 farbe = BERNSTEIN;
    float hell = 0.3;
    float groesse = 0.05;
    float schein = 0.02;      // Anteil im Lichthof
    float fokus = uStufe * 0.25;
    float radar = 0.0;

    if (teil < 0.5) {
      // ── Fluss ──────────────────────────────────────────────────
      vec3 r = position;
      float ende = r.z < 0.46 ? 0.25 : r.z < 0.74 ? 0.5 : r.z < 0.92 ? 0.76 : 1.12;
      ende += (zufall - 0.5) * 0.05;
      float spanne = ende + 0.12;
      float p = fract(r.x + uZeit * (0.075 + 0.045 * r.y) / spanne) * spanne;
      float t = min(p, 1.0);
      float raus = max(0.0, p - ende) / 0.12;
      float weit = 0.5 + 0.5 * sqrt(fract(r.y * 7.31 + zufall));
      float sog = 1.0 - smoothstep(0.0, 0.14, t);
      float rad = trichterRadius(t) * weit * (1.0 + sog * 0.75);
      // Unten dreht der Wirbel schneller, wie Wasser im Abfluss
      float w = r.y * 6.2832 + zufall * 9.0 + t * t * 9.0 + uZeit * (0.12 + 0.35 * t);
      float y = hoeheBei(t) + sog * 0.25;

      // Priorisieren: Wichtiges sammelt sich in drei hellen Strömen
      float sortiert = nahe(1.0) * smoothstep(0.16, 0.3, t) * (1.0 - smoothstep(0.5, 0.66, t));
      float strom = floor(fract(r.y * 13.7) * 3.0) * 2.0944 + t * 7.0 + uZeit * 0.55;
      float wichtig = step(ende, 0.4) < 0.5 ? 1.0 : 0.0;
      w = mix(w, strom + (zufall - 0.5) * 0.4, sortiert * wichtig * 0.94);

      // Aussortiert: fliegt am Ring nach außen und verglüht
      rad += raus * (2.2 + 3.4 * zufall) * smoothstep(0.0, 0.3, raus + 0.15);
      y += raus * (0.9 - 1.9 * raus);
      ort = vec3(cos(w) * rad, y, sin(w) * rad);

      float verdacht = smoothstep(0.48, 0.58, t) * (1.0 - smoothstep(0.9, 0.98, t));
      // Beheben: hinter der hellen Welle ist kein Verdacht mehr übrig
      verdacht *= 1.0 - nahe(4.0) * smoothstep(-1.0, 1.0, uSeit * 7.0 - 8.0 - y);
      farbe = mix(STAUB, BERNSTEIN, smoothstep(0.15, 0.4, t));
      farbe = mix(farbe, HELL, sortiert * wichtig * 0.75);
      farbe = mix(farbe, ROT, verdacht * 0.9);
      farbe = mix(farbe, HELL, smoothstep(0.93, 1.0, t));
      farbe = mix(farbe, vec3(0.46, 0.42, 0.38), smoothstep(0.0, 0.4, raus) * 0.85);
      hell = mix(0.42, 1.0, smoothstep(0.2, 0.8, t)) * (0.6 + 0.6 * fract(zufall * 31.0));
      hell *= (1.0 - raus) * (1.0 - raus);
      hell += sortiert * (wichtig * 0.55 - (1.0 - wichtig) * 0.22);
      hell *= smoothstep(0.0, 0.03, p) * (1.0 - smoothstep(0.97, 1.0, p) * 0.7);
      groesse = mix(0.05, 0.085, smoothstep(0.3, 0.9, t)) * (0.75 + 0.6 * fract(zufall * 57.0));
      schein = mix(0.012, 0.03, smoothstep(0.45, 0.9, t));
      fokus = t;
    } else if (teil < 1.5) {
      // ── Wand ───────────────────────────────────────────────────
      float t = zusatz;
      ort.xz = dreh(uZeit * 0.06) * position.xz * trichterRadius(t) * 1.03;
      ort.y = hoeheBei(t);
      float puls = exp(-abs(fract(t * 1.4 - uZeit * 0.22 + floor(zufall * 3.0) * 0.33) - 0.5) * 16.0);
      hell = 0.15 + puls * 0.42;
      groesse = 0.042;
      schein = 0.006;
      fokus = t;
    } else if (teil < 2.5) {
      // ── Ringe ──────────────────────────────────────────────────
      float t = zusatz;
      float an = 1.0 - smoothstep(0.0, 0.7, abs(uStufe - t * 4.0));
      float lage = position.y;                     // 0..2: drei Linien je Ring
      float stoss = exp(-uSeit * 1.7) * an;
      float rad = trichterRadius(t) * (1.07 + lage * 0.022) + lage * 0.035;
      rad *= 1.0 + stoss * 0.3 * step(0.5, lage) * lage;
      ort.xz = dreh(uZeit * (0.1 + an * 0.25) * (lage > 0.5 ? -1.0 : 1.0)) * position.xz * rad;
      ort.y = hoeheBei(t) + lage * 0.05;
      float lauf = pow(max(0.0, 0.5 + 0.5 * cos(atan(position.z, position.x) * 2.0 - uZeit * 2.2)), 6.0);
      hell = 0.22 + an * (0.5 + lauf * 0.6) + stoss * 0.45;
      hell *= 1.0 - 0.6 * step(0.9, t);            // der engste Ring liegt fast auf der Kante
      farbe = mix(BERNSTEIN, HELL, an * 0.75);
      groesse = 0.05 + an * 0.035;
      schein = 0.008 + an * (0.008 + lauf * 0.02) + stoss * 0.014;
      fokus = t;
    } else if (teil < 3.5) {
      // ── Angriffsfläche mit Radar ───────────────────────────────
      ort.y = 6.0 + position.y;
      float weit = length(position.xz);
      float w = atan(position.z, position.x);
      float hinter = mod(uZeit * 1.15 - w, 6.2832);
      radar = exp(-hinter * 1.5) * nahe(0.0);
      float gefunden = step(0.86, fract(zufall * 0.37 + floor(weit * 1.1) * 0.61 + floor(w * 4.0) * 0.173));
      hell = 0.3 + smoothstep(0.2, 1.6, position.y) * 0.4 + radar * (0.75 + gefunden * 0.8);
      hell *= 1.0 - smoothstep(9.2, 11.7, weit) * 0.85;
      farbe = mix(farbe, HELL, clamp(radar * 1.2, 0.0, 1.0));
      ort.y += radar * gefunden * 0.45;
      groesse = 0.05 + radar * 0.03;
      schein = 0.006 + radar * 0.02;
      fokus = 0.0;
    } else if (teil < 4.5) {
      // ── Zwölf Prüfschranken ────────────────────────────────────
      float da = nahe(3.0);
      float t = 0.55 + zusatz * 0.0262;
      float takt = mod(uZeit * 5.2, 17.0);         // eine nach der anderen, dann Pause
      float an = exp(-abs(takt - zusatz) * 1.5);
      float zu = smoothstep(0.0, 1.0, clamp(uSeit * 1.8 - zusatz * 0.11, 0.0, 1.0));
      ort.xz = dreh((mod(zusatz, 2.0) * 2.0 - 1.0) * uZeit * 0.4) * position.xz * (trichterRadius(t) * 1.28 + 0.22 + (1.0 - zu) * 3.0);
      ort.y = hoeheBei(t);
      hell = da * zu * (0.42 + an * 1.1);
      farbe = mix(BERNSTEIN, HELL, an);
      groesse = 0.045 + an * 0.03;
      schein = 0.006 + an * 0.018;
      fokus = 0.75;
    } else {
      // ── Siegel ─────────────────────────────────────────────────
      float da = smoothstep(zufall * 0.55, zufall * 0.55 + 0.45, uSiegel);
      vec2 bild = position.xy * 1.12;
      vec3 ziel = vec3(bild.x * cos(uGier) + position.z * sin(uGier), ${SIEGEL_Y.toFixed(1)} + bild.y, -bild.x * sin(uGier) + position.z * cos(uGier));
      float w = zufall * 60.0 + uZeit * 2.0;
      vec3 her = vec3(cos(w) * (0.7 + zufall * 2.4), -5.6 - zufall * 2.0, sin(w) * (0.7 + zufall * 2.4));
      ort = mix(her, ziel, da);
      float glanz = exp(-abs(position.x + position.y * 0.6 - (mod(uZeit, 4.2) * 2.6 - 4.0)) * 3.2);
      hell = da * (0.62 + glanz * 0.7);
      farbe = mix(BERNSTEIN, HELL, clamp(zusatz * 0.55 + glanz, 0.0, 1.0));
      groesse = 0.055 + 0.008 * zusatz;
      schein = 0.007 + glanz * 0.009;
      fokus = 1.0;
    }

    // Einschläge der Angriffe laufen als rote Wellen über den Trichter
    float rot = 0.0;
    if (teil < 2.5) {
      for (int i = 0; i < ${ANGREIFER}; i++) {
        float alter = uTreffer[i].w;
        if (alter < 0.0) continue;
        float d = distance(ort, uTreffer[i].xyz);
        float front = d - alter * 5.5;
        rot += (exp(-front * front * 3.0) + exp(-d * 1.6) * 1.4) * exp(-alter * 2.3);
      }
      rot = min(rot, 1.3);
      ort.xz *= 1.0 + rot * 0.05;
    }
    farbe = mix(farbe, ROT, clamp(rot, 0.0, 1.0));

    // Scheinwerfer: die aktive Stufe strahlt, der Rest tritt zurück
    float abstand = (fokus - uStufe * 0.25) * 3.6;
    hell *= 0.34 + 0.85 * exp(-abstand * abstand);
    hell += rot * 0.75;
    // Beheben: eine helle Welle läuft nach oben durch den ganzen Trichter
    float welle = (ort.y + 8.0 - uSeit * 7.0) * 0.55; // Quadrat von Hand: pow() mit negativer Basis ist undefiniert
    float heil = nahe(4.0) * exp(-welle * welle) * step(teil, 3.5);
    farbe = mix(farbe, HELL, clamp(heil, 0.0, 1.0));
    hell += heil * 0.7;

    // Aufbau: Punkte sinken aus einer weiten Wolke an ihren Platz
    float bau = clamp(uBau * 1.7 - zufall * 0.7, 0.0, 1.0);
    bau = 1.0 - pow(1.0 - bau, 3.0);
    vec3 wolke = vec3(ort.x * 1.9, ort.y + 5.0 + zufall * 7.0, ort.z * 1.9);
    ort = mix(wolke, ort, bau);
    hell *= bau;

    vec4 sicht = modelViewMatrix * vec4(ort, 1.0);
    // Tiefe: die Rückseite liegt im Schatten, sonst wirkt der Trichter flach
    float mitte = -(modelViewMatrix * vec4(0.0, ort.y, 0.0, 1.0)).z;
    hell *= mix(1.15, 0.42, smoothstep(-5.0, 5.0, -sicht.z - mitte));

    if (uHof > 0.5) {
      groesse *= 8.0;
      hell *= schein * (1.0 + rot * 2.0);
    }
    gl_Position = projectionMatrix * sicht;
    float px = groesse * (1.0 + rot * 0.4) * uPixel / max(1.0, -sicht.z);
    float mindest = max(px, 1.3);
    gl_PointSize = min(mindest, 90.0);
    if (hell < 0.004 || -sicht.z < 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vFarbe = vec4(farbe, clamp(hell, 0.0, 1.35) * min(1.0, 0.35 + 0.65 * px / mindest));
  }
`;

// Angriffsbahnen: Kometen von außen auf den Ring "Angreifen"
export const KOMET_VERTEX = /* glsl */ `
  attribute vec2 aLauf;      // x = 0..1 entlang der Bahn, y = Nummer
  uniform vec3 uVon[${ANGREIFER}];
  uniform vec4 uNach[${ANGREIFER}]; // w = Kopfposition, >1: Schweif läuft nach
  uniform float uPixel;
  uniform float uKraft;
  varying vec4 vFarbe;
  void main() {
    vec3 von = vec3(0.0);
    vec4 nach = vec4(0.0);
    for (int i = 0; i < ${ANGREIFER}; i++) if (abs(float(i) - aLauf.y) < 0.5) { von = uVon[i]; nach = uNach[i]; }
    vec3 scheitel = mix(von, nach.xyz, 0.5) + vec3(0.0, 2.4, 0.0);
    float t = aLauf.x;
    vec3 p = mix(mix(von, scheitel, t), mix(scheitel, nach.xyz, t), t);
    float roh = nach.w - t;
    float hinter = max(roh, 0.0);
    vec4 sicht = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * sicht;
    if (roh < 0.0 || uKraft < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = clamp((0.05 + 0.2 * exp(-hinter * 22.0)) * uPixel / max(1.0, -sicht.z), 1.5, 40.0);
    vFarbe = vec4(mix(vec3(0.945, 0.28, 0.30), vec3(1.0, 0.86, 0.80), exp(-hinter * 20.0)), exp(-hinter * 5.0) * uKraft);
  }
`;
