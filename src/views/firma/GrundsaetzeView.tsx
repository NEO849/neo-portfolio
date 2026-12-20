// ═══════════════════════════════════════════════════════════════════
// VIEW: Grundsätze, wie gearbeitet wird (Vertrauens-Sektion)
// Layout: ruhige Zwei-Spalten-Liste mit Trennlinien, keine Karten.
// ═══════════════════════════════════════════════════════════════════

import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { GRUNDSAETZE } from "../../models/firmaDaten";

export default function GrundsaetzeView() {
  return (
    <section id="grundsaetze" className="py-[var(--abstand-sektion)] px-6 max-w-6xl mx-auto grid md:grid-cols-[1fr_2fr] gap-10 md:gap-16">
      <div>
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight mb-4" kinder="Grundsätze" />
        <p className="text-white/60 leading-relaxed">
          Sicherheitsprüfungen brauchen Vertrauen. Diese vier Regeln gelten für jeden Auftrag, ohne Ausnahme.
        </p>
      </div>
      <ul className="grid sm:grid-cols-2 gap-x-10">
        {GRUNDSAETZE.map((grundsatz) => (
          <li key={grundsatz.titel} className="py-6 border-t border-white/[0.08]">
            <h3 className="font-display font-semibold text-white mb-2 flex items-center gap-3">
              <span aria-hidden className="w-1.5 h-1.5 bg-akzent-400 flex-shrink-0" />
              {grundsatz.titel}
            </h3>
            <p className="text-sm text-white/60 leading-relaxed">{grundsatz.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
