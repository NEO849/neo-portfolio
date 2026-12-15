// ═══════════════════════════════════════════════════════════════════
// VIEW: Nutzen-Rechner — "Was bringt Ihnen eine Prüfung?"
// Der Kunde wählt Branche und kreuzt an, was er einsetzt. Ergebnis:
// passendes Paket, Preis (inkl. laufender Einführungsaktion) und das
// Verhältnis zum durchschnittlichen Schaden eines Datenlecks seiner
// Branche (IBM 2026). Keine erfundenen Wahrscheinlichkeiten.
// ═══════════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BRANCHEN, MERKMALE, type MerkmalId } from "../../models/nutzenDaten";
import { EINFUEHRUNG, PAKETE, SCHADEN_QUELLE } from "../../models/angebotDaten";
import { anteilAmSchaden, empfehlePaket } from "../../hilfsmittel/empfehlung";
import { aktionLaeuft, euro, euroKompakt, rabattPreis } from "../../hilfsmittel/preise";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { KURVEN } from "../../bewegung/varianten";
import { protokollFuer } from "../../dienste/protokoll";

const log = protokollFuer("nutzen-rechner");

export default function NutzenRechnerView() {
  const [brancheId, setBrancheId] = useState(BRANCHEN[0].id);
  const [antworten, setAntworten] = useState<Set<MerkmalId>>(() => new Set(["webApp", "kundendaten"]));

  const branche = BRANCHEN.find((eintrag) => eintrag.id === brancheId) ?? BRANCHEN[0];
  const empfehlung = useMemo(() => empfehlePaket(antworten), [antworten]);
  const paket = PAKETE.find((eintrag) => eintrag.id === empfehlung.paketId) ?? null;
  const aktion = useMemo(() => aktionLaeuft(new Date(), EINFUEHRUNG.startDatum, EINFUEHRUNG.endDatum), []);
  const preis = paket ? (aktion ? rabattPreis(paket.listenpreis, EINFUEHRUNG.rabattProzent) : paket.listenpreis) : 0;
  const anteil = paket ? anteilAmSchaden(preis, branche.schadenEuro) : 0;
  const faktor = paket ? Math.round(branche.schadenEuro / preis) : 0;

  const umschalten = (id: MerkmalId) => {
    setAntworten((vorher) => {
      const neu = new Set(vorher);
      if (neu.has(id)) neu.delete(id); else neu.add(id);
      log.fein("Merkmal umgeschaltet", { id, aktiv: neu.has(id) });
      return neu;
    });
  };

  return (
    <section id="rechner" className="py-20 px-6 max-w-6xl mx-auto">
      <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-10 items-end">
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="Was passt zu Ihnen?" />
        <p className="text-white/60 leading-relaxed max-w-xl">
          Zwei Fragen, eine ehrliche Empfehlung. Sie sehen sofort, welches Paket passt und was es im Verhältnis zu einem
          echten Vorfall kostet.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Eingaben */}
        <div className="border border-white/[0.08] bg-grund-900/60 rounded-lg p-6 md:p-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45 mb-3">1 · Ihre Branche</p>
          <div className="grid sm:grid-cols-2 gap-2 mb-8">
            {BRANCHEN.map((eintrag) => {
              const aktivGewaehlt = eintrag.id === brancheId;
              return (
                <button
                  key={eintrag.id}
                  type="button"
                  aria-pressed={aktivGewaehlt}
                  onClick={() => setBrancheId(eintrag.id)}
                  className={`text-left px-3.5 py-3 rounded-md border text-sm min-h-[48px] transition-colors ${aktivGewaehlt ? "border-akzent-400/70 bg-akzent-400/[0.1] text-white" : "border-white/[0.08] text-white/70 hover:border-white/20"}`}
                >
                  {eintrag.name}
                </button>
              );
            })}
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45 mb-3">2 · Was trifft auf Sie zu?</p>
          <ul className="space-y-2">
            {MERKMALE.map((merkmal) => {
              const an = antworten.has(merkmal.id);
              return (
                <li key={merkmal.id}>
                  <label className={`flex items-start gap-3 px-3.5 py-3 rounded-md border cursor-pointer transition-colors min-h-[48px] ${an ? "border-akzent-400/50 bg-akzent-400/[0.06]" : "border-white/[0.08] hover:border-white/20"}`}>
                    <input type="checkbox" checked={an} onChange={() => umschalten(merkmal.id)} className="sr-only" />
                    <span aria-hidden className={`mt-0.5 w-4 h-4 flex-shrink-0 border grid place-items-center ${an ? "bg-akzent-400 border-akzent-400" : "border-white/30"}`}>
                      {an && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0d0c0b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
                    </span>
                    <span className="text-sm text-white/80 leading-snug">{merkmal.frage}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Ergebnis */}
        <div className="relative rahmen-strahl border border-akzent-500/35 bg-[linear-gradient(160deg,rgba(201,139,60,0.09),rgba(13,12,11,0.4)_60%)] rounded-lg p-6 md:p-8 flex flex-col" aria-live="polite">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-300/90 mb-3">Empfehlung</p>
          {paket ? (
            <motion.div key={paket.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: KURVEN.expressiv }}>
              <h3 className="font-display font-bold text-white text-2xl mb-2">{paket.name}</h3>
              <p className="text-sm text-white/65 leading-relaxed mb-6">{empfehlung.begruendung}</p>

              <div className="flex items-baseline gap-3 mb-8 flex-wrap">
                <span className="text-xs text-white/50">ab</span>
                <span className="font-display font-extrabold text-white text-4xl tabular-nums tracking-[-0.03em]">{euro(preis)}</span>
                {aktion && <span className="text-sm text-white/40 line-through">{euro(paket.listenpreis)}</span>}
                <span className="text-xs text-white/45">netto</span>
              </div>

              {/* Größenvergleich: Prüfung vs. durchschnittlicher Vorfall */}
              <div className="space-y-3 mb-3">
                <div>
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-white/60">Durchschnittlicher Schaden je Datenleck</span><span className="font-mono text-white/80">{euroKompakt(branche.schadenEuro)}</span></div>
                  <div className="h-3 rounded-sm bg-signal-rot/70" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-white/60">Ihre Prüfung</span><span className="font-mono text-akzent-300">{euro(preis)}</span></div>
                  <div className="h-3 rounded-sm bg-white/[0.05] overflow-hidden">
                    <motion.div className="h-full bg-akzent-400 origin-left" style={{ width: `${Math.max(anteil, 0.4)}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, ease: KURVEN.expressiv }} />
                  </div>
                </div>
              </div>
              <p className="text-sm text-white/80 leading-relaxed mb-1">
                Die Prüfung kostet <span className="text-akzent-300 font-semibold">{anteil.toLocaleString("de-DE")} %</span> eines durchschnittlichen Vorfalls, also rund ein {faktor.toLocaleString("de-DE")}-stel.
              </p>
              <p className="text-[11px] text-white/40 mb-7">
                Quelle Schaden: {SCHADEN_QUELLE.quelle}, Werte für Deutschland. Durchschnittswerte, kein Versprechen für den Einzelfall.
              </p>
            </motion.div>
          ) : (
            <p className="text-white/60 leading-relaxed mb-6">{empfehlung.begruendung}</p>
          )}
          <Link to="/kontakt" className="mt-auto inline-flex justify-center items-center px-5 py-3 rounded-md bg-akzent-400 text-grund-950 font-semibold text-sm hover:bg-akzent-300 transition-colors min-h-[44px]">
            Kostenloses Erstgespräch
          </Link>
        </div>
      </div>
    </section>
  );
}
