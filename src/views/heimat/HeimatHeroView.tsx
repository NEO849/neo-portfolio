// ═══════════════════════════════════════════════════════════════════
// VIEW: HeimatHero, Einstieg der neuen Startseite "Heimat"
// Vollflächige Signatur-Animation als Bühne (lazy, eigener Chunk), davor
// die Botschaft als echtes HTML (lesbar, SEO). Ohne JS/WebGL bleibt der
// dunkle Verlauf mit Text; die Animation ist rein dekorativ.
// ═══════════════════════════════════════════════════════════════════

import { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { KURVEN } from "../../bewegung/varianten";
import { GlanzTitel } from "../../bewegung/GlanzTitel";

// Die Signatur-Animation (three.js) lädt erst bei Bedarf.
const HeimatSignatur = lazy(() => import("../../bausteine/raum3d/HeimatSignatur"));

const einblenden = (verzoegerung: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: verzoegerung, ease: KURVEN.expressiv },
});

export default function HeimatHeroView() {
  return (
    <section id="heimat" className="relative min-h-[100svh] flex items-center overflow-hidden pt-20 pb-12">
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <Suspense fallback={null}>
          <HeimatSignatur klassen="absolute inset-0" />
        </Suspense>
        {/* Lesbarkeit: Text links stark abgedunkelt, die leuchtende Kuppel-Masse
            rechts (ab ~56 %) bleibt frei und präsent — KEIN Dunkel über dem Visual. */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,12,11,0.94)_0%,rgba(13,12,11,0.82)_32%,rgba(13,12,11,0.3)_56%,rgba(13,12,11,0)_74%)] max-md:bg-[linear-gradient(180deg,rgba(13,12,11,0.5)_0%,rgba(13,12,11,0.88)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-grund-950 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6">
        <div className="max-w-2xl">
          <motion.p {...einblenden(0.05)} className="inline-flex items-center gap-3 border border-akzent-400/30 bg-grund-950/50 px-3 py-1.5 font-mono text-[11px] md:text-xs uppercase tracking-[0.22em] text-akzent-400 mb-6">
            <span className="inline-block w-2 h-2 bg-akzent-400" />
            Metropolregion Nürnberg
          </motion.p>

          <GlanzTitel
            element="h1"
            sofort
            verzoegerung={0.1}
            glanzDauer={5.5}
            klassen="font-display font-extrabold text-[2.25rem] leading-[1.05] sm:text-5xl md:text-[3.5rem] tracking-[-0.035em] mb-4 max-w-[18ch]"
            kinder="Cybersecurity aus der Metropolregion Nürnberg"
          />

          <motion.p {...einblenden(0.2)} className="font-display text-lg md:text-xl text-akzent-300 mb-6">
            lokal, spezialisiert, Sicherheit zum Anfassen.
          </motion.p>

          <motion.p {...einblenden(0.28)} className="text-base md:text-lg text-white/70 leading-relaxed max-w-xl mb-9">
            Ich arbeite bei Ihnen im Büro, und Sie schauen mir über die Schulter: was ich tue und wie. Sehen Sie zu, wie wir in einem streng geregelten Rahmen realistische Angriffe fahren, so wie es ein Angreifer täte, der es auf Ihre Daten und auf Erpressung abgesehen hat.
          </motion.p>

          <motion.div {...einblenden(0.38)} className="flex flex-wrap items-center gap-3">
            <Link
              to="/ihr-nutzen"
              className="inline-flex items-center gap-2 px-6 py-3 bg-akzent-400 text-grund-950 font-semibold text-sm border border-akzent-300/40 hover:bg-akzent-300 transition-colors duration-200"
            >
              Leistung &amp; Preise
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link
              to="/kontakt"
              className="inline-flex items-center gap-2 px-6 py-3 border border-white/15 bg-grund-900/60 text-white/85 font-semibold text-sm hover:border-white/30 hover:text-white transition-colors duration-200"
            >
              Erstgespräch
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
