// ═══════════════════════════════════════════════════════
// SEITE: AGBSeite, Route: /agb
// Bewusst KEINE vollständige AGB (die wird je Auftrag vereinbart und
// gehört vor Live-Gang anwaltlich geprüft). Hier stehen die auf der
// Website ausgelobten besonderen Bedingungen, aktuell die Anrechnung
// des Security Quick Check Web — rechtssicher präzise gefasst.
// ═══════════════════════════════════════════════════════

import { GlanzTitel } from "../bewegung/GlanzTitel";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";

export default function AGBSeite() {
  return (
    <>
      <SeitenMeta
        titel="Geschäftsbedingungen"
        beschreibung="Besondere Bedingungen zu den auf der Website ausgelobten Angeboten von FREE DATA Solutions, Michael Fleps, insbesondere zur Anrechnung des Security Quick Check Web."
        pfad="/agb"
      />
      <motion.div variants={SEITEN_EINGANG} initial="versteckt" animate="sichtbar" exit="verlassen" className="pt-24 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <GlanzTitel element="h1" sofort klassen="font-display text-2xl md:text-[2rem] font-bold mb-8" kinder="Geschäftsbedingungen" />

          <div className="space-y-6 text-sm leading-relaxed text-white/70">
            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Geltung</h2>
              <p>
                Die Leistungen richten sich ausschließlich an Unternehmer im Sinne des § 14 BGB (B2B). Diese Seite
                fasst die auf der Website ausgelobten besonderen Bedingungen zusammen. Umfang, Preis und die weiteren
                Bedingungen des einzelnen Auftrags werden vorab im jeweiligen Angebot schriftlich vereinbart; dieses
                Angebot geht im Konfliktfall vor.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Anrechnung des Security Quick Check Web</h2>
              <p>
                Die Anrechnung erfolgt einmalig in Höhe des für den Security Quick Check Web tatsächlich gezahlten
                Nettobetrags (einschließlich gewährter Rabatte) auf das Nettohonorar eines innerhalb von 60 Tagen
                nach Übergabe des Quick-Check-Berichts schriftlich beauftragten weiterführenden Prüfpakets
                (Pentest Web &amp; API, Pentest Komplett oder KI-Sicherheits-Check). Eine Barauszahlung, die Verrechnung
                mit anderen Leistungen sowie die Übertragung auf Dritte sind ausgeschlossen.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Preise</h2>
              <p>
                Alle Preise verstehen sich netto zuzüglich der gesetzlichen Umsatzsteuer. Angegebene Beträge sind
                Einstiegshonorare („ab"); der verbindliche Festpreis wird nach dem Scoping im Angebot festgelegt.
                Zeitlich befristete Aktionen gelten nur im jeweils genannten Zeitraum; danach gelten die regulären
                Listenpreise.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Leistungsabgrenzung</h2>
              <p>
                Ein Security Quick Check Web ist kein Penetrationstest. Das Ergebnis betrifft ausschließlich den
                geprüften Umfang zum Prüfzeitpunkt und ist keine Zusicherung von Sicherheit oder Vollständigkeit.
                Voraussetzung jeder Prüfung ist die vorab erteilte, schriftliche Freigabe des Systeminhabers für die
                zu prüfenden Systeme.
              </p>
            </section>

            <p className="text-xs text-white/40 pt-2">
              Fragen zu den Bedingungen? <Link to="/kontakt" className="text-akzent-400 hover:text-akzent-300 transition-colors">Nehmen Sie Kontakt auf.</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </>
  );
}
