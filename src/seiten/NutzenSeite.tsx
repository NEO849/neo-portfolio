// ═══════════════════════════════════════════════════════════════════
// SEITE: NutzenSeite — Route: /ihr-nutzen (Navi: "Leistung & Preise")
// Kompakter Hero mit Aktions-Hinweis und Drei-Schritt-Leiste, dann direkt
// die Demo (Pipeline-Trichter), der Nutzen-Rechner, der Vergleich und die
// Preise. Kein leerer Raum oben: die Demo ist das Hero-Bild.
// ═══════════════════════════════════════════════════════════════════

import { useMemo } from "react";
import { motion } from "framer-motion";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";
import { GlanzTitel } from "../bewegung/GlanzTitel";
import { EINFUEHRUNG } from "../models/angebotDaten";
import { aktionLaeuft, deutschesDatum, restTage } from "../hilfsmittel/preise";
import PipelineView from "../views/firma/PipelineView";
import NutzenRechnerView from "../views/firma/NutzenRechnerView";
import MehrwertView from "../views/firma/MehrwertView";
import PreiseView from "../views/firma/PreiseView";

const SCHRITTE: ReadonlyArray<{ ziel: string; nr: string; titel: string }> = [
  { ziel: "#pipeline", nr: "01", titel: "Prüfung in Aktion" },
  { ziel: "#rechner", nr: "02", titel: "Was bringt es Ihnen" },
  { ziel: "#preise", nr: "03", titel: "Pakete und Preise" },
];

/** Sanftes Scrollen zu einem Abschnitt, mit Abstand für die sticky Kopfleiste. */
function scrolleZu(ereignis: React.MouseEvent<HTMLAnchorElement>, id: string) {
  const ziel = document.getElementById(id);
  if (!ziel) return; // kein preventDefault: der Anker-Sprung bleibt als Rückfall
  ereignis.preventDefault();
  const abstand = 84;
  const y = ziel.getBoundingClientRect().top + window.scrollY - abstand;
  const sanft = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: y, behavior: sanft ? "smooth" : "auto" });
}

export default function NutzenSeite() {
  const { aktion, tage } = useMemo(() => {
    const jetzt = new Date();
    return {
      aktion: aktionLaeuft(jetzt, EINFUEHRUNG.startDatum, EINFUEHRUNG.endDatum),
      tage: restTage(jetzt, EINFUEHRUNG.endDatum),
    };
  }, []);

  return (
    <>
      <SeitenMeta
        titel="Leistung & Preise"
        beschreibung="Sehen Sie live, wie ein Penetrationstest abläuft, welches Paket zu Ihnen passt und was es im Verhältnis zu einem Datenleck kostet. Pakete, Schweregrade, Einführungspreis."
        pfad="/ihr-nutzen"
      />
      <motion.div variants={SEITEN_EINGANG} initial="versteckt" animate="sichtbar" exit="verlassen" className="pt-24">
        {/* ── Kompakter Hero ── */}
        <header className="px-6 max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-14 items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-akzent-400 mb-5 flex items-center gap-3">
                <span aria-hidden className="w-2 h-2 bg-akzent-400" />Leistung &amp; Preise
              </p>
              <GlanzTitel
                element="h1"
                sofort
                klassen="font-display font-extrabold text-[2rem] leading-[1.06] sm:text-[2.6rem] md:text-5xl tracking-[-0.03em] mb-5 max-w-[20ch]"
                kinder="Sehen Sie, wie geprüft wird, und was es kostet."
              />
              <p className="text-white/65 leading-relaxed max-w-xl mb-7">
                Spielen Sie eine Prüfung an einem Beispiel durch, finden Sie das passende Paket und vergleichen Sie den
                Preis mit dem, was ein echter Vorfall kostet.
              </p>
              {/* Drei-Schritt-Leiste: Wegweiser durch die Seite */}
              <nav aria-label="Abschnitte dieser Seite" className="flex flex-wrap gap-2">
                {SCHRITTE.map((schritt) => (
                  <a
                    key={schritt.ziel}
                    href={schritt.ziel}
                    onClick={(e) => scrolleZu(e, schritt.ziel.slice(1))}
                    className="group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-md border border-white/[0.1] bg-grund-900/60 hover:border-akzent-400/50 transition-colors min-h-[44px]"
                  >
                    <span className="font-mono text-[11px] text-akzent-400">{schritt.nr}</span>
                    <span className="text-sm font-semibold text-white/80 group-hover:text-white">{schritt.titel}</span>
                  </a>
                ))}
              </nav>
            </div>

            {/* Rechte Karte: Aktions-Hinweis (oder Nutzen-Teaser) */}
            <div className="relative rahmen-strahl rounded-lg border border-akzent-500/35 bg-[linear-gradient(160deg,rgba(201,139,60,0.12),rgba(13,12,11,0.4)_62%)] p-6">
              {aktion ? (
                <>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300/90 mb-3">Einführungspreis</p>
                  <p className="font-display font-extrabold text-white text-4xl tracking-[-0.03em] mb-2">
                    {EINFUEHRUNG.rabattProzent}&thinsp;% Rabatt
                  </p>
                  <p className="text-sm text-white/70 leading-relaxed mb-5">
                    Auf alle Pakete, bis {deutschesDatum(EINFUEHRUNG.endDatum)}. Noch {tage} {tage === 1 ? "Tag" : "Tage"}.
                  </p>
                  <a href="#preise" onClick={(e) => scrolleZu(e, "preise")} className="inline-flex items-center gap-2 text-sm font-semibold text-akzent-200 hover:text-akzent-100 transition-colors">
                    Zu den Preisen
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </a>
                </>
              ) : (
                <>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300/90 mb-3">Verhältnis</p>
                  <p className="font-display font-extrabold text-white text-4xl tracking-[-0.03em] mb-2">rund 0,1&thinsp;%</p>
                  <p className="text-sm text-white/70 leading-relaxed mb-5">
                    So viel kostet eine Prüfung im Vergleich zu einem durchschnittlichen Datenleck. Rechnen Sie es selbst aus.
                  </p>
                  <a href="#rechner" onClick={(e) => scrolleZu(e, "rechner")} className="inline-flex items-center gap-2 text-sm font-semibold text-akzent-200 hover:text-akzent-100 transition-colors">
                    Zum Nutzen-Rechner
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </a>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="mt-14">
          <PipelineView obenKompakt />
        </div>
        <NutzenRechnerView />
        <MehrwertView />
        <PreiseView />
      </motion.div>
    </>
  );
}
