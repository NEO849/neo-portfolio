// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: FeedPunktwelt, bewegtes Vorschaubild für Meldungen ohne Foto
// Läuft nur, solange die Karte sichtbar ist, mit 30 Bildern je Sekunde.
// Bei reduzierter Bewegung steht ein einzelnes Bild. Rein dekorativ.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef } from "react";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import type { FeedRubrik } from "./feedTypen";
import { baueWelt, saatAus } from "./punktwelt";

const STANDBILD_ZEIT = 12.4;
const BILD_MS = 1000 / 30;

export function FeedPunktwelt({ rubrik, schluessel }: { rubrik: FeedRubrik; schluessel: string }) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const bewegt = useBewegungErlaubt();

  useEffect(() => {
    const cv = leinwand.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const saat = saatAus(schluessel);
    const male = baueWelt(rubrik, saat);
    let zeit = STANDBILD_ZEIT + (saat % 40);
    let bild = 0;
    let zuletzt = 0;
    let sichtbar = false;

    const zeichne = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      male(ctx, cv.width, cv.height, zeit);
    };
    const schleife = (jetzt: number) => {
      bild = requestAnimationFrame(schleife);
      const d = jetzt - zuletzt;
      if (d < BILD_MS - 4) return;
      zuletzt = jetzt;
      zeit += Math.min(d, 100) / 1000;
      zeichne();
    };
    const schalte = () => {
      cancelAnimationFrame(bild);
      if (!bewegt || !sichtbar || document.hidden) return;
      zuletzt = performance.now();
      bild = requestAnimationFrame(schleife);
    };
    const groesse = new ResizeObserver(() => {
      const dichte = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(cv.clientWidth * dichte));
      cv.height = Math.max(1, Math.round(cv.clientHeight * dichte));
      zeichne();
    });
    const sicht = new IntersectionObserver((e) => {
      sichtbar = e[e.length - 1].isIntersecting;
      schalte();
    });
    groesse.observe(cv);
    sicht.observe(cv);
    document.addEventListener("visibilitychange", schalte);
    return () => {
      cancelAnimationFrame(bild);
      groesse.disconnect();
      sicht.disconnect();
      document.removeEventListener("visibilitychange", schalte);
    };
  }, [bewegt, rubrik, schluessel]);

  return <canvas ref={leinwand} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
