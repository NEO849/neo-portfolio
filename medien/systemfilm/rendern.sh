#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════
# SKRIPT: rendern.sh — Systemfilm + Standbilder in einem Lauf erzeugen
#
# Ablauf (jede Stufe protokolliert, jeder Fehler bricht mit Klartext ab):
#   1. Werkzeuge prüfen (node, ffmpeg, Browser)
#   2. Systemfilm rendern (Remotion, H.264, Rohfassung)
#   3. Web-Fassung kodieren (ffmpeg, 1600x900, ohne Ton, faststart)
#   4. Poster aus Bild 0 ziehen (identisch zum Loop-Start → kein Flackern)
#   5. Standbilder rendern (README-Hero, Social-Vorschau)
#   6. Abnahme: Dateien existieren, Größe > 0, Dauer stimmt
#
# Aufruf:  bash rendern.sh            (Ausgabe nach ../../public/medien)
# Umgebung: BROWSER_PFAD=/pfad/zu/chrome  (optional, sonst Auto-Erkennung)
# ═══════════════════════════════════════════════════════════════════
set -Eeuo pipefail

SKRIPT_ORDNER="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SKRIPT_ORDNER"   # von überall aufrufbar (Repo-Root, CI, Cron)
ZIEL_ORDNER="${ZIEL_ORDNER:-$SKRIPT_ORDNER/../../public/medien}"   # Poster + Standbilder (von der Webseite genutzt)
FILM_ORDNER="${FILM_ORDNER:-$SKRIPT_ORDNER/export}"                 # Film (Social, README, Präsentation)
ARBEIT_ORDNER="$SKRIPT_ORDNER/ausgabe"
PROTOKOLL_DATEI="$ARBEIT_ORDNER/render.log"

mkdir -p "$ZIEL_ORDNER" "$FILM_ORDNER" "$ARBEIT_ORDNER"
: > "$PROTOKOLL_DATEI"

# ── Protokoll-Helfer: Zeitstempel + Stufe + Meldung, Konsole UND Datei ──
protokoll() {
  local stufe="$1"; shift
  printf '%s [%-5s] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$stufe" "$*" | tee -a "$PROTOKOLL_DATEI" >&2
}

# ── Zentrale Fehlerbehandlung: Zeile + Befehl + Exit-Code, nie stilles Scheitern ──
bei_fehler() {
  local rueckgabe=$? zeile=$1 befehl=$2
  protokoll FEHLER "Abbruch in Zeile $zeile (Exit $rueckgabe): $befehl"
  protokoll FEHLER "Vollständiges Protokoll: $PROTOKOLL_DATEI"
  exit "$rueckgabe"
}
trap 'bei_fehler $LINENO "$BASH_COMMAND"' ERR

pruefe_werkzeug() {
  command -v "$1" >/dev/null 2>&1 || { protokoll FEHLER "Werkzeug fehlt: $1"; exit 127; }
  protokoll INFO "Werkzeug ok: $1 ($(command -v "$1"))"
}

# ── 1. Werkzeuge ───────────────────────────────────────────────────
pruefe_werkzeug node
pruefe_werkzeug ffmpeg
pruefe_werkzeug ffprobe

BROWSER_PFAD="${BROWSER_PFAD:-}"
if [[ -z "$BROWSER_PFAD" ]]; then
  for kandidat in google-chrome chromium chromium-browser; do
    if command -v "$kandidat" >/dev/null 2>&1; then BROWSER_PFAD="$(command -v "$kandidat")"; break; fi
  done
fi
BROWSER_ARGUMENT=()
if [[ -n "$BROWSER_PFAD" ]]; then
  BROWSER_ARGUMENT=(--browser-executable="$BROWSER_PFAD")
  protokoll INFO "Browser: $BROWSER_PFAD"
else
  protokoll WARN "Kein lokaler Browser gefunden: Remotion lädt chrome-headless-shell (Netz nötig)"
fi

KERNE="$(nproc 2>/dev/null || echo 2)"
REMOTION=("$SKRIPT_ORDNER/node_modules/.bin/remotion")

# ── 2. Systemfilm rendern ──────────────────────────────────────────
protokoll INFO "Rendere Komposition 'Systemfilm' (Kerne: $KERNE)"
START=$(date +%s)
"${REMOTION[@]}" render src/index.ts Systemfilm "$ARBEIT_ORDNER/systemfilm-roh.mp4" \
  --codec=h264 --crf=16 --concurrency="$KERNE" --log=warn "${BROWSER_ARGUMENT[@]}" \
  2>&1 | tee -a "$PROTOKOLL_DATEI"
protokoll INFO "Render fertig in $(( $(date +%s) - START )) s"

# ── 3. Web-Fassung ─────────────────────────────────────────────────
protokoll INFO "Kodiere Web-Fassung (1600x900, H.264, ohne Ton)"
ffmpeg -y -loglevel error -i "$ARBEIT_ORDNER/systemfilm-roh.mp4" \
  -vf "scale=1600:900:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset veryfast -crf 27 -profile:v high -level 4.0 \
  -an -movflags +faststart \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  "$FILM_ORDNER/systemfilm.mp4"

# ── 4. Poster ──────────────────────────────────────────────────────
protokoll INFO "Ziehe Poster aus Bild 0"
ffmpeg -y -loglevel error -i "$ARBEIT_ORDNER/systemfilm-roh.mp4" -frames:v 1 \
  -vf "scale=1600:900:flags=lanczos" -q:v 4 "$ZIEL_ORDNER/systemfilm-poster.jpg"

# ── 5. Standbilder ─────────────────────────────────────────────────
protokoll INFO "Rendere Standbilder (Heldenbild, Vorschaubild)"
"${REMOTION[@]}" still src/index.ts Heldenbild "$ZIEL_ORDNER/heldenbild.png" --log=warn "${BROWSER_ARGUMENT[@]}" 2>&1 | tee -a "$PROTOKOLL_DATEI"
"${REMOTION[@]}" still src/index.ts Vorschaubild "$ZIEL_ORDNER/vorschaubild.png" --log=warn "${BROWSER_ARGUMENT[@]}" 2>&1 | tee -a "$PROTOKOLL_DATEI"

# ── 6. Abnahme ─────────────────────────────────────────────────────
for pfad in "$FILM_ORDNER/systemfilm.mp4" "$ZIEL_ORDNER/systemfilm-poster.jpg" "$ZIEL_ORDNER/heldenbild.png" "$ZIEL_ORDNER/vorschaubild.png"; do
  datei="$(basename "$pfad")"
  [[ -s "$pfad" ]] || { protokoll FEHLER "Ausgabe fehlt oder leer: $pfad"; exit 1; }
  protokoll OK "$datei: $(du -h "$pfad" | cut -f1)"
done
DAUER="$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$FILM_ORDNER/systemfilm.mp4")"
# Harte Prüfung: Loop muss 12 s ± 1 Bild (1/30 s) lang sein, sonst springt er.
if ! awk -v ist="$DAUER" 'BEGIN { abw = ist - 12; if (abw < 0) abw = -abw; exit !(abw <= 0.034) }'; then
  protokoll FEHLER "Systemfilm-Dauer ${DAUER}s weicht von 12s ab (Loop wäre nicht nahtlos)"
  exit 1
fi
protokoll OK "Systemfilm-Dauer: ${DAUER}s (Soll: 12s, Toleranz 1 Bild)"
protokoll OK "Fertig. Ausgabe: $ZIEL_ORDNER"
