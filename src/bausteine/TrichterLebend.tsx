// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: TrichterLebend — der "lebende" Prüf-Trichter (2D-Canvas)
//
// EIN responsives Canvas für Desktop UND Handy (löst den alten Bruch aus
// 3D-Kegel auf Desktop + magere Rechteck-Liste auf Mobil). Zeigt pro Stufe,
// WAS gerade ausgeführt wird:
//   0 Erfassen     — Scan-Linie fährt über die breite Oberfläche
//   1 Priorisieren — Partikel teilen sich in heiß (wichtig) / kalt
//   2 Angreifen    — Angriffs-Strahlen aus der Mitte
//   3 Beweisen     — 12 Prüfschranken filtern auf wenige Befunde
//   4 Beheben      — ein versiegelter, glühender Befund + Haken
//
// Das Canvas ist rein dekorativ (aria-hidden). Steuerung, Stufen-Namen,
// Mengen-Label und Chips liegen als echtes DOM daneben (Barrierefreiheit).
//
// Bewegung: läuft nur bei erlaubter Bewegung als Animations-Schleife.
// Bei reduzierter Bewegung wird EIN ruhendes Standbild gezeichnet.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef } from "react";

interface Eigenschaften {
  /** Index der aktiven Stufe (0-basiert). */
  readonly aktiv: number;
  /** Ob Bewegung erlaubt ist (prefers-reduced-motion = false). */
  readonly bewegt: boolean;
  /** Trichterbreiten je Stufe, 0..1 (aus PIPELINE). Stabile Referenz erwartet. */
  readonly breiten: readonly number[];
  readonly klassen?: string;
}

// Hausfarben als rgb-Tripel (für rgba()-Interpolation im Canvas).
const AK = "224,166,90"; // akzent-400  #e0a65a
const RU = "106,96,84"; //  ruhe        #6a6054

interface Partikel {
  p: number; // Fortschritt 0..1 von oben nach unten
  ang: number; // Winkel für seitliche Streuung
  rf: number; // Radius-Faktor (wie weit außen)
  max: number; // Lebensdauer: bei wie viel Fortschritt es "stirbt" (meist früh)
  spd: number; // Fallgeschwindigkeit
  hot: boolean; // heiß/kalt (nur Stufe Priorisieren)
}

