// ═══════════════════════════════════════════════════════════════════
// TYPEN: Live-Feed
// Schema der Laufzeit-Datei /daten/feed.json (vom Feed-Team erzeugt).
// Eine Quelle für Rubriken, Beschriftungen und Datums-Format.
// ═══════════════════════════════════════════════════════════════════

export type FeedRubrik = "news" | "angriffe" | "schwachstellen" | "ki-durchbrueche" | "hypothesen";

export interface FeedEintrag {
  rubrik: FeedRubrik;
  titel: string;
  quelle: string;
  datum: string;
  url: string;
  bild: string;
  teaser: string;
}

export interface FeedDaten {
  erzeugt: string;
  eintraege: FeedEintrag[];
}

export const RUBRIKEN: ReadonlyArray<{ schluessel: FeedRubrik; label: string }> = [
  { schluessel: "news", label: "News" },
  { schluessel: "angriffe", label: "Angriffe" },
  { schluessel: "schwachstellen", label: "Schwachstellen" },
  { schluessel: "ki-durchbrueche", label: "KI-Durchbrüche" },
  { schluessel: "hypothesen", label: "Hypothesen" },
];

export function rubrikLabel(rubrik: FeedRubrik): string {
  return RUBRIKEN.find((r) => r.schluessel === rubrik)?.label ?? rubrik;
}

/** false, wenn der Feed kein echtes Bild fand und nur das Rubrik-Cover (cover-*.svg) einträgt. */
export function hatFoto(eintrag: FeedEintrag): boolean {
  return eintrag.bild !== "" && !eintrag.bild.startsWith("/daten/feed/cover-");
}

const DATUMS_FORMAT = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "long", year: "numeric" });

/** Deutsches Datum; unlesbare Eingaben werden unverändert zurückgegeben. */
export function datumDeutsch(roh: string): string {
  const zeit = Date.parse(roh);
  return Number.isNaN(zeit) ? roh : DATUMS_FORMAT.format(zeit);
}
