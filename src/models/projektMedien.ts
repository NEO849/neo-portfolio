// ═══════════════════════════════════════════════════════════════════
// MODELL-HELFER: projektMedienEintraege
//
// Baut die Karussell-Einträge eines Projekts in fester Reihenfolge:
//   1. das Video (falls vorhanden) — Poster als Blur-/Standbild,
//   2. danach alle Bilder.
//
// Inline-Karussell (Projekt-Karte) UND Vollbild-Lightbox verwenden
// dieselbe Liste. So ist der Index identisch: ein Klick aufs i-te
// Inline-Item öffnet in der Lightbox exakt dasselbe Medium (kein Versatz).
// ═══════════════════════════════════════════════════════════════════

import type { ProjektModel } from "./typen";
import type { PeekEintrag } from "../bausteine/PeekKarussell";

export function projektMedienEintraege(
  projekt: ProjektModel,
  akzentFarbe: string,
): PeekEintrag[] {
  const eintraege: PeekEintrag[] = [];

  const video = projekt.video;
  if (video) {
    eintraege.push({
      // Poster dient als scharfes Standbild UND als Blur-Hintergrund.
      quelle: video.poster ?? video.quelle,
      videoQuelle: video.quelle,
      titel: video.titel,
      untertitel: video.text,
      akzentFarbe,
    });
  }

  for (const bild of projekt.bilder ?? []) {
    eintraege.push({
      quelle: bild.quelle,
      titel: bild.titel,
      untertitel: bild.text,
      akzentFarbe,
    });
  }

  return eintraege;
}
