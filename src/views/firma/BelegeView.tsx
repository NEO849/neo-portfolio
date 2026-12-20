// ═══════════════════════════════════════════════════════════════════
// VIEW: Belege, nachgewiesene Befunde in Zahlen
// Zahlen werden aus referenzenDaten BERECHNET (nie von Hand gepflegt).
// Ehrlich gekennzeichnet: Bug-Bounty/Wettbewerbe, keine Kundenprojekte.
// ═══════════════════════════════════════════════════════════════════

import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useInView } from "framer-motion";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { KURVEN } from "../../bewegung/varianten";
import { BELEG_HINWEIS, berechneBelege } from "../../models/firmaDaten";
import { SCHWERE_META, type Schwere } from "../../models/referenzenDaten";

/** Zählt beim ersten Sichtbarwerden von 0 auf den Zielwert hoch. */
function Hochzaehler({ ziel }: { ziel: number }) {
  const referenz = useRef<HTMLSpanElement | null>(null);
  const sichtbar = useInView(referenz, { once: true, margin: "-80px" });
  const bewegungErlaubt = useBewegungErlaubt();
  const [wert, setWert] = useState(bewegungErlaubt ? 0 : ziel);
  useEffect(() => {
    if (!sichtbar || !bewegungErlaubt) { setWert(ziel); return; }
    const steuerung = animate(0, ziel, { duration: 1.4, ease: KURVEN.expressiv, onUpdate: (zahl) => setWert(Math.round(zahl)) });
    return () => steuerung.stop();
  }, [sichtbar, bewegungErlaubt, ziel]);
  return <span ref={referenz}>{wert}</span>;
}

const REIHENFOLGE: Schwere[] = ["Kritisch", "Hoch", "Mittel", "Niedrig"];

export default function BelegeView() {
  const belege = berechneBelege();
  const maximum = Math.max(1, ...REIHENFOLGE.map((schwere) => belege.nachSchwere[schwere]));

  return (
    <section id="belege" className="py-[var(--abstand-sektion)] px-6">
      <div className="max-w-6xl mx-auto border border-white/[0.08] bg-grund-900/70 rounded-lg grid md:grid-cols-[1.1fr_1fr]">
        <div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-white/[0.08]">
          <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight mb-5" kinder="Belege statt Behauptungen" />
          <p className="text-white/60 leading-relaxed mb-8 max-w-md">{BELEG_HINWEIS}</p>
          <Link to="/referenzen" className="inline-flex items-center gap-2 text-sm font-semibold text-akzent-300 hover:text-akzent-200 transition-colors">
            Befunde und Beispiel-Bericht ansehen
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>

        <div className="p-8 md:p-12">
          <div className="flex items-baseline gap-4 mb-8">
            <span className="font-display font-extrabold text-6xl md:text-7xl text-white tabular-nums tracking-[-0.04em]"><Hochzaehler ziel={belege.gesamt} /></span>
            <span className="text-white/60 leading-snug">
              bestätigte Befunde,<br />davon {belege.hochOderKritisch} mit hohem Schweregrad
            </span>
          </div>
          <dl className="space-y-3">
            {REIHENFOLGE.map((schwere, index) => {
              const anzahl = belege.nachSchwere[schwere];
              return (
                <div key={schwere} className="grid grid-cols-[5.5rem_1fr_1.5rem] items-center gap-3">
                  <dt className="font-mono text-xs text-white/60">{schwere}</dt>
                  <div className="h-2 bg-white/[0.05] rounded-sm overflow-hidden">
                    <motion.div
                      className="h-full rounded-sm origin-left"
                      style={{ width: `${(anzahl / maximum) * 100}%`, backgroundColor: SCHWERE_META[schwere].hex, opacity: 0.85 }}
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, margin: "-60px" }}
                      transition={{ duration: 0.9, delay: 0.25 + index * 0.1, ease: KURVEN.expressiv }}
                    />
                  </div>
                  <dd className="font-mono text-xs text-white/80 tabular-nums text-right">{anzahl}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
