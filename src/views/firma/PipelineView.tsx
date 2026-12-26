// ═══════════════════════════════════════════════════════════════════
// VIEW: Pipeline — interaktive Demo "So wird gefunden"
//
// Links ein Trichter: aus Tausenden Einstiegspunkten werden wenige echte
// Befunde. Rechts die gewählte Stufe in zwei Sprachen: was technisch
// passiert und was es dem Kunden bringt. Darunter ein Demo-Protokoll an
// einem ERFUNDENEN Ziel (klar gekennzeichnet).
//
// Bedienung: Stufen anklicken oder "Demo abspielen". Kommt die Bühne zum
// ersten Mal ins Bild, läuft die Demo einmal von selbst durch. Bei reduzierter Bewegung kein Autoplay, Texte sofort sichtbar.
// ═══════════════════════════════════════════════════════════════════

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PIPELINE } from "../../models/angebotDaten";
import { DEMO_EREIGNISSE, DEMO_ZIEL } from "../../models/nutzenDaten";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { KURVEN } from "../../bewegung/varianten";
import { protokollFuer } from "../../dienste/protokoll";

// three.js lädt erst mit dieser Bühne.
const Trichter3D = lazy(() => import("../../bausteine/raum3d/Trichter3D"));

// Trichterbreiten als stabile Modul-Konstante (für den gezeichneten Ersatz).
const BREITEN = PIPELINE.map((s) => s.breite);

const log = protokollFuer("pipeline-demo");
const STUFEN_TAKT_MS = 5200;

interface Eigenschaften {
  /** Überschrift ausblenden, wenn die Seite selbst schon einen Titel hat. */
  ohneTitel?: boolean;
  /** Weniger Abstand oben, wenn der Abschnitt direkt unter dem Hero steht. */
  obenKompakt?: boolean;
}

