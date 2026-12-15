// ═══════════════════════════════════════════════════════════════════
// LOGIK: Preise & Einführungsaktion (rein, testbar, ohne DOM)
// Alle Datumsvergleiche in LOKALER Zeit (Kunde in DE): Ein Datum wie
// "2027-03-31" gilt bis Ende dieses Tages, nicht bis 01:00 UTC.
// ═══════════════════════════════════════════════════════════════════

/** "2027-03-31" → lokales Date um 00:00 (bewusst NICHT new Date(string) = UTC). */
export function lokalesDatum(isoTag: string): Date {
  const [jahr, monat, tag] = isoTag.split("-").map(Number);
  return new Date(jahr, (monat ?? 1) - 1, tag ?? 1);
}

/** Läuft die Aktion am Stichtag? Start inklusive, Ende inklusive (ganzer Tag). */
export function aktionLaeuft(jetzt: Date, startTag: string, endTag: string): boolean {
  const start = lokalesDatum(startTag);
  const endeExklusiv = lokalesDatum(endTag);
  endeExklusiv.setDate(endeExklusiv.getDate() + 1);
  return jetzt >= start && jetzt < endeExklusiv;
}

/** Ganze Resttage bis Aktionsende (inkl. heute), nie negativ. */
export function restTage(jetzt: Date, endTag: string): number {
  const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
  const ende = lokalesDatum(endTag);
  const differenz = Math.round((ende.getTime() - heute.getTime()) / 86_400_000) + 1;
  return Math.max(0, differenz);
}

/** Rabattierter Preis, auf volle 5 € kaufmännisch gerundet (glatte Preise). */
export function rabattPreis(listenpreis: number, prozent: number): number {
  if (prozent <= 0) return listenpreis;
  return Math.round((listenpreis * (1 - prozent / 100)) / 5) * 5;
}

const EURO = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function euro(betrag: number): string {
  return EURO.format(betrag);
}

/** "31.03.2027" aus "2027-03-31" (für die Pflichtangabe des Aktionszeitraums). */
export function deutschesDatum(isoTag: string): string {
  const [jahr, monat, tag] = isoTag.split("-");
  return `${tag}.${monat}.${jahr}`;
}

/** Große Beträge kompakt: 4250000 → "4,25 Mio. €". */
export function euroKompakt(betrag: number): string {
  if (betrag >= 1_000_000) {
    return `${(betrag / 1_000_000).toLocaleString("de-DE", { maximumFractionDigits: 2 })} Mio. €`;
  }
  return euro(betrag);
}
