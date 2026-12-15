// ═══════════════════════════════════════════════════════════════════
// VIEW: Ablauf, "So läuft ein Auftrag" (5 Phasen, BSI-orientiert)
// Echte Reihenfolge → Nummern sind hier inhaltlich begründet.
// Layout: durchgehende Schiene mit Phasen (Desktop horizontal, mobil vertikal).
// ═══════════════════════════════════════════════════════════════════

import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { ABLAUF } from "../../models/firmaDaten";
import { KURVEN } from "../../bewegung/varianten";

export default function AblaufView() {
  // Scroll-gekoppelte Schiene: Motion useScroll (kein eigener scroll-Listener),
  // per Feder geglättet. Zeigt den Fortschritt durch die fünf Phasen.
  const schienenReferenz = useRef<HTMLOListElement | null>(null);
  const { scrollYProgress } = useScroll({ target: schienenReferenz, offset: ["start 85%", "end 55%"] });
  const fortschritt = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });

  return (
    <section id="ablauf" className="py-20 px-6 max-w-6xl mx-auto">
      <div className="grid md:grid-cols-[1fr_2fr] gap-8 md:gap-16 mb-12 items-end">
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight" kinder="So läuft ein Auftrag" />
        <p className="text-white/60 leading-relaxed max-w-xl">
          Fünf feste Phasen, angelehnt an den Praxisleitfaden des BSI. Sie wissen vorher, was passiert, was es kostet
          und was Sie am Ende in der Hand haben.
        </p>
      </div>

      <ol ref={schienenReferenz} className="relative grid gap-0 md:grid-cols-5 border-t border-white/[0.1]">
        <motion.span
          aria-hidden
          style={{ scaleX: fortschritt }}
          className="hidden md:block absolute -top-px left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-akzent-600 via-akzent-400 to-akzent-200 shadow-[0_0_12px_rgba(224,166,90,0.45)]"
        />
        {ABLAUF.map((phase, index) => (
          <motion.li
            key={phase.nummer}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: index * 0.07, ease: KURVEN.expressiv }}
            className="relative pt-7 pb-8 md:pr-6 border-b md:border-b-0 md:border-r last:border-r-0 border-white/[0.06]"
          >
            {/* Markierung auf der Schiene */}
            <span aria-hidden className="absolute -top-[5px] left-0 w-[9px] h-[9px] bg-grund-950 border border-akzent-400" />
            <p className="font-mono text-xs text-akzent-400 mb-3">{phase.nummer}</p>
            <h3 className="font-display font-semibold text-white text-lg mb-2">{phase.titel}</h3>
            <p className="text-sm text-white/60 leading-relaxed mb-4">{phase.text}</p>
            <p className="text-[13px] text-white/85 leading-snug border-l border-akzent-500/50 pl-3">{phase.ergebnis}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
