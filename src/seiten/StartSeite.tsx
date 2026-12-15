// ═══════════════════════════════════════════════════════════════════
// SEITE: StartSeite, Route: /
// Firmenauftritt: Hero (Live-Karte) → Leistungen → Ablauf → Belege →
// Grundsätze → Ansprechpartner + Aufruf. Reihenfolge aus der Recherche
// zu konvertierenden Security-Anbieterseiten (Dez. 2026).
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";
import FirmaHeroView from "../views/firma/FirmaHeroView";
import LeistungenView from "../views/LeistungenView";
import AblaufView from "../views/firma/AblaufView";
import PipelineView from "../views/firma/PipelineView";
import MehrwertView from "../views/firma/MehrwertView";
import PreiseView from "../views/firma/PreiseView";
import BelegeView from "../views/firma/BelegeView";
import GrundsaetzeView from "../views/firma/GrundsaetzeView";
import AnsprechpartnerView from "../views/firma/AnsprechpartnerView";

export default function StartSeite() {
  return (
    <>
      <SeitenMeta
        titel="Penetrationstests, KI-Sicherheit & sichere Automation aus Nürnberg"
        beschreibung="FREE DATA Solutions prüft Web-Anwendungen, APIs und KI-Systeme mit dem Blick des Angreifers. Festpreis nach Scoping, schriftliche Freigabe, Bericht mit Behebung und Nachtest. Inhabergeführt aus Nürnberg."
        pfad="/"
      />
      <motion.div
        variants={SEITEN_EINGANG}
        initial="versteckt"
        animate="sichtbar"
        exit="verlassen"
      >
        <FirmaHeroView />
        <LeistungenView />
        <PipelineView />
        <MehrwertView mitRechnerLink />
        <AblaufView />
        <PreiseView />
        <BelegeView />
        <GrundsaetzeView />
        <AnsprechpartnerView />
      </motion.div>
    </>
  );
}