export default function TrichterLebend({ aktiv, bewegt, breiten, klassen = "" }: Eigenschaften) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const aktivRef = useRef(aktiv);
  const bewegtRef = useRef(bewegt);
  // Einzelbild neu zeichnen, wenn sich im Standbild-Modus die Stufe ändert.
  const standbildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    aktivRef.current = aktiv;
    if (!bewegtRef.current) standbildRef.current?.();
  }, [aktiv]);
  useEffect(() => {
    bewegtRef.current = bewegt;
  }, [bewegt]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return; // jsdom / kein 2D-Kontext → still nichts tun

    const BREITE = breiten.length >= 2 ? breiten : [1, 0.72, 0.46, 0.26, 0.14];
    const stufen = BREITE.length;
    const padY = 26;
    let W = 0;
    let H = 0;
    let DPR = 1;

    // Trichterbreite an vertikaler Position t (0 oben .. 1 unten), linear zwischen Ringen.
    const radiusBei = (t: number): number => {
      const seg = t * (stufen - 1);
      const i = Math.min(stufen - 2, Math.max(0, Math.floor(seg)));
      const f = seg - i;
      return BREITE[i] + (BREITE[i + 1] - BREITE[i]) * f;
    };

    let parts: Partikel[] = [];
    const spawn = (p: number): Partikel => ({
      p,
      ang: Math.random() * 6.2832,
      rf: 0.2 + Math.random() * 0.8,
      max: Math.max(0.08, Math.pow(Math.random(), 1.8)), // meiste "sterben" oben → wenige unten
      spd: 0.04 + Math.random() * 0.08,
      hot: Math.random() < 0.5,
    });
    const initParts = (): void => {
      const n = W < 640 ? 200 : 420; // Handy: weniger Partikel (Performance)
      parts = Array.from({ length: n }, () => spawn(Math.random()));
    };

    let sweep = 0;
    let t0 = performance.now();

    const zeichne = (now: number, statisch: boolean): void => {
      const S = aktivRef.current;
      const dt = statisch ? 0 : Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      if (!statisch) sweep = (sweep + dt * 0.5) % 1.4;

      const top = padY;
      const bot = H - padY;
      const cx = W / 2;
      const halfTop = W * 0.42;
      ctx.clearRect(0, 0, W, H);

      // ── Trichter-Kontur (zwei geschwungene Seiten) + sanfte Füllung ──
      ctx.beginPath();
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = top + (bot - top) * t;
        const r = halfTop * radiusBei(t);
        if (i) ctx.lineTo(cx - r, y);
        else ctx.moveTo(cx - r, y);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const y = top + (bot - top) * t;
        const r = halfTop * radiusBei(t);
        ctx.lineTo(cx + r, y);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, `rgba(${AK},0.05)`);
      g.addColorStop(1, `rgba(${AK},0.12)`);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(${AK},0.5)`;
      ctx.stroke();

      // ── Stufen-Ringe (Ellipsen); aktive glüht, erledigte amber, kommende grau ──
      for (let s = 0; s < stufen; s++) {
        const t = s / (stufen - 1);
        const y = top + (bot - top) * t;
        const r = halfTop * BREITE[s];
        const on = s === S;
        ctx.beginPath();
        ctx.ellipse(cx, y, r, r * 0.17, 0, 0, 6.2832);
        ctx.lineWidth = on ? 2.4 : 1;
        ctx.strokeStyle = on ? `rgba(${AK},0.95)` : s < S ? `rgba(${AK},0.3)` : `rgba(${RU},0.4)`;
        if (on) {
          ctx.shadowColor = `rgba(${AK},0.8)`;
          ctx.shadowBlur = 18;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Stufen-Nummer links neben der Oberkante
        ctx.fillStyle = on ? `rgba(${AK},1)` : `rgba(${RU},0.9)`;
        ctx.font = "11px ui-monospace, monospace";
        ctx.textAlign = "right";
        ctx.fillText(String(s + 1), cx - halfTop * BREITE[0] - 8, y + 4);
      }

      // ── Partikel: fallen; Dichte nimmt nach unten ab, wenige glühen als "Befund" ──
      for (const q of parts) {
        if (!statisch) {
          q.p += q.spd * dt;
          q.ang += dt * 0.3;
          if (q.p >= q.max) Object.assign(q, spawn(0));
        }
        const t = q.p;
        const y = top + (bot - top) * t;
        const r = halfTop * radiusBei(t) * q.rf;
        const x = cx + Math.cos(q.ang) * r;
        const befund = Math.max(0, (t - 0.55) / 0.45);
        let col: string;
        if (S === 1) {
          col = q.hot ? AK : RU; // Priorisieren: heiß/kalt getrennt
        } else {
          col = `${Math.round(95 + (224 - 95) * befund)},${Math.round(86 + (166 - 86) * befund)},${Math.round(72 + (90 - 72) * befund)}`;
        }
        const a = S === 1 && !q.hot ? 0.35 : 0.5 + befund * 0.5;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${col},${a})`;
        const sz = 1.1 + befund * 2.2;
        ctx.arc(x, y, sz, 0, 6.2832);
        if (befund > 0.6) {
          ctx.shadowColor = `rgba(${AK},0.9)`;
          ctx.shadowBlur = 10;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // ── Stufen-spezifische Overlays (zeigen, WAS ausgeführt wird) ──
      const ph = statisch ? 0.5 : sweep / 1.4; // 0..1 Phase

      if (S === 0) {
        // Erfassen: Scan-Linie fährt über den oberen, breiten Bereich — auf die Trichterwand geclippt.
        const ty = ph * 0.5; // nur obere Hälfte
        const sy = top + ty * (bot - top);
        const r = halfTop * radiusBei(ty);
        ctx.fillStyle = `rgba(${AK},0.10)`;
        ctx.fillRect(cx - r, sy - 6, r * 2, 12);
        ctx.strokeStyle = `rgba(${AK},0.55)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - r, sy);
        ctx.lineTo(cx + r, sy);
        ctx.stroke();
      } else if (S === 2) {
        // Angreifen: Strahlen aus der Mitte auf die Kandidaten.
        const yr = top + (bot - top) * 0.5;
        const rmax = halfTop * radiusBei(0.5);
        ctx.strokeStyle = `rgba(${AK},0.5)`;
        ctx.lineWidth = 1;
        for (let k = 0; k < 7; k++) {
          const p = (ph * 4 + k / 7) % 1;
          const ang = (k / 7) * 6.2832;
          const r = rmax * p;
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.moveTo(cx, yr);
          ctx.lineTo(cx + Math.cos(ang) * r, yr + Math.sin(ang) * r * 0.3);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (S === 3) {
        // Beweisen: 12 Prüfschranken als Gatter-Reihe; die meisten blockieren.
        const yr = top + (bot - top) * 0.72;
        const rr = halfTop * radiusBei(0.72);
        for (let k = 0; k < 12; k++) {
          const gx = cx - rr + ((k + 0.5) / 12) * rr * 2;
          const pass = k % 5 === 0;
          ctx.fillStyle = pass ? `rgba(${AK},0.9)` : `rgba(${RU},0.5)`;
          ctx.fillRect(gx - 1.2, yr - 10, 2.4, 20);
        }
      } else if (S === 4) {
        // Beheben: ein versiegelter, glühender Befund unten + Haken.
        const y = bot - 12;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${AK},0.95)`;
        ctx.shadowColor = `rgba(${AK},1)`;
        ctx.shadowBlur = statisch ? 18 : 18 + Math.sin(sweep * 4.5) * 8;
        ctx.arc(cx, y, 7, 0, 6.2832);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#0d0c0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 3, y);
        ctx.lineTo(cx - 0.5, y + 2.5);
        ctx.lineTo(cx + 3.5, y - 2.5);
        ctx.stroke();
      }
    };

    standbildRef.current = () => zeichne(performance.now(), true);

    const resize = (): void => {
      const rect = cv.getBoundingClientRect();
      DPR = Math.min(2, window.devicePixelRatio || 1);
      W = rect.width;
      H = rect.height;
      if (W <= 0 || H <= 0) return;
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      initParts();
      if (!bewegtRef.current) zeichne(performance.now(), true);
    };

    let raf = 0;
    const loop = (now: number): void => {
      zeichne(now, false);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();
    if (bewegtRef.current) {
      t0 = performance.now();
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      standbildRef.current = null;
    };
    // breiten ist eine stabile Modul-Konstante (PIPELINE.map in PipelineView);
    // aktiv/bewegt laufen bewusst über Refs, damit die Schleife nicht neu startet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breiten]);

  return <canvas ref={canvasRef} aria-hidden="true" className={klassen} />;
}
