// ═══════════════════════════════════════════════════════════════════
// VIEW: FirmaHero, Einstieg der Startseite als Firmenauftritt
// Links die Botschaft (HTML, lesbar, SEO), dahinter die interaktive
// Angriffsflächen-Karte: Die Maus führt eine Prüf-Linse über ein Netz aus
// Systemen. Das zeigt in einer Sekunde, was die Firma tut. Das Poster aus
// dem Remotion-Systemfilm liegt darunter (sofort sichtbar, auch ohne JS).
// ═══════════════════════════════════════════════════════════════════

import { lazy, Suspense, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { FIRMA, VERSPRECHEN } from "../../models/firmaDaten";
import { KURVEN } from "../../bewegung/varianten";
import { GlanzTitel } from "../../bewegung/GlanzTitel";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { useMedienAbfrage } from "../../bewegung/hooks/useMedienAbfrage";
import { AngriffsflaechenKarte, type KartenZaehler } from "../../bausteine/AngriffsflaechenKarte";
import { hatWebGL } from "../../bausteine/raum3d/webgl";

// Der 3D-Prüfstand (three.js) wird nur bei Bedarf geladen → eigener Chunk,
// die Startseite bleibt leicht.
const Pruefstand3D = lazy(() => import("../../bausteine/raum3d/Pruefstand3D"));

const einblenden = (verzoegerung: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: verzoegerung, ease: KURVEN.expressiv },
});

