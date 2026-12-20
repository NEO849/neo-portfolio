// ═══════════════════════════════════════════════════════════════════
// SEITE: HeimatSeite, Route: /
// Willkommens-Bildschirm: Signatur-Animation → Über die Schulter →
// Live-Feed → Leistungen → Grundsätze → Belege → Ansprechpartner.
// Preise, Pipeline und Rechner bleiben ausschließlich auf /ihr-nutzen.
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";
import HeimatHeroView from "../views/heimat/HeimatHeroView";
import UeberDieSchulterView from "../views/heimat/UeberDieSchulterView";
import LiveFeedView from "../views/heimat/LiveFeedView";
import LeistungenView from "../views/LeistungenView";
import GrundsaetzeView from "../views/firma/GrundsaetzeView";
import BelegeView from "../views/firma/BelegeView";
import AnsprechpartnerView from "../views/firma/AnsprechpartnerView";

export default function HeimatSeite() {
  return (
    <>
      <SeitenMeta
        titel="FREE DATA Solutions - Cybersecurity aus der Metropolregion Nürnberg"
        beschreibung="Lokale, spezialisierte IT-Sicherheit aus der Metropolregion Nürnberg: Penetrationstests, die Sie live begleiten, dazu ein aktuelles Lagebild zu Angriffen, Schwachstellen und KI-Entwicklungen."
        pfad="/"
      />
      <motion.div variants={SEITEN_EINGANG} initial="versteckt" animate="sichtbar" exit="verlassen">
        <HeimatHeroView />
        <UeberDieSchulterView />
        <LiveFeedView />
        <LeistungenView />
        <GrundsaetzeView />
        <BelegeView />
        <AnsprechpartnerView />
      </motion.div>
    </>
  );
}
