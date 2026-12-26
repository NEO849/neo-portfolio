// ═══════════════════════════════════════════════════════════════════
// VIEW: ÜberDieSchulter, Vertrauens- und Werdegang-Abschnitt
// Zwischen Animation und Live-Feed: warum die Hardware-Wurzel den
// Unterschied macht. Kernaussage links, Stationen als ruhiger Zeitstrahl.
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { EINBLENDEN, STAFFEL_CONTAINER, STAFFEL_KIND } from "../../bewegung/varianten";

const STATIONEN: ReadonlyArray<string> = [
  "Wie Strom funktioniert, von Grund auf",
  "Schwachstrom-Elektronik",
  "Telekommunikationselektronik",
  "Aufbau von IT-Systemen und Rechenzentren",
  "Datenleitungen verlegen und patchen",
  "Lichtwellenleiter spleißen",
  "Dämpfung messen",
];

export default function UeberDieSchulterView() {
  return (
    <section id="ueber-die-schulter" className="py-[var(--abstand-sektion)] px-6 max-w-6xl mx-auto grid md:grid-cols-[1fr_1fr] gap-12 md:gap-20 border-t border-white/[0.08]">
      <motion.div variants={EINBLENDEN} initial="versteckt" whileInView="sichtbar" viewport={{ once: true, margin: "-70px" }}>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-akzent-400 mb-4">Über die Schulter geschaut</p>
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight mb-6" kinder="25 Jahre in der Elektronik, von der Pike auf gelernt." />
        <div className="space-y-4 text-white/65 leading-relaxed max-w-xl">
          <p>
            Ich habe nicht mit Software angefangen, sondern am Kabel. Von den Grundlagen der Stromversorgung bis zur Glasfaser im Rechenzentrum habe ich jede Ebene selbst gebaut, gemessen und repariert.
          </p>
          <p>
            Diese Hardware-Wurzel macht den Unterschied: Ich verstehe Ihre Systeme bis hinunter auf die Leitung.
          </p>
        </div>
      </motion.div>

      <motion.ol
        variants={STAFFEL_CONTAINER}
        initial="versteckt"
        whileInView="sichtbar"
        viewport={{ once: true, margin: "-70px" }}
        className="relative border-l border-white/[0.12] pl-8 space-y-5"
      >
        {STATIONEN.map((station, index) => (
          <motion.li key={station} variants={STAFFEL_KIND} className="relative flex items-baseline gap-3">
            <span aria-hidden className="absolute -left-[2.2rem] top-1.5 h-2 w-2 bg-akzent-400" />
            <span className="shrink-0 font-mono text-[11px] text-white/35">{String(index + 1).padStart(2, "0")}</span>
            <span className="text-white/80">{station}</span>
          </motion.li>
        ))}
      </motion.ol>
    </section>
  );
}
