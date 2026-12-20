import { motion } from "framer-motion";
import { GlanzTitel } from "../bewegung/GlanzTitel";
import { LEISTUNGEN } from "../models/daten";
import { InfoKarte } from "../bausteine/InfoKarte";
import { KURVEN } from "../bewegung/varianten";
import { zahlwort, grossErsterBuchstabe } from "../hilfsmittel/formatierung";

// ═══════════════════════════════════════════════════════════════════
// VIEW: Leistungen, "Was ich für Sie tue"
// Konsistent zum Rest der Seite: AbschnittsTitel, InfoKarte, zentrale
// Animations-Kurven, Scroll-Reveal mit gestaffeltem Delay.
// ═══════════════════════════════════════════════════════════════════

// Anzahl der Schwerpunkte direkt aus den Daten ableiten, so können Untertitel
// und Karten nie auseinanderlaufen (Single Source of Truth).
const LEISTUNGEN_UNTERTITEL =
  `${grossErsterBuchstabe(zahlwort(LEISTUNGEN.length))} Schwerpunkte für Unternehmen, die KI und ` +
  `Web-Anwendungen einsetzen. Jeweils mit klarem Ergebnis und Festpreis nach dem Scoping.`;

export default function LeistungenView() {
  return (
    <section id="leistungen" className="py-[var(--abstand-sektion)] px-6 max-w-6xl mx-auto">
      <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-12 items-end">
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="Leistungen" />
        <p className="text-white/60 leading-relaxed max-w-xl">{LEISTUNGEN_UNTERTITEL}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LEISTUNGEN.map((l, index) => (
          <motion.div
            key={l.titel}
            initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: index * 0.08, duration: 0.7, ease: KURVEN.expressiv }}
            className="h-full"
          >
            <InfoKarte
              lichtfarbe={l.farbeRgb}
              akzentRand
              akzentFarbe={l.akzentHex}
              klassen="h-full"
            >
              <div className="p-5 md:p-6 flex flex-col h-full">
                <h3 className="font-display text-lg font-bold text-white leading-snug mb-2">
                  {l.titel}
                </h3>
                <p className="text-sm text-white/60 leading-relaxed mb-4">
                  {l.nutzen}
                </p>

                <ul className="space-y-1.5 mb-5">
                  {l.leistungen.map((punkt) => (
                    <li key={punkt} className="text-sm text-white/60 flex items-start gap-2">
                      <span
                        className="flex-shrink-0 mt-[3px] text-[10px]"
                        style={{ color: l.akzentHex, opacity: 0.7 }}
                      >
                        ›
                      </span>
                      <span>{punkt}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-3 border-t border-white/[0.06]">
                  <p
                    className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] mb-1.5"
                    style={{ color: l.akzentHex, opacity: 0.75 }}
                  >
                    Ergebnis
                  </p>
                  <p className="text-[13px] text-white/70 leading-relaxed">
                    {l.ergebnis}
                  </p>
                </div>
              </div>
            </InfoKarte>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
