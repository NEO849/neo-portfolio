// ═══════════════════════════════════════════════════════════════════
// KONFIGURATION: Hauptnavigation (eine Quelle für Kopf, Mobil-Menü, Fuß)
// Firmen-Logik: zuerst Leistungen und Belege, dann Technik und Firma.
// "Heimat" (/) ist der erste Eintrag (Willkommens-Bildschirm). "Kontakt" ist
// als Handlungsaufruf markiert und wird im Kopf als Knopf dargestellt.
// Pfade bleiben unverändert, damit bestehende Links und SEO erhalten bleiben.
// ═══════════════════════════════════════════════════════════════════

export interface NavEintrag {
  readonly pfad: string;
  readonly label: string;
  /** true = Handlungsaufruf (im Kopf als Knopf statt als Textlink). */
  readonly aufruf?: boolean;
}

export const NAV_EINTRAEGE: NavEintrag[] = [
  { pfad: "/",           label: "Heimat" },
  { pfad: "/ihr-nutzen",  label: "Leistung & Preise" },
  { pfad: "/security",    label: "Pentests" },
  { pfad: "/referenzen",  label: "Referenzen" },
  { pfad: "/projekte",    label: "Projekte" },
  { pfad: "/labor",       label: "Technik" },
  { pfad: "/osint-tools", label: "OSINT" },
  { pfad: "/ueber-mich",  label: "Unternehmen" },
  { pfad: "/kontakt",     label: "Kontakt", aufruf: true },
];
