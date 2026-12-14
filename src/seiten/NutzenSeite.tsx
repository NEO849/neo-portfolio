// ═══════════════════════════════════════════════════════════════════
// SEITE: NutzenSeite — Route: /ihr-nutzen
// Interaktive Kundenseite: was getan wird (Pipeline-Demo), was es bringt
// (Nutzen-Rechner, Vergleich) und was es kostet (Preise, Schweregrade).
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";
import { GlanzTitel } from "../bewegung/GlanzTitel";
import PipelineView from "../views/firma/PipelineView";
import NutzenRechnerView from "../views/firma/NutzenRechnerView";
import MehrwertView from "../views/firma/MehrwertView";
import PreiseView from "../views/firma/PreiseView";

export default function NutzenSeite() {
  return (
    <>
      <SeitenMeta
        titel="Ihr Nutzen: interaktiv erklärt"
        beschreibung="Sehen Sie live, wie ein Penetrationstest abläuft, welches Paket zu Ihnen passt und was es im Verhältnis zu einem Datenleck kostet. Preise, Schweregrade, Einführungsaktion."
        pfad="/ihr-nutzen"
      />
      <motion.div variants={SEITEN_EINGANG} initial="versteckt" animate="sichtbar" exit="verlassen" className="pt-28">
        <header className="px-6 max-w-6xl mx-auto mb-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-akzent-400 mb-5 flex items-center gap-3">
            <span aria-hidden className="w-2 h-2 bg-akzent-400" />Ihr Nutzen
          </p>
          <GlanzTitel
            element="h1"
            sofort
            klassen="font-display font-extrabold text-[2.1rem] leading-[1.06] sm:text-5xl tracking-[-0.03em] mb-5 max-w-[18ch]"
            kinder="Sehen Sie selbst, was eine Prüfung für Sie leistet."
          />
          <p className="text-white/65 leading-relaxed max-w-2xl">
            Spielen Sie eine Prüfung an einem Beispiel durch, finden Sie das passende Paket und vergleichen Sie den Preis
            mit dem, was ein echter Vorfall kostet.
          </p>
        </header>
        <PipelineView />
        <NutzenRechnerView />
        <MehrwertView />
        <PreiseView />
      </motion.div>
    </>
  );
}
