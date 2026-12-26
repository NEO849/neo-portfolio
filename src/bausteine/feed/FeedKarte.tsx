// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: FeedKarte, eine Meldung des Live-Feeds
// Vorschaubild (lazy, ohne Foto oder bei Fehler bewegte Punktwelt), Rubrik, Quelle, Datum,
// Titel als externer Link. Hover-Effekt nur per CSS-Transition und
// durch motion-reduce abschaltbar.
// ═══════════════════════════════════════════════════════════════════

import { useState } from "react";
import { datumDeutsch, hatFoto, rubrikLabel, type FeedEintrag } from "./feedTypen";
import { FeedPunktwelt } from "./FeedPunktwelt";

export function FeedKarte({ eintrag }: { eintrag: FeedEintrag }) {
  const [foto, setFoto] = useState(() => hatFoto(eintrag));

  return (
    <article className="group flex flex-col border border-white/[0.1] bg-grund-900/60 hover:border-akzent-400/40 transition-colors duration-300">
      <div className="relative aspect-[16/9] overflow-hidden bg-grund-950">
        {foto ? (
          <img
            src={eintrag.bild}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFoto(false)}
            className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <FeedPunktwelt rubrik={eintrag.rubrik} schluessel={eintrag.url} />
        )}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-grund-900/80 to-transparent" />
        <span className="absolute left-0 top-0 bg-grund-950/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-akzent-300">
          {rubrikLabel(eintrag.rubrik)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="mb-3 flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-white/45">
          <span>{eintrag.quelle}</span>
          <span aria-hidden className="h-1 w-1 bg-white/25" />
          <time dateTime={eintrag.datum}>{datumDeutsch(eintrag.datum)}</time>
        </p>
        <h3 className="font-display text-base font-semibold leading-snug text-white">
          <a
            href={eintrag.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-akzent-300 transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-akzent-400"
          >
            {eintrag.titel}
            <span className="sr-only"> (öffnet in neuem Tab)</span>
          </a>
        </h3>
        {eintrag.teaser && <p className="mt-3 text-sm leading-relaxed text-white/60 line-clamp-3">{eintrag.teaser}</p>}
      </div>
    </article>
  );
}
