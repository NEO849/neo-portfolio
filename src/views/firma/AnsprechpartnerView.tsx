// ═══════════════════════════════════════════════════════════════════
// VIEW: Ansprechpartner + Abschluss-Aufruf
// Ehrlich inhabergeführt: rundes Foto, Name und Werdegang in drei Sätzen,
// damit Kunden ein Gesicht zur Firma haben. Danach der eine klare
// Handlungsaufruf der Seite.
// ═══════════════════════════════════════════════════════════════════

import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { Link } from "react-router-dom";
import { ANSPRECHPARTNER } from "../../models/firmaDaten";
import { PERSOENLICH } from "../../models/daten";

export default function AnsprechpartnerView() {
  return (
    <section id="ansprechpartner" className="py-[var(--abstand-sektion)] px-6 max-w-6xl mx-auto">
      <div className="grid md:grid-cols-[1fr_2fr] gap-10 md:gap-16 border-t border-white/[0.08] pt-[var(--abstand-sektion)]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/45 mb-4">Ihr Ansprechpartner</p>
          <div className="flex items-center gap-4">
            <img
              src="/portrait-rund.jpg"
              alt={`Foto von ${ANSPRECHPARTNER.name}`}
              width={72}
              height={72}
              loading="lazy"
              decoding="async"
              className="h-[72px] w-[72px] flex-shrink-0 rounded-full object-cover border border-akzent-400/30 shadow-[0_0_0_4px_rgba(224,166,90,0.06)]"
            />
            <div>
              <p className="font-display font-bold text-white text-2xl leading-tight">{ANSPRECHPARTNER.name}</p>
              <p className="text-sm text-white/55 mt-1">{ANSPRECHPARTNER.rolle}</p>
            </div>
          </div>
        </div>
        <div>
          <p className="text-white/70 leading-relaxed max-w-2xl mb-6">{ANSPRECHPARTNER.text}</p>
          <Link to="/ueber-mich" className="text-sm font-semibold text-akzent-300 hover:text-akzent-200 transition-colors">
            Mehr zum Unternehmen
          </Link>
        </div>
      </div>

      {/* Abschluss: der eine klare Aufruf */}
      <div className="relative rahmen-strahl mt-[var(--abstand-sektion)] rounded-lg border border-akzent-500/30 bg-[linear-gradient(135deg,rgba(201,139,60,0.10),rgba(201,139,60,0.02)_60%)] p-8 md:p-12 grid md:grid-cols-[2fr_1fr] gap-8 items-center">
        <div>
          <GlanzTitel klassen="font-display font-bold text-xl md:text-[1.6rem] tracking-[-0.02em] leading-tight mb-3" kinder="Ein kurzes Gespräch klärt, was sich zu prüfen lohnt." />
          <p className="text-white/65 leading-relaxed">
            30 Minuten, kostenlos und unverbindlich. Getestet wird erst nach Ihrer schriftlichen Freigabe.
          </p>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <Link
            to="/kontakt"
            className="inline-flex justify-center items-center gap-2 px-6 py-3 rounded-lg bg-akzent-400 text-grund-950 font-semibold text-sm border border-akzent-300/40 hover:bg-akzent-300 transition-colors"
          >
            Erstgespräch vereinbaren
          </Link>
          <a href={`tel:${PERSOENLICH.telefonLink}`} className="font-mono text-sm text-white/70 hover:text-white transition-colors text-center md:text-right">
            {PERSOENLICH.telefon}
          </a>
        </div>
      </div>
    </section>
  );
}
