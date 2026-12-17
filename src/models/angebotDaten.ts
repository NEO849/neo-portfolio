// ═══════════════════════════════════════════════════════════════════
// MODEL: Angebot — Pakete, Einführungsaktion, Erfolgsmodell, Schweregrade
// Single Source of Truth für Preise. Änderungen NUR hier.
//
// PREISE SIND EIN VORSCHLAG (Stand 14.12.2026), vom Inhaber freizugeben.
// Orientierung am Markt (Recherche Dez. 2026): manueller Web-Pentest
// Einstieg ca. 5.000 bis 6.200 €, kleine Webanwendung 4.000 bis 8.000 €.
//
// RECHT (UWG § 5, BGH I ZR 81/09): Einführungspreise nur mit klarem
// Start- und Enddatum. Nach Ablauf MUSS der Listenpreis wirklich gelten
// (kein "Mondpreis"). Die Aktion blendet sich am Enddatum selbst aus
// (siehe hilfsmittel/preise.ts) und darf nicht wegen Erfolg verlängert werden.
// Alle Preise netto zzgl. USt. (Angebot richtet sich an Unternehmen).
// ═══════════════════════════════════════════════════════════════════

export interface Paket {
  readonly id: string;
  readonly name: string;
  readonly fuerWen: string;
  readonly listenpreis: number;          // Euro netto, Festpreis "ab"
  readonly umfang: readonly string[];
  readonly dauer: string;
  readonly empfohlen?: boolean;
  /** Sichtbare Abgrenzung auf der Karte (UWG: klar machen, was NICHT enthalten ist). */
  readonly abgrenzung?: string;
  /** Positiver Hebel, prominent auf der Karte (z. B. Anrechnung beim Upgrade). */
  readonly bonus?: string;
}

export const EINFUEHRUNG = {
  titel: "Winter-Spezial",
  grund: "Angesichts der spürbaren Zunahme KI-gestützter Cyberangriffe.",
  rabattProzent: 15,
  startDatum: "2026-12-15",            // echtes Startdatum (Live-Gang)
  endDatum: "2027-03-31",               // inkl. dieses Tages (Auftragsdatum zählt)
  bedingung: "Gilt für Aufträge mit Auftragsdatum im Aktionszeitraum. Nicht mit anderen Nachlässen kombinierbar.",
} as const;

export const PAKETE: readonly Paket[] = [
  {
    id: "quick-check",
    name: "Security Quick Check Web",
    fuerWen: "Für den günstigen Einstieg: der Blick von außen auf eine Website, bevor es tiefer geht.",
    listenpreis: 800,
    dauer: "Bericht in 5 Werktagen",
    umfang: [
      "Nicht-invasive Erfassung der von außen sichtbaren Angriffsfläche: TLS, Header, offene Dienste, bekannte Schwachstellen",
      "Prüfung der E-Mail- und DNS-Absicherung (SPF, DKIM, DMARC)",
      "Automatisierter Scan, manuell plausibilisiert (Priorisierung, keine Fehlalarme), ohne aktive Ausnutzung",
      "Kompakter Bericht mit Ampel-Priorisierung plus 30-Minuten-Besprechung",
    ],
    abgrenzung: "Kein Penetrationstest: keine manuelle Tiefenprüfung, kein Exploit-Nachweis, keine Logik- oder Rechte-Tests. Das Ergebnis betrifft ausschließlich den geprüften Umfang zum Prüfzeitpunkt und ist keine Zusicherung von Sicherheit oder Vollständigkeit.",
    bonus: "Beauftragen Sie innerhalb von 60 Tagen nach Berichtsübergabe ein weiterführendes Prüfpaket, rechnen wir den tatsächlich gezahlten Nettobetrag einmalig auf dessen Honorar an.",
  },
  {
    id: "ki-check",
    name: "KI-Sicherheits-Check",
    fuerWen: "Für Unternehmen mit Chatbot, Assistent oder KI-Agent auf Kunden- oder Firmendaten.",
    listenpreis: 2500,
    dauer: "2 Prüftage",
    umfang: [
      "Prompt-Injection, Datenabfluss, unerlaubte Aktionen",
      "Test mit echten Angriffsmustern statt Checkliste",
      "Bericht mit Schweregrad und konkretem Fix",
      "Nachtest nach der Behebung",
    ],
  },
  {
    id: "web-pentest",
    name: "Pentest Web & API",
    fuerWen: "Für eine Web-Anwendung mit Login, Kundenkonto oder Schnittstelle.",
    listenpreis: 4400,
    dauer: "bis 4 Prüftage",
    empfohlen: true,
    umfang: [
      "Automatisierte Erfassung der gesamten Angriffsfläche",
      "Manuelle Prüfung von Rechten, Logik und Mandantentrennung",
      "Management-Zusammenfassung plus technischer Bericht",
      "Besprechung der Ergebnisse und Nachtest",
    ],
  },
  {
    id: "komplett",
    name: "Pentest Komplett",
    fuerWen: "Für Web-Anwendung, API und KI-Funktion in einem Durchgang.",
    listenpreis: 7900,
    dauer: "bis 8 Prüftage",
    umfang: [
      "Alles aus Pentest Web & API",
      "KI-Sicherheits-Check der eingebauten KI-Funktionen",
      "Gekürzte Berichtsfassung für Kunden-Fragebögen",
      "Zwei Nachtests innerhalb von 90 Tagen",
    ],
  },
];

