// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: RubrikTabs, Rubrik-Umschalter des Live-Feeds
// Eckige Tab-Leiste (role=tablist), Tastatur: Pfeiltasten wechseln.
// Zähler je Rubrik; leere Rubrik bleibt sichtbar.
// ═══════════════════════════════════════════════════════════════════

import type { KeyboardEvent } from "react";
import { RUBRIKEN, type FeedRubrik } from "./feedTypen";

interface RubrikTabsEigenschaften {
  aktiv: FeedRubrik;
  anzahl: Record<FeedRubrik, number>;
  beiWechsel: (rubrik: FeedRubrik) => void;
}

export function RubrikTabs({ aktiv, anzahl, beiWechsel }: RubrikTabsEigenschaften) {
  const beiTaste = (ereignis: KeyboardEvent<HTMLDivElement>) => {
    if (ereignis.key !== "ArrowRight" && ereignis.key !== "ArrowLeft") return;
    ereignis.preventDefault();
    const index = RUBRIKEN.findIndex((r) => r.schluessel === aktiv);
    const schritt = ereignis.key === "ArrowRight" ? 1 : -1;
    const naechste = RUBRIKEN[(index + schritt + RUBRIKEN.length) % RUBRIKEN.length];
    beiWechsel(naechste.schluessel);
    document.getElementById(`feed-tab-${naechste.schluessel}`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Rubriken des Live-Feeds"
      onKeyDown={beiTaste}
      className="flex gap-1 overflow-x-auto border-b border-white/[0.1] -mx-6 px-6 md:mx-0 md:px-0"
    >
      {RUBRIKEN.map(({ schluessel, label }) => {
        const istAktiv = schluessel === aktiv;
        return (
          <button
            key={schluessel}
            id={`feed-tab-${schluessel}`}
            role="tab"
            type="button"
            aria-selected={istAktiv}
            aria-controls="feed-panel"
            tabIndex={istAktiv ? 0 : -1}
            onClick={() => beiWechsel(schluessel)}
            className={`relative flex-shrink-0 px-4 py-3 text-sm font-semibold transition-colors duration-200 ${
              istAktiv ? "text-akzent-300" : "text-white/55 hover:text-white/85"
            }`}
          >
            {label}
            <span className="ml-2 font-mono text-[11px] text-white/40">{anzahl[schluessel]}</span>
            <span
              aria-hidden
              className={`absolute inset-x-0 -bottom-px h-0.5 bg-akzent-400 transition-opacity duration-200 ${istAktiv ? "opacity-100" : "opacity-0"}`}
            />
          </button>
        );
      })}
    </div>
  );
}
