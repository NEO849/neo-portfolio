// ═══════════════════════════════════════════════════════════════════
// VIEW: LiveFeed, Lagebild aus öffentlichen Quellen
// Lädt /daten/feed.json zur Laufzeit (kein Neubau der Seite nötig).
// Fünf Rubriken als Tabs; "Hypothesen" ist in Version 1 leer und zeigt
// einen ruhigen Platzhalter. Ladezustand: Skelett, Fehlerzustand: Hinweis.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { STAFFEL_CONTAINER, STAFFEL_KIND } from "../../bewegung/varianten";
import { KartenSkeleton } from "../../bausteine/LadeanzeigePuls";
import { RubrikTabs } from "../../bausteine/feed/RubrikTabs";
import { FeedKarte } from "../../bausteine/feed/FeedKarte";
import { RUBRIKEN, datumDeutsch, type FeedDaten, type FeedRubrik } from "../../bausteine/feed/feedTypen";

type Zustand =
  | { art: "laedt" }
  | { art: "fehler" }
  | { art: "bereit"; daten: FeedDaten };

// Erst eine volle Reihe Karten, der Rest auf Wunsch: der Feed ist Beleg,
// nicht Hauptsache, und soll die Leistungen darunter nicht verdrängen.
const ZUERST = 3;

export default function LiveFeedView() {
  const [zustand, setZustand] = useState<Zustand>({ art: "laedt" });
  const [aktiv, setAktiv] = useState<FeedRubrik>("news");
  const [alleZeigen, setAlleZeigen] = useState(false);

  useEffect(() => {
    const abbruch = new AbortController();
    fetch("/daten/feed.json", { signal: abbruch.signal })
      .then((antwort) => {
        if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
        return antwort.json() as Promise<FeedDaten>;
      })
      .then((daten) => {
        if (!Array.isArray(daten.eintraege)) throw new Error("Schema");
        setZustand({ art: "bereit", daten });
      })
      .catch((fehler: unknown) => {
        if (fehler instanceof DOMException && fehler.name === "AbortError") return;
        setZustand({ art: "fehler" });
      });
    return () => abbruch.abort();
  }, []);

  const eintraege = zustand.art === "bereit" ? zustand.daten.eintraege : [];

  const anzahl = useMemo(() => {
    const zaehler: Record<FeedRubrik, number> = { news: 0, angriffe: 0, schwachstellen: 0, "ki-durchbrueche": 0, hypothesen: 0 };
    for (const e of eintraege) if (e.rubrik in zaehler) zaehler[e.rubrik] += 1;
    return zaehler;
  }, [eintraege]);

  const sichtbar = useMemo(() => eintraege.filter((e) => e.rubrik === aktiv), [eintraege, aktiv]);
  const rubrikName = RUBRIKEN.find((r) => r.schluessel === aktiv)?.label ?? "";

  return (
    <section id="lagebild" className="py-[var(--abstand-sektion)] px-6 max-w-6xl mx-auto">
      <div className="mb-10 max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-akzent-400 mb-4">Lagebild</p>
        <GlanzTitel klassen="font-display font-bold text-2xl md:text-[2rem] tracking-[-0.02em] leading-tight mb-4" kinder="Was gerade in der Sicherheitslage passiert" />
        <p className="text-white/60 leading-relaxed">
          Aktuelle Meldungen aus öffentlichen Quellen, automatisch gesammelt und bereinigt. Jede Karte führt zur Originalquelle.
        </p>
        {zustand.art === "bereit" && zustand.daten.erzeugt && (
          <p className="mt-3 font-mono text-[11px] text-white/40">Stand: {datumDeutsch(zustand.daten.erzeugt)}</p>
        )}
      </div>

      <RubrikTabs aktiv={aktiv} anzahl={anzahl} beiWechsel={(rubrik) => { setAktiv(rubrik); setAlleZeigen(false); }} />

      <div id="feed-panel" role="tabpanel" aria-labelledby={`feed-tab-${aktiv}`} aria-live="polite" className="pt-8 min-h-[18rem]">
        {zustand.art === "laedt" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="border border-white/[0.08] bg-grund-900/40">
                <KartenSkeleton zeilen={4} />
              </div>
            ))}
          </div>
        )}

        {zustand.art === "fehler" && (
          <p className="border border-white/[0.1] bg-grund-900/40 p-6 text-sm text-white/60">
            Der Live-Feed ist gerade nicht erreichbar. Bitte laden Sie die Seite in einigen Minuten neu.
          </p>
        )}

        {zustand.art === "bereit" && sichtbar.length === 0 && (
          <div className="border border-dashed border-white/[0.14] p-10 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-akzent-400 mb-3">In Kürze</p>
            <p className="text-sm text-white/60 max-w-md mx-auto leading-relaxed">
              {aktiv === "hypothesen"
                ? "Hier erscheinen bald ausgewertete Thesen aus Fachvorträgen und Podcasts, redaktionell eingeordnet."
                : `Zur Rubrik ${rubrikName} liegen aktuell keine Meldungen vor.`}
            </p>
          </div>
        )}

        {zustand.art === "bereit" && sichtbar.length > 0 && (
          <motion.ul
            key={aktiv}
            variants={STAFFEL_CONTAINER}
            initial="versteckt"
            animate="sichtbar"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {(alleZeigen ? sichtbar : sichtbar.slice(0, ZUERST)).map((eintrag) => (
              <motion.li key={eintrag.url} variants={STAFFEL_KIND} className="flex">
                <div className="flex w-full">
                  <FeedKarte eintrag={eintrag} />
                </div>
              </motion.li>
            ))}
          </motion.ul>
        )}

        {sichtbar.length > ZUERST && !alleZeigen && (
          <button
            type="button"
            onClick={() => setAlleZeigen(true)}
            className="mt-6 inline-flex min-h-[44px] items-center border border-white/15 bg-grund-900/60 px-5 text-sm font-semibold text-white/85 hover:border-white/30 hover:text-white transition-colors duration-200"
          >
            Alle {sichtbar.length} Meldungen zeigen
          </button>
        )}
      </div>
    </section>
  );
}