// ─── Erfolgsmodell: zahlen nur für nachgewiesene Befunde ─────────────

export type SchwereStufe = "Kritisch" | "Hoch" | "Mittel" | "Niedrig";

export const ERFOLGSMODELL = {
  grundpauschale: 690,                  // Scoping, Erfassung, Berichtsrahmen
  obergrenzeHinweis: "Eine Obergrenze pro Auftrag wird vorab festgelegt. Sie haben nie ein offenes Kostenrisiko.",
  praemien: { Kritisch: 1800, Hoch: 900, Mittel: 350, Niedrig: 0 } as Record<SchwereStufe, number>,
} as const;

// ─── Schweregrade, verständlich erklärt ──────────────────────────────

export interface SchweregradInfo {
  readonly stufe: SchwereStufe;
  readonly cvss: string;                // CVSS-Bereich (Industriestandard)
  readonly bedeutung: string;           // was das in einfachen Worten heißt
  readonly beispiel: string;
  readonly folge: string;               // was ein Angreifer damit erreicht
  readonly behebenBis: string;          // empfohlene Frist
  readonly hex: string;
}

export const SCHWEREGRADE: readonly SchweregradInfo[] = [
  {
    stufe: "Kritisch",
    cvss: "9.0 bis 10.0",
    bedeutung: "Ein Angreifer übernimmt das System oder kommt an alle Daten.",
    beispiel: "Ein Schlüssel aus der Testumgebung öffnet auch die echte Datenbank.",
    folge: "Kompletter Datenabfluss, Erpressung, Ausfall des Betriebs.",
    behebenBis: "sofort, innerhalb von 24 Stunden",
    hex: "#f1646c",
  },
  {
    stufe: "Hoch",
    cvss: "7.0 bis 8.9",
    bedeutung: "Ein Angreifer sieht oder ändert Daten, die ihm nicht gehören.",
    beispiel: "Ein KI-Assistent gibt Daten eines anderen Kunden heraus.",
    folge: "Meldepflichtiger Datenschutzvorfall, Vertrauensverlust.",
    behebenBis: "innerhalb von 7 Tagen",
    hex: "#f5884b",
  },
  {
    stufe: "Mittel",
    cvss: "4.0 bis 6.9",
    bedeutung: "Ein echter, aber begrenzter Schaden ist möglich.",
    beispiel: "Ein Login-Schutz lässt sich mit Sammelanfragen umgehen.",
    folge: "Einzelne Konten gefährdet, Baustein für größere Angriffe.",
    behebenBis: "innerhalb von 30 Tagen",
    hex: "#f5b544",
  },
  {
    stufe: "Niedrig",
    cvss: "0.1 bis 3.9",
    bedeutung: "Härtungs-Hinweis, aktuell nicht direkt ausnutzbar.",
    beispiel: "Eine Weiterleitung prüft das Ziel nicht streng genug.",
    folge: "Kaum direkter Schaden, kann Angriffe aber erleichtern.",
    behebenBis: "mit dem nächsten Update",
    hex: "#c9b79c",
  },
];