export default function PipelineView({ ohneTitel = false, obenKompakt = false }: Eigenschaften) {
  const [aktiv, setAktiv] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  const bewegungErlaubt = useBewegungErlaubt();

  // Autoplay: eine Stufe pro Takt, am Ende stoppen (kein Endlos-Karussell).
  useEffect(() => {
    if (!laeuft) return;
    const zeitgeber = window.setInterval(() => {
      setAktiv((vorher) => {
        if (vorher >= PIPELINE.length - 1) {
          setLaeuft(false);
          log.info("Demo-Durchlauf beendet");
          return vorher;
        }
        return vorher + 1;
      });
    }, STUFEN_TAKT_MS);
    return () => window.clearInterval(zeitgeber);
  }, [laeuft]);

  // Einmaliger Start beim ersten Anblick; wer vorher klickt, behält die Kontrolle.
  // Aus dem Bild gescrollt hält die Demo an, sonst springt der Text darunter.
  const buehne = useRef<HTMLDivElement>(null);
  const beruehrt = useRef(false);
  useEffect(() => {
    if (!bewegungErlaubt) setLaeuft(false);
    if (!bewegungErlaubt || !buehne.current) return;
    const sicht = new IntersectionObserver((e) => {
      const { isIntersecting, intersectionRatio } = e[e.length - 1];
      if (!isIntersecting) setLaeuft(false);
      else if (intersectionRatio >= 0.6 && !beruehrt.current) {
        beruehrt.current = true;
        setLaeuft(true);
      }
    }, { threshold: [0, 0.6] });
    sicht.observe(buehne.current);
    return () => sicht.disconnect();
  }, [bewegungErlaubt]);

  const demoStarten = () => {
    setAktiv(0);
    setLaeuft(bewegungErlaubt);
    log.info("Demo gestartet", { animiert: bewegungErlaubt });
  };

  const stufe = PIPELINE[aktiv];

  return (
    <section id="pipeline" className={`${obenKompakt ? "pt-4 pb-16 scroll-mt-24" : "py-20"} px-6 max-w-6xl mx-auto`}>
      {!ohneTitel && (
        <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-12 items-end">
          <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="So wird gefunden" />
          <p className="text-white/60 leading-relaxed max-w-xl">
            Eine selbst gebaute Prüf-Pipeline arbeitet sich in fünf Stufen von der gesamten Angriffsfläche bis zum
            bewiesenen Befund. Klicken Sie sich durch oder lassen Sie die Demo laufen.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6 items-stretch">
        {/* ── Trichter ── */}
        <div className="border border-white/[0.08] bg-grund-900/60 rounded-lg p-5 md:p-7 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">Trichter</p>
            <button
              type="button"
              onClick={() => { beruehrt.current = true; if (laeuft) setLaeuft(false); else demoStarten(); }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border border-akzent-400/40 text-akzent-300 hover:bg-akzent-400/10 transition-colors min-h-[36px]"
            >
              <span aria-hidden className={`w-1.5 h-1.5 ${laeuft ? "bg-signal-gruen animate-pulse" : "bg-akzent-400"}`} />
              {laeuft ? "Demo anhalten" : "Demo abspielen"}
            </button>
          </div>

          {/* Stufen-Schiene: Steuerung UND Legende (echtes DOM, barrierefrei) */}
          <ol className="grid grid-cols-5 gap-1.5 mb-4" aria-label="Stufen der Prüf-Pipeline">
            {PIPELINE.map((eintrag, index) => {
              const istAktiv = index === aktiv;
              const erledigt = index < aktiv;
              return (
                <li key={eintrag.titel} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => { beruehrt.current = true; setLaeuft(false); setAktiv(index); }}
                    aria-current={istAktiv ? "step" : undefined}
                    className={[
                      "w-full h-full flex flex-col items-center justify-center sm:items-start gap-0.5 rounded-md border px-2 py-2 text-left transition-colors min-h-[44px]",
                      istAktiv
                        ? "border-akzent-400/70 bg-akzent-400/[0.12]"
                        : erledigt
                          ? "border-akzent-500/25 bg-akzent-500/[0.05] hover:border-white/20"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20",
                    ].join(" ")}
                  >
                    <span className={`font-mono text-sm sm:text-[10px] ${istAktiv ? "text-akzent-300" : "text-white/40"}`}>{index + 1}</span>
                    <span className={`sr-only sm:not-sr-only font-display font-semibold text-[12px] leading-tight ${istAktiv ? "text-white" : "text-white/70"}`}>{eintrag.titel}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Bühne: Trichter aus Lichtpunkten (dekorativ) + Mengen-Label */}
          <div ref={buehne} className="relative flex-1 min-h-[400px] lg:min-h-[520px] -mx-5 md:-mx-7 bg-[radial-gradient(70%_60%_at_50%_42%,rgba(201,139,60,0.13),transparent_75%)]">
            <Suspense fallback={null}>
              <Trichter3D aktiv={aktiv} bewegt={bewegungErlaubt} breiten={BREITEN} />
            </Suspense>
            <div className="absolute left-5 md:left-7 bottom-3 pointer-events-none max-w-[62%]">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300 mb-1 sm:hidden">{stufe.titel}</p>
              <p
                className="font-display font-bold text-white text-base md:text-lg leading-tight"
                style={{ textShadow: "0 0 22px rgba(224,166,90,0.45)" }}
              >
                {stufe.menge}
              </p>
            </div>
          </div>

          {/* Chips: was die Stufe konkret bearbeitet — bewusst UNTER dem Trichter,
              rechtsbündig, NICHT im Trichter (Betreiber-Vorgabe). */}
          <ul
            className="mt-4 flex flex-wrap justify-end gap-1.5"
            aria-label={`Bearbeitet in Stufe ${aktiv + 1} (${stufe.titel})`}
          >
            {stufe.chips.map((chip) => (
              <li
                key={chip}
                className="font-mono text-[10px] px-2 py-1 rounded-full border border-akzent-400/25 bg-grund-950/60 text-white/70"
              >
                {chip}
              </li>
            ))}
          </ul>
        </div>

        {/* ── Erklärung der Stufe + Demo-Protokoll ── */}
        <div className="border border-white/[0.08] bg-grund-900/60 rounded-lg overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={aktiv}
              initial={bewegungErlaubt ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={bewegungErlaubt ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.35, ease: KURVEN.expressiv }}
              className="p-6 md:p-8 flex-1 lg:pt-16"
            >
              <p className="font-mono text-xs text-akzent-400 mb-2">Stufe {aktiv + 1} von {PIPELINE.length} · {stufe.menge}</p>
              <h3 className="font-display font-bold text-white text-xl md:text-2xl lg:text-3xl mb-5 lg:mb-8">{stufe.titel}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-5 lg:gap-7">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45 mb-2">Was passiert</p>
                  <p className="text-sm lg:text-base text-white/70 leading-relaxed">{stufe.technik}</p>
                </div>
                <div className="sm:border-l sm:border-akzent-500/30 sm:pl-5 lg:border-l-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300/90 mb-2">Was Sie davon haben</p>
                  <p className="text-sm lg:text-base text-white/90 leading-relaxed">{stufe.fuerSie}</p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Demo-Protokoll: erfundenes Ziel, deutlich gekennzeichnet */}
          <div className="border-t border-white/[0.08] bg-grund-950/80 px-5 py-4 font-mono text-[12px] leading-relaxed min-h-[132px] lg:min-h-[160px]">
            <p className="text-white/35 mb-2">demo@pipeline: ziel {DEMO_ZIEL} <span className="text-white/25">(erfundenes Beispiel)</span></p>
            <ul key={aktiv}>
              {DEMO_EREIGNISSE[aktiv].map((zeile, index) => (
                <motion.li
                  key={zeile}
                  initial={bewegungErlaubt ? { opacity: 0, x: -6 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: bewegungErlaubt ? 0.25 + index * 0.55 : 0, duration: 0.3 }}
                  className={zeile.includes("Hoch") || zeile.includes("Mittel") ? "text-akzent-300" : "text-white/65"}
                >
                  <span className="text-white/30 mr-2">›</span>{zeile}
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
