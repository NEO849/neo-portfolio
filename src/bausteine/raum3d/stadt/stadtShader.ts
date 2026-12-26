// ═══════════════════════════════════════════════════════════════════
// STADT-SHADER: Bewegung und Licht der Punktwolke, komplett auf der GPU
// Der Hauptprozessor setzt pro Bild nur wenige Zahlen (Uniforms), die
// Zehntausenden Punkte bewegt die Grafikkarte. Darum läuft das auch mobil.
// Mischung: vormultipliziert mit halber Deckung. Rein additives Licht würde
// bei vielen Punkten ausbrennen und Bernstein ins Grünliche kippen.
// ═══════════════════════════════════════════════════════════════════

const AUFBAU = /* glsl */ `
  uniform float uBau;
  // Fortschritt 0..1 an einem Ort: die Stadt wächst von der Burg nach außen.
  float bauAnteil(vec2 xz, float streuung) {
    float weg = length(xz - vec2(-1.0, -8.0)) / 34.0;
    float start = weg * 0.62 + streuung * 0.1;
    float t = clamp((uBau - start) / 0.3, 0.0, 1.0);
    return 1.0 - pow(1.0 - t, 4.0);
  }
`;

export const PUNKT_VERTEX = /* glsl */ `
  attribute vec2 aMerkmal; // x = Zufall, y = Art
  uniform float uZeit;
  uniform float uScroll;
  uniform float uPixel;
  uniform float uHof;      // 0 = Punkte, 1 = weicher Lichthof um die hellen Punkte
  uniform vec3 uLupe;      // xy = Ort des Zeigers auf dem Boden (x/z), z = Stärke
  uniform vec4 uTreffer;   // xyz = Einschlagsort, w = Sekunden seit Einschlag (<0: keiner)
  uniform float uHeilung;  // Sekunden seit dem Schließen der Lücke (<0: noch offen)
  varying vec4 vFarbe;
  ${AUFBAU}

  float welle(float abstand, float alter, float tempo) {
    if (alter < 0.0) return 0.0;
    float d = abstand - alter * tempo;
    return exp(-d * d * 1.6) * exp(-alter * 0.75);
  }

  void main() {
    float zufall = aMerkmal.x;
    float art = aMerkmal.y;
    float zufall2 = fract(zufall * 91.7);
    vec3 ziel = position;

    // Pegnitz: Punkte fließen als Datenstrom nach Westen
    float istFluss = step(2.5, art) * step(art, 3.5);
    if (istFluss > 0.5) {
      float x = mod(position.x + 24.0 - uZeit * (0.7 + zufall * 0.9), 48.0) - 24.0;
      ziel.z += (sin(x * 0.28 + 0.6) - sin(position.x * 0.28 + 0.6)) * 0.9;
      ziel.x = x;
    }

    // Aufbau: Punkte kommen als breiter Datenstrom geflogen und setzen sich
    float f = bauAnteil(ziel.xz, zufall);
    vec3 strom = vec3(
      ziel.x * 1.5 + (zufall - 0.5) * 26.0 + 5.0,
      6.0 + zufall2 * 9.0 + sin(ziel.x * 0.35 + zufall * 6.0) * 1.6,
      ziel.z * 0.7 + (zufall2 - 0.5) * 16.0
    );
    float wirbel = (1.0 - f) * 2.4;
    vec3 ort = mix(strom, ziel, f);
    ort.x += sin(uZeit * 0.9 + zufall * 40.0) * wirbel;
    ort.z += cos(uZeit * 0.8 + zufall2 * 40.0) * wirbel;

    // Scrollen: die Stadt löst sich nach oben in Lichtpunkte auf
    float loesen = smoothstep(zufall * 0.55, zufall * 0.55 + 0.5, uScroll);
    ort.y += loesen * (2.0 + zufall2 * 9.0);
    ort.x += loesen * sin(zufall * 40.0) * 2.0;

    // Licht-Ereignisse
    float zumTreffer = distance(ziel, uTreffer.xyz);
    float angriff = welle(zumTreffer, uTreffer.w, 6.5);
    float heil = welle(zumTreffer, uHeilung, 8.5);
    float offen = step(0.0, uTreffer.w) * (1.0 - smoothstep(0.0, 0.5, uHeilung));
    float wunde = offen * (1.0 - smoothstep(0.5, 1.9, zumTreffer));
    float puls = 0.72 + 0.28 * sin(uZeit * 7.0);
    float scan = exp(-abs(length(ziel.xz - vec2(-1.0, -8.0)) - mod(uZeit * 3.4, 46.0)) * 1.3);
    float lupe = uLupe.z * (1.0 - smoothstep(0.2, 3.0, distance(ziel.xz, uLupe.xy)));

    ort.y += (angriff * 0.34 + heil * 0.2 + lupe * 0.05) * f;

    // Grundfarbe und Helligkeit je Art
    vec3 farbe = vec3(0.79, 0.545, 0.235);
    float hell = 0.46;
    float groesse = 0.052;
    if (art > 0.5 && art < 1.5) { farbe = vec3(0.925, 0.70, 0.42); hell = 1.0; groesse = 0.062; }
    if (art > 1.5 && art < 2.5) {
      farbe = vec3(1.0, 0.89, 0.70);
      hell = 1.0 + 0.3 * sin(uZeit * (0.3 + zufall) + zufall * 50.0);
      groesse = 0.088;
    }
    if (istFluss > 0.5) { farbe = vec3(0.953, 0.886, 0.784); hell = 0.65 + 0.6 * zufall2; groesse = 0.055; }
    if (art > 3.5) { hell = 0.3; groesse = 0.045; }

    // Randabfall: das Umland verschwindet im Dunkeln
    float rand = length(ziel.xz / vec2(14.5, 9.6));
    hell *= 1.0 - smoothstep(1.0, 2.5, rand) * 0.95;

    farbe = mix(farbe, vec3(1.0, 0.90, 0.72), clamp(scan * 0.55 + lupe * 0.6 + heil, 0.0, 1.0));
    farbe = mix(farbe, vec3(1.0, 0.33, 0.33), clamp(angriff * 1.3 + wunde * puls * 1.2, 0.0, 1.0));
    hell += scan * 0.4 + lupe * 0.5 + angriff * 0.8 + heil * 0.8 + wunde * 0.6;
    // Im Anflug heller, damit der Aufbau als Lichtstrom liest
    hell = mix(0.55, hell, f) * (1.0 - loesen) * smoothstep(0.0, 0.08, uBau);

    // Lichthof: dieselben Punkte noch einmal groß und schwach. Ersetzt die
    // teure Bloom-Nachbearbeitung durch einen einzigen Zeichenaufruf.
    if (uHof > 0.5) {
      groesse *= 9.0;
      hell *= (art > 0.5 && art < 2.5) ? 0.06 : 0.015;
      farbe = mix(farbe, vec3(0.90, 0.60, 0.27), 0.7 * (1.0 - clamp(wunde + angriff + heil, 0.0, 1.0)));
      hell *= 1.0 + 2.2 * (wunde + heil + angriff);
    }

    vec4 sicht = modelViewMatrix * vec4(ort, 1.0);
    gl_Position = projectionMatrix * sicht;
    float px = groesse * (1.0 + 0.5 * (angriff + heil + wunde)) * uPixel / -sicht.z;
    // Unter 1,3 Pixel nicht kleiner werden, sondern schwächer: kein Flimmern
    float mindest = max(px, 1.3);
    gl_PointSize = mindest;
    vFarbe = vec4(farbe, clamp(hell, 0.0, 1.35) * min(1.0, 0.35 + 0.65 * px / mindest));
  }
`;