// ─── Mehrwert: Preis einer Prüfung vs. Preis eines Vorfalls ──────────

export const SCHADEN_QUELLE = {
  betragEuro: 4_250_000,
  text: "durchschnittlicher Schaden pro Datenleck in Deutschland",
  quelle: "IBM Cost of a Data Breach Report 2026",
  link: "https://silicon-saxony.de/?p=542679",
} as const;

export interface VergleichsZeile {
  readonly kriterium: string;
  readonly scanner: string;
  readonly wir: string;
}

export const VERGLEICH: readonly VergleichsZeile[] = [
  { kriterium: "Findet Logik-Fehler (fremde Daten, Rechte)", scanner: "Nein", wir: "Ja, gezielt" },
  { kriterium: "Falsche Alarme", scanner: "Viele, ungeprüft", wir: "Jeder Befund verifiziert" },
  { kriterium: "Prüft KI-Funktionen", scanner: "Nein", wir: "Ja, mit echten Angriffsmustern" },
  { kriterium: "Erklärt, wie man es behebt", scanner: "Allgemein", wir: "Konkret für Ihr System" },
  { kriterium: "Nachweis für Kunden und Versicherer", scanner: "Kaum verwertbar", wir: "Bericht mit Nachtest" },
];

// ─── Pipeline: so wird gefunden (für Laien erklärt) ──────────────────

export interface PipelineStufe {
  readonly titel: string;
  readonly technik: string;             // was technisch passiert
  readonly fuerSie: string;             // was das dem Kunden bringt
  readonly menge: string;               // Größenordnung (bewusst in Worten, keine erfundenen Zahlen)
  readonly breite: number;              // Trichterbreite 0..1 für die Grafik
  readonly chips: readonly string[];    // was die Stufe konkret bearbeitet (aus technik/fuerSie, keine erfundenen Zahlen)
}

export const PIPELINE: readonly PipelineStufe[] = [
  {
    titel: "Erfassen",
    technik: "Automatische Suche nach allem, was von außen erreichbar ist: Subdomains, Seiten, Schnittstellen, Parameter.",
    fuerSie: "Auch vergessene Testsysteme und alte Schnittstellen werden gefunden.",
    menge: "Tausende Einstiegspunkte",
    breite: 1,
    chips: ["Subdomains", "Seiten", "Schnittstellen", "Parameter"],
  },
  {
    titel: "Priorisieren",
    technik: "Ein Bewertungssystem mit 12 Kategorien sortiert nach Risiko: Login, Zahlungen, Datenzugriff zuerst.",
    fuerSie: "Prüfzeit fließt dorthin, wo ein Angriff am meisten Schaden anrichtet.",
    menge: "Hunderte Kandidaten",
    breite: 0.72,
    chips: ["Login ↑", "Zahlungen ↑", "Datenzugriff ↑", "Statik ↓"],
  },
  {
    titel: "Angreifen",
    technik: "Spezialisierte KI-Agenten und manuelle Tests prüfen Rechte, Abläufe und KI-Funktionen wie ein echter Angreifer.",
    fuerSie: "Gefunden wird, was Scanner übersehen: Fehler in der Logik Ihrer Anwendung.",
    menge: "Dutzende Verdachtsfälle",
    breite: 0.46,
    chips: ["KI-Agenten", "Rechte", "Abläufe", "Logik"],
  },
  {
    titel: "Beweisen",
    technik: "Jeder Verdacht muss 12 Prüfschranken bestehen und wird von Hand reproduziert.",
    fuerSie: "Keine falschen Alarme. Nur was wirklich ausnutzbar ist, landet im Bericht.",
    menge: "Wenige echte Befunde",
    breite: 0.26,
    chips: ["12 Prüfschranken", "Hand-Repro", "0 Fehlalarm"],
  },
  {
    titel: "Beheben",
    technik: "Bericht mit Schritt-für-Schritt-Nachweis, konkreter Lösung und Nachtest.",
    fuerSie: "Ihr Team weiß genau, was zu tun ist, und Sie haben den Beleg schwarz auf weiß.",
    menge: "Geschlossene Lücken",
    breite: 0.14,
    chips: ["Nachweis", "Lösung", "Nachtest ✓"],
  },
];
