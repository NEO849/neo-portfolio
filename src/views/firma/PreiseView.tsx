// ═══════════════════════════════════════════════════════════════════
// VIEW: Preise — Pakete mit Einführungspreis, Erfolgsmodell, Schweregrade
//
// Recht: Einführungspreis nur mit Zeitraum (Start + Ende sichtbar),
// endet automatisch. Danach gelten die Listenpreise (siehe angebotDaten).
// Alle Preise netto zzgl. USt.
// ═══════════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { EINFUEHRUNG, ERFOLGSMODELL, PAKETE, SCHWEREGRADE, type SchwereStufe } from "../../models/angebotDaten";
import { aktionLaeuft, deutschesDatum, euro, rabattPreis, restTage } from "../../hilfsmittel/preise";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { KURVEN } from "../../bewegung/varianten";

type Modell = "festpreis" | "erfolg";

function Haken() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e0a65a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-1 flex-shrink-0">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

interface Eigenschaften {
  ohneTitel?: boolean;
}

export default function PreiseView({ ohneTitel = false }: Eigenschaften) {
  const [modell, setModell] = useState<Modell>("festpreis");
  const [gewaehlt, setGewaehlt] = useState<SchwereStufe>("Hoch");
  const bewegungErlaubt = useBewegungErlaubt();

  // Stichtag einmal pro Render-Zyklus der Seite bestimmen (lokale Zeit des Besuchers).
  const { aktion, tage } = useMemo(() => {
    const jetzt = new Date();
    return {
      aktion: aktionLaeuft(jetzt, EINFUEHRUNG.startDatum, EINFUEHRUNG.endDatum),
      tage: restTage(jetzt, EINFUEHRUNG.endDatum),
    };
  }, []);

  const schweregrad = SCHWEREGRADE.find((eintrag) => eintrag.stufe === gewaehlt) ?? SCHWEREGRADE[0];

  return (
    <section id="preise" className="py-20 px-6 max-w-6xl mx-auto">
      {!ohneTitel && (
        <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-10 items-end">
          <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="Preise" />
          <p className="text-white/60 leading-relaxed max-w-xl">
            Feste Pakete mit klarem Umfang. Nach dem kostenlosen Scoping erhalten Sie einen verbindlichen Festpreis.
            Oder Sie zahlen nur für das, was wirklich gefunden wird.
          </p>
        </div>
      )}

      {/* Einführungsaktion: Pflichtangaben Zeitraum + Bedingung sichtbar */}
      {aktion && (
        <div className="relative rahmen-strahl rounded-lg border border-akzent-500/35 bg-akzent-500/[0.06] px-5 py-4 mb-8 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
          <p className="font-display font-bold text-akzent-200 text-lg md:whitespace-nowrap">{EINFUEHRUNG.titel}: {EINFUEHRUNG.rabattProzent} % auf alle Pakete</p>
          <p className="text-sm text-white/65 leading-relaxed">
            {EINFUEHRUNG.grund} Gültig vom {deutschesDatum(EINFUEHRUNG.startDatum)} bis {deutschesDatum(EINFUEHRUNG.endDatum)}
            {" "}(noch {tage} {tage === 1 ? "Tag" : "Tage"}). Danach gelten die regulären Listenpreise. {EINFUEHRUNG.bedingung}
          </p>
        </div>
      )}

      {/* Modell-Umschalter */}
      <div role="tablist" aria-label="Abrechnungsmodell" className="inline-flex p-1 rounded-lg border border-white/[0.1] bg-grund-900 mb-8">
        {([["festpreis", "Festpreis-Pakete"], ["erfolg", "Erfolgsmodell"]] as const).map(([wert, beschriftung]) => (
          <button
            key={wert}
            role="tab"
            type="button"
            aria-selected={modell === wert}
            onClick={() => setModell(wert)}
            className={`relative px-4 py-2 rounded-md text-sm font-semibold min-h-[40px] transition-colors ${modell === wert ? "text-grund-950" : "text-white/70 hover:text-white"}`}
          >
            {modell === wert && (
              <motion.span layoutId="modell-hintergrund" className="absolute inset-0 rounded-md bg-akzent-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
            )}
            <span className="relative">{beschriftung}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {modell === "festpreis" ? (
          <motion.div
            key="festpreis"
            initial={bewegungErlaubt ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={bewegungErlaubt ? { opacity: 0, y: -8 } : undefined}
            transition={{ duration: 0.35, ease: KURVEN.expressiv }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {PAKETE.map((paket, index) => {
              const preis = aktion ? rabattPreis(paket.listenpreis, EINFUEHRUNG.rabattProzent) : paket.listenpreis;
              return (
                <motion.article
                  key={paket.id}
                  initial={bewegungErlaubt ? { opacity: 0, y: 16 } : false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.5, delay: index * 0.08, ease: KURVEN.expressiv }}
                  className={[
                    "relative rounded-lg border p-6 flex flex-col",
                    paket.empfohlen ? "rahmen-strahl border-akzent-500/45 bg-[linear-gradient(180deg,rgba(201,139,60,0.10),rgba(201,139,60,0.02)_55%)]" : "border-white/[0.09] bg-grund-900/70",
                  ].join(" ")}
                >
                  {paket.empfohlen && (
                    <span className="absolute -top-3 left-6 px-2.5 py-1 rounded-sm bg-akzent-400 text-grund-950 font-mono text-[10px] font-bold uppercase tracking-[0.14em]">Am häufigsten gewählt</span>
                  )}
                  <h3 className="font-display font-bold text-white text-lg mb-1.5">{paket.name}</h3>
                  <p className="text-sm text-white/55 leading-relaxed mb-5 min-h-[3.2em]">{paket.fuerWen}</p>

                  <div className="mb-1 flex items-baseline gap-3 flex-wrap">
                    <span className="text-xs text-white/50">ab</span>
                    <span className="font-display font-extrabold text-white text-4xl tracking-[-0.03em] tabular-nums">{euro(preis)}</span>
                    {aktion && <span className="text-sm text-white/40 line-through tabular-nums">{euro(paket.listenpreis)}</span>}
                  </div>
                  <p className="text-xs text-white/45 mb-5">netto zzgl. USt. · {paket.dauer} · Festpreis nach Scoping</p>

                  {paket.bonus && (
                    <div className="mb-5 rounded-md border border-akzent-400/35 bg-akzent-400/[0.08] px-3 py-2.5">
                      <div className="flex items-start gap-2.5">
                        <span aria-hidden className="mt-[5px] w-1.5 h-1.5 flex-shrink-0 bg-akzent-400" />
                        <p className="text-[12px] leading-snug text-white/85">{paket.bonus}</p>
                      </div>
                      <Link to="/agb" className="mt-1.5 ml-4 inline-block text-[11px] text-akzent-300/90 hover:text-akzent-200 transition-colors">Bedingungen</Link>
                    </div>
                  )}

                  <ul className="space-y-2.5 mb-4">
                    {paket.umfang.map((punkt) => (
                      <li key={punkt} className="flex gap-2.5 text-sm text-white/75 leading-snug"><Haken />{punkt}</li>
                    ))}
                  </ul>

                  {paket.abgrenzung && (
                    <p className="text-[11px] leading-relaxed text-white/45 border-t border-white/[0.08] pt-3 mb-6">
                      {paket.abgrenzung}
                    </p>
                  )}

                  <Link
                    to="/kontakt"
                    className={`mt-auto inline-flex justify-center items-center px-5 py-3 rounded-md text-sm font-semibold transition-colors min-h-[44px] ${paket.empfohlen ? "bg-akzent-400 text-grund-950 hover:bg-akzent-300" : "border border-white/15 text-white/85 hover:border-white/35 hover:text-white"}`}
                  >
                    Scoping anfragen
                  </Link>
                </motion.article>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="erfolg"
            initial={bewegungErlaubt ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={bewegungErlaubt ? { opacity: 0, y: -8 } : undefined}
            transition={{ duration: 0.35, ease: KURVEN.expressiv }}
            className="grid md:grid-cols-[1fr_1.4fr] gap-6 border border-white/[0.09] bg-grund-900/70 rounded-lg p-6 md:p-8"
          >
            <div>
              <h3 className="font-display font-bold text-white text-lg mb-2">Zahlen, wenn gefunden wird</h3>
              <p className="text-sm text-white/60 leading-relaxed mb-5">
                Eine kleine Grundpauschale deckt Scoping, Erfassung und Berichtsrahmen. Alles Weitere zahlen Sie nur je
                nachgewiesenem Befund, gestaffelt nach Schweregrad. {ERFOLGSMODELL.obergrenzeHinweis}
              </p>
              <p className="text-xs text-white/45">Grundpauschale</p>
              <p className="font-display font-extrabold text-white text-3xl tabular-nums mb-1">
                {euro(aktion ? rabattPreis(ERFOLGSMODELL.grundpauschale, EINFUEHRUNG.rabattProzent) : ERFOLGSMODELL.grundpauschale)}
                {aktion && <span className="ml-3 text-sm font-normal text-white/40 line-through">{euro(ERFOLGSMODELL.grundpauschale)}</span>}
              </p>
              <p className="text-xs text-white/45">netto zzgl. USt.</p>
            </div>
            <ul className="space-y-2">
              {SCHWEREGRADE.map((eintrag) => {
                const praemie = ERFOLGSMODELL.praemien[eintrag.stufe];
                return (
                  <li key={eintrag.stufe} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 border-b border-white/[0.06] py-3">
                    <span className="flex items-center gap-2 font-mono text-xs" style={{ color: eintrag.hex }}>
                      <span aria-hidden className="w-2 h-2" style={{ backgroundColor: eintrag.hex }} />{eintrag.stufe}
                    </span>
                    <span className="text-sm text-white/60 leading-snug">{eintrag.bedeutung}</span>
                    <span className="font-display font-bold text-white tabular-nums text-right">{praemie === 0 ? "kostenlos" : euro(praemie)}</span>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Schweregrade erklärt (interaktiv) ── */}
      <div className="mt-14">
        <h3 className="font-display font-bold text-white text-xl mb-2">Was die Schweregrade bedeuten</h3>
        <p className="text-sm text-white/55 mb-6 max-w-2xl">Jeder Befund bekommt eine Stufe nach dem Industriestandard CVSS. Wählen Sie eine Stufe:</p>
        <div className="grid md:grid-cols-[14rem_1fr] gap-4">
          <div role="tablist" aria-label="Schweregrad wählen" className="flex md:flex-col gap-2 overflow-x-auto">
            {SCHWEREGRADE.map((eintrag) => {
              const istGewaehlt = eintrag.stufe === gewaehlt;
              return (
                <button
                  key={eintrag.stufe}
                  role="tab"
                  type="button"
                  aria-selected={istGewaehlt}
                  onClick={() => setGewaehlt(eintrag.stufe)}
                  className={`flex-shrink-0 flex items-center justify-between gap-3 px-4 py-3 rounded-md border text-left min-h-[48px] transition-colors ${istGewaehlt ? "bg-white/[0.06]" : "border-white/[0.08] hover:border-white/20"}`}
                  style={istGewaehlt ? { borderColor: eintrag.hex } : undefined}
                >
                  <span className="flex items-center gap-2.5 font-semibold text-sm text-white">
                    <span aria-hidden className="w-2.5 h-2.5" style={{ backgroundColor: eintrag.hex }} />{eintrag.stufe}
                  </span>
                  <span className="font-mono text-[11px] text-white/45 hidden md:inline">CVSS {eintrag.cvss.split(" ")[0]}+</span>
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={schweregrad.stufe}
              initial={bewegungErlaubt ? { opacity: 0, x: 10 } : false}
              animate={{ opacity: 1, x: 0 }}
              exit={bewegungErlaubt ? { opacity: 0, x: -6 } : undefined}
              transition={{ duration: 0.3, ease: KURVEN.expressiv }}
              className="rounded-lg border bg-grund-900/70 p-6 grid sm:grid-cols-2 gap-5"
              style={{ borderColor: `${schweregrad.hex}55` }}
            >
              <div className="sm:col-span-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="font-display font-bold text-2xl" style={{ color: schweregrad.hex }}>{schweregrad.stufe}</p>
                <p className="font-mono text-xs text-white/50">CVSS {schweregrad.cvss}</p>
              </div>
              <div><p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45 mb-1.5">Bedeutet</p><p className="text-sm text-white/85 leading-relaxed">{schweregrad.bedeutung}</p></div>
              <div><p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45 mb-1.5">Beispiel aus der Praxis</p><p className="text-sm text-white/70 leading-relaxed">{schweregrad.beispiel}</p></div>
              <div><p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45 mb-1.5">Mögliche Folge</p><p className="text-sm text-white/70 leading-relaxed">{schweregrad.folge}</p></div>
              <div><p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45 mb-1.5">Beheben</p><p className="text-sm text-white/85 leading-relaxed">{schweregrad.behebenBis}</p></div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
