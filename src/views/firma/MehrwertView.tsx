// ═══════════════════════════════════════════════════════════════════
// VIEW: Mehrwert — "Warum nicht einfach ein Scanner?"
// Vergleichstabelle Scanner vs. Prüfung durch FREE DATA Solutions.
// Auf dem Handy als gestapelte Karten (keine Tabelle, die überläuft).
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { VERGLEICH } from "../../models/angebotDaten";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { KURVEN } from "../../bewegung/varianten";

interface Eigenschaften {
  /** Link zur interaktiven Nutzen-Seite zeigen (auf der Startseite). */
  mitRechnerLink?: boolean;
}

export default function MehrwertView({ mitRechnerLink = false }: Eigenschaften) {
  return (
    <section id="mehrwert" className="py-20 px-6 max-w-6xl mx-auto">
      <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-10 items-end">
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="Mehr als ein Scanner" />
        <p className="text-white/60 leading-relaxed max-w-xl">
          Automatische Scanner sind günstig und finden bekannte Muster. Die teuren Lücken stecken aber in der Logik
          Ihrer Anwendung. Genau dort setzt die Prüfung an.
        </p>
      </div>

      <div className="border border-white/[0.08] rounded-lg overflow-hidden">
        <div className="hidden md:grid grid-cols-[1.4fr_1fr_1fr] bg-grund-900 border-b border-white/[0.08] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.16em]">
          <span className="text-white/45">Kriterium</span>
          <span className="text-white/45">Automatischer Scanner</span>
          <span className="text-akzent-300">FREE DATA Solutions</span>
        </div>
        {VERGLEICH.map((zeile, index) => (
          <motion.div
            key={zeile.kriterium}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ duration: 0.4, delay: index * 0.06, ease: KURVEN.expressiv }}
            className="grid md:grid-cols-[1.4fr_1fr_1fr] gap-1 md:gap-0 px-6 py-4 border-b last:border-b-0 border-white/[0.06] bg-grund-950/40"
          >
            <span className="text-sm text-white font-medium">{zeile.kriterium}</span>
            <span className="text-sm text-white/45"><span className="md:hidden text-white/35">Scanner: </span>{zeile.scanner}</span>
            <span className="text-sm text-akzent-200 flex items-center gap-2">
              <span aria-hidden className="w-1.5 h-1.5 bg-akzent-400 flex-shrink-0" />{zeile.wir}
            </span>
          </motion.div>
        ))}
      </div>

      {mitRechnerLink && (
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4 justify-between border border-white/[0.08] rounded-lg px-6 py-5 bg-grund-900/60">
          <p className="text-white/75">Wie viel ist das für Ihr Unternehmen wert? Rechnen Sie es in 30 Sekunden selbst aus.</p>
          <Link to="/ihr-nutzen" className="inline-flex justify-center items-center px-5 py-3 rounded-md border border-akzent-400/50 text-akzent-200 font-semibold text-sm hover:bg-akzent-400/10 transition-colors min-h-[44px] whitespace-nowrap">
            Nutzen-Rechner öffnen
          </Link>
        </div>
      )}
    </section>
  );
}
