// ═══════════════════════════════════════════════════════════════════
// VIEW: Pipeline — interaktive Demo "So wird gefunden"
//
// Links ein Trichter: aus Tausenden Einstiegspunkten werden wenige echte
// Befunde. Rechts die gewählte Stufe in zwei Sprachen: was technisch
// passiert und was es dem Kunden bringt. Darunter ein Demo-Protokoll an
// einem ERFUNDENEN Ziel (klar gekennzeichnet).
//
// Bedienung: Stufen anklicken oder "Demo abspielen" (läuft automatisch
// durch). Bei reduzierter Bewegung kein Autoplay, Texte sofort sichtbar.
// ═══════════════════════════════════════════════════════════════════

import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PIPELINE } from "../../models/angebotDaten";
import { DEMO_EREIGNISSE, DEMO_ZIEL } from "../../models/nutzenDaten";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { useMedienAbfrage } from "../../bewegung/hooks/useMedienAbfrage";
import { KURVEN } from "../../bewegung/varianten";
import { protokollFuer } from "../../dienste/protokoll";

// three.js bleibt ein eigener Chunk — nur auf Desktop + bei erlaubter Bewegung geladen.
const Trichter3D = lazy(() => import("../../bausteine/raum3d/Trichter3D"));
const BREITEN = PIPELINE.map((s) => s.breite);

const log = protokollFuer("pipeline-demo");
const STUFEN_TAKT_MS = 3600;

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
  const istDesktop = useMedienAbfrage("(min-width: 1024px)");
  // 3D-Trichter nur, wo er sinnvoll ist: Desktop + erlaubte Bewegung.
  // Sonst (mobil / reduced-motion / WebGL-Fehler) die bewährte 2D-Liste.
  const trichter3DAktiv = bewegungErlaubt && istDesktop;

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

  const demoStarten = () => {
    setAktiv(0);
    setLaeuft(bewegungErlaubt);
    log.info("Demo gestartet", { animiert: bewegungErlaubt });
  };

  const stufe = PIPELINE[aktiv];

  // Bewährte 2D-Trichter-Liste: Fallback für mobil / reduced-motion / WebGL-Fehler.
  const trichter2D = (
    <ol className="flex flex-col items-center gap-2 flex-1 justify-center" aria-label="Stufen der Prüf-Pipeline">
      {PIPELINE.map((eintrag, index) => {
        const istAktiv = index === aktiv;
        const erledigt = index < aktiv;
        return (
          <li key={eintrag.titel} className="w-full flex justify-center">
            <button
              type="button"
              onClick={() => { setLaeuft(false); setAktiv(index); }}
              aria-current={istAktiv ? "step" : undefined}
              style={{ width: `${(0.56 + eintrag.breite * 0.44) * 100}%` }}
              className={[
                "relative overflow-hidden rounded-md border px-3 py-3 text-left transition-colors duration-300 min-h-[52px]",
                istAktiv ? "border-akzent-400/70 bg-akzent-400/[0.12]" : erledigt ? "border-akzent-500/25 bg-akzent-500/[0.05]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/20",
              ].join(" ")}
            >
              {/* Datenstrom: wandernde Lichtkante in der aktiven Stufe */}
              {istAktiv && bewegungErlaubt && <span aria-hidden className="datenstrom" />}
              <span className="relative flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={`font-mono text-[11px] ${istAktiv ? "text-akzent-300" : "text-white/40"}`}>{index + 1}</span>
                  <span className={`font-display font-semibold text-sm truncate ${istAktiv ? "text-white" : "text-white/75"}`}>{eintrag.titel}</span>
                </span>
                <span className="font-mono text-[11px] text-white/45 truncate hidden sm:inline">{eintrag.menge}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );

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

      <div className="grid lg:grid-cols-[1fr_1.15fr] gap-6 lg:gap-10 items-stretch">
        {/* ── Trichter ── */}
        <div className="border border-white/[0.08] bg-grund-900/60 rounded-lg p-5 md:p-7 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">Trichter</p>
            <button
              type="button"
              onClick={laeuft ? () => setLaeuft(false) : demoStarten}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border border-akzent-400/40 text-akzent-300 hover:bg-akzent-400/10 transition-colors min-h-[36px]"
            >
              <span aria-hidden className={`w-1.5 h-1.5 ${laeuft ? "bg-signal-gruen animate-pulse" : "bg-akzent-400"}`} />
              {laeuft ? "Demo anhalten" : "Demo abspielen"}
            </button>
          </div>

          {trichter3DAktiv ? (
            <div className="relative flex-1 min-h-[360px]">
              <Suspense fallback={null}>
                <Trichter3D
                  aktiv={aktiv}
                  breiten={BREITEN}
                  bewegt={bewegungErlaubt}
                  klassen="absolute inset-0"
                  fallback={null}
                />
              </Suspense>
              {/* Barrierefreie Stufen-Steuerung über dem Canvas, zugleich Legende.
                  Bleibt funktional, auch wenn WebGL ausfällt (Canvas dann leer). */}
              <ol
                className="absolute left-0 inset-y-0 z-10 flex flex-col justify-center gap-1.5 pr-2"
                aria-label="Stufen der Prüf-Pipeline"
              >
                {PIPELINE.map((eintrag, index) => {
                  const istAktiv = index === aktiv;
                  return (
                    <li key={eintrag.titel}>
                      <button
                        type="button"
                        onClick={() => { setLaeuft(false); setAktiv(index); }}
                        aria-current={istAktiv ? "step" : undefined}
                        className={[
                          "group flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors min-h-[34px] backdrop-blur-sm",
                          istAktiv ? "border-akzent-400/70 bg-grund-950/75" : "border-white/[0.06] bg-grund-950/40 hover:border-white/25",
                        ].join(" ")}
                      >
                        <span className={`font-mono text-[11px] ${istAktiv ? "text-akzent-300" : "text-white/40"}`}>{index + 1}</span>
                        <span className={`font-display font-semibold text-[13px] ${istAktiv ? "text-white" : "text-white/70"}`}>{eintrag.titel}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            trichter2D
          )}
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
              className="p-6 md:p-8 flex-1"
            >
              <p className="font-mono text-xs text-akzent-400 mb-2">Stufe {aktiv + 1} von {PIPELINE.length} · {stufe.menge}</p>
              <h3 className="font-display font-bold text-white text-xl md:text-2xl mb-5">{stufe.titel}</h3>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45 mb-2">Was passiert</p>
                  <p className="text-sm text-white/70 leading-relaxed">{stufe.technik}</p>
                </div>
                <div className="sm:border-l sm:border-akzent-500/30 sm:pl-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300/90 mb-2">Was Sie davon haben</p>
                  <p className="text-sm text-white/90 leading-relaxed">{stufe.fuerSie}</p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Demo-Protokoll: erfundenes Ziel, deutlich gekennzeichnet */}
          <div className="border-t border-white/[0.08] bg-grund-950/80 px-5 py-4 font-mono text-[12px] leading-relaxed min-h-[132px]">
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