export const PUNKT_FRAGMENT = /* glsl */ `
  uniform float uHof;
  varying vec4 vFarbe;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.25, 1.0, d)) * vFarbe.a;
    if (a < 0.002) discard;
    // Der Hof ist reines Licht (Deckung 0), die Punkte decken zur Hälfte
    gl_FragColor = vec4(vFarbe.rgb * a, a * 0.55 * (1.0 - uHof));
  }
`;

// Dunkle Körper: verdecken, was hinter einem Haus liegt. Sie wachsen im
// gleichen Takt wie die Punkte und sinken beim Scrollen wieder ab.
export const VERDECK_VERTEX = /* glsl */ `
  uniform float uScroll;
  varying float vHoehe;
  varying float vDa;
  ${AUFBAU}
  void main() {
    vec3 p = position;
    float f = bauAnteil(p.xz, 1.0) * (1.0 - smoothstep(0.0, 0.45, uScroll));
    p.y = mix(-1.5, p.y, f);
    vHoehe = p.y;
    vDa = f;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
export const VERDECK_FRAGMENT = /* glsl */ `
  varying float vHoehe;
  varying float vDa;
  void main() {
    if (vDa < 0.94 || vHoehe < -0.3) discard;
    gl_FragColor = vec4(mix(vec3(0.047, 0.043, 0.039), vec3(0.105, 0.078, 0.047), clamp(vHoehe / 6.0, 0.0, 1.0)), 1.0);
  }
`;

// Angriffsbahn: Bogen aus Punkten mit hellem Kopf und auslaufendem Schweif
export const BAHN_VERTEX = /* glsl */ `
  attribute float aLauf; // 0..1 entlang der Bahn
  uniform vec3 uVon;
  uniform vec3 uNach;
  uniform float uKopf;   // Kopfposition, >1 = Schweif läuft nach
  uniform float uPixel;
  varying vec4 vFarbe;
  void main() {
    vec3 scheitel = mix(uVon, uNach, 0.55) + vec3(0.0, 5.5, 0.0);
    float t = aLauf;
    vec3 p = mix(mix(uVon, scheitel, t), mix(scheitel, uNach, t), t);
    float roh = uKopf - t;
    float hinter = max(roh, 0.0); // nie negativ, sonst explodiert exp() zu Riesenpunkten
    float a = step(0.0, roh) * exp(-hinter * 5.0);
    vec4 sicht = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * sicht;
    // Punkte vor dem Kopf gibt es noch nicht: ganz aus dem Bild nehmen
    if (roh < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = max(1.5, (0.07 + 0.2 * exp(-hinter * 26.0)) * uPixel / -sicht.z);
    vFarbe = vec4(mix(vec3(0.945, 0.30, 0.32), vec3(1.0, 0.86, 0.80), exp(-hinter * 22.0)), a);
  }
`;