export default function FirmaHeroView() {
  const bereichReferenz = useRef<HTMLElement | null>(null);
  const [zaehler, setZaehler] = useState<KartenZaehler>({ gesamt: 0, geprueft: 0, befunde: 0 });
  const bewegungErlaubt = useBewegungErlaubt();
  // Genau EINE Karten-Instanz: ab Tablet als Hintergrund, mobil im Rahmen.
  const istBreit = useMedienAbfrage("(min-width: 768px)");
  // 3D-Prüfstand nur, wenn sinnvoll: breit + Bewegung erlaubt + WebGL da.
  // Sonst die bewährte 2D-Karte (sauberer Fallback, kein leerer Rahmen).
  const dreiD = istBreit && bewegungErlaubt && hatWebGL();
  // Scan-Steuerung: der Knopf stößt im 3D-Prüfstand einen frischen Durchlauf an.
  // Der erste Scan läuft automatisch beim Laden (Token 0), daher Start = läuft.
  const [scanToken, setScanToken] = useState(0);
  const [scanLaeuft, setScanLaeuft] = useState(true);
  const scanStarten = () => {
    if (scanLaeuft) return;
    setScanLaeuft(true);
    setScanToken((n) => n + 1);
  };

  return (
    <section ref={bereichReferenz} id="hero" className="relative min-h-[100svh] flex items-center overflow-hidden pt-24 pb-20">
      {/* Hintergrund: Poster (Remotion) → darüber die Live-Karte. Dekorativ. */}
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <img src="/medien/systemfilm-poster.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-70 max-md:opacity-30" decoding="async" />
        {/* Ab Tablet: 3D-Prüfstand (begehbar) als vollflächiger Hintergrund —
            bei fehlendem WebGL/Reduced-Motion die bewährte 2D-Karte. Mobil: eigener Rahmen unten. */}
        {dreiD ? (
          <div className="absolute inset-0 pointer-events-auto">
            <Suspense fallback={<AngriffsflaechenKarte bereichReferenz={bereichReferenz} beiZaehler={setZaehler} klassen="absolute inset-0" />}>
              <Pruefstand3D
                beiZaehler={setZaehler}
                bewegt={bewegungErlaubt}
                klassen="absolute inset-0"
                scanToken={scanToken}
                beiScanFertig={() => setScanLaeuft(false)}
                fallback={<AngriffsflaechenKarte bereichReferenz={bereichReferenz} beiZaehler={setZaehler} klassen="absolute inset-0" />}
              />
            </Suspense>
          </div>
        ) : istBreit ? (
          <AngriffsflaechenKarte bereichReferenz={bereichReferenz} beiZaehler={setZaehler} klassen="absolute inset-0" />
        ) : null}
        {/* Lesbarkeit: links dunkel, rechts frei für den Film */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,12,11,0.97)_0%,rgba(13,12,11,0.9)_34%,rgba(13,12,11,0.35)_62%,rgba(13,12,11,0)_100%)] max-md:bg-[linear-gradient(180deg,rgba(13,12,11,0.55)_0%,rgba(13,12,11,0.92)_45%,rgba(13,12,11,0.97)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-grund-950 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6">
        <div className="max-w-2xl">
          <motion.p {...einblenden(0.05)} className="font-mono text-[11px] md:text-xs uppercase tracking-[0.22em] text-akzent-400 mb-6 flex items-center gap-3">
            <span className="inline-block w-2 h-2 bg-akzent-400" />
            <span className="max-sm:hidden">{FIRMA.marke} · </span>{FIRMA.zeileOben}
          </motion.p>

          <GlanzTitel
            element="h1"
            sofort
            verzoegerung={0.1}
            glanzDauer={5.5}
            klassen="font-display font-extrabold text-[2.25rem] leading-[1.05] sm:text-5xl md:text-[3.5rem] tracking-[-0.035em] mb-6 max-w-[15ch]"
            kinder={FIRMA.schlagzeile}
          />

          <motion.p {...einblenden(0.22)} className="text-base md:text-lg text-white/70 leading-relaxed max-w-xl mb-9">
            {FIRMA.einleitung}
          </motion.p>

          <motion.div {...einblenden(0.32)} className="flex flex-wrap items-center gap-3 mb-12">
            <Link
              to="/kontakt"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-akzent-400 text-grund-950 font-semibold text-sm border border-akzent-300/40 hover:bg-akzent-300 transition-colors duration-200"
            >
              Erstgespräch vereinbaren
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link
              to="/referenzen"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/15 bg-grund-900/60 text-white/85 font-semibold text-sm hover:border-white/30 hover:text-white transition-colors duration-200"
            >
              Beispiel-Befunde ansehen
            </Link>
          </motion.div>

          <motion.ul {...einblenden(0.42)} className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 max-w-xl border-t border-white/[0.08] pt-6">
            {VERSPRECHEN.map((versprechen) => (
              <li key={versprechen} className="flex items-center gap-3 text-sm text-white/75">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e0a65a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
                {versprechen}
              </li>
            ))}
          </motion.ul>

          {/* Mobil: die Karte als gerahmtes Instrument, gut sichtbar statt hinter dem Text */}
          {!istBreit && (
          <motion.div {...einblenden(0.5)} aria-hidden className="mt-10 border border-white/[0.1] rounded-lg overflow-hidden">
            <div className="h-64 relative">
              <AngriffsflaechenKarte bereichReferenz={bereichReferenz} beiZaehler={setZaehler} klassen="absolute inset-0" />
            </div>
            {bewegungErlaubt && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 border-t border-white/[0.08] bg-grund-900 font-mono text-[11px] text-white/60">
              <span className="text-akzent-400/90 uppercase tracking-[0.16em]">Live-Simulation</span>
              <span>{zaehler.geprueft}/{zaehler.gesamt} geprüft</span>
              <span className="text-akzent-300">{zaehler.befunde} {zaehler.befunde === 1 ? "Befund" : "Befunde"}</span>
            </div>
            )}
          </motion.div>
          )}
        </div>
      </div>

      {/* Live-Zähler: echte Werte aus der Karte, klar als Simulation benannt */}
      {bewegungErlaubt && istBreit && (<>
      <div aria-hidden className="absolute z-10 bottom-6 right-6 flex items-center gap-4 font-mono text-[11px] tracking-wide text-white/55 border border-white/[0.08] bg-grund-950/70 backdrop-blur-sm px-3 py-2 rounded-md">
        <span className="text-akzent-400/90 uppercase tracking-[0.18em]">Live-Simulation</span>
        <span>{zaehler.gesamt} Systeme</span>
        <span className="text-white/80">{zaehler.geprueft} geprüft</span>
        <span className="text-akzent-300">{zaehler.befunde} {zaehler.befunde === 1 ? "Befund" : "Befunde"}</span>
      </div>
      <p aria-hidden className="absolute z-10 bottom-6 left-6 font-mono text-[11px] text-white/35">
        {dreiD ? "Ziehen: 3D-Prüfstand drehen · Knoten anvisieren" : "Maus bewegen: Prüfbereich steuern"}
      </p>
      {dreiD && (
        <button
          type="button"
          onClick={scanStarten}
          disabled={scanLaeuft}
          className="absolute z-10 bottom-16 left-6 inline-flex items-center gap-2 rounded-md border border-akzent-400/40 bg-grund-950/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-akzent-200 backdrop-blur-sm transition-colors hover:border-akzent-400/80 hover:text-white disabled:cursor-default disabled:opacity-60"
        >
          <span className={`inline-block w-1.5 h-1.5 bg-akzent-400 ${scanLaeuft ? "glow-atmen" : ""}`} />
          {scanLaeuft ? "Scan läuft …" : "Scan starten"}
        </button>
      )}
      </>)}
    </section>
  );
}
