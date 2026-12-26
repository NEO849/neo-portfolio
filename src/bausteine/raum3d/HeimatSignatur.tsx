// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: HeimatSignatur, die Signatur-Animation der Startseite
// "Die vermessene Stadt": Nürnbergs Altstadt mit Kaiserburg setzt sich aus
// Zehntausenden Lichtpunkten zusammen wie ein Laserscan. Danach läuft das
// Leistungsversprechen als Szene: Angriff → Lücke gefunden → geschlossen.
// Klick auf die Stadt oder der Knopf im Hero löst einen Angriff aus.
//
// Diese Datei verbindet nur React mit der Szene (raum3d/stadt/*):
//   reduzierte Bewegung → ein fertiges Standbild derselben Stadt
//   kein WebGL / Ausfall → vorgerechnetes Bild (public/medien/heimat)
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from "react";
import { hatWebGL } from "./webgl";
import { useBewegungErlaubt } from "../../bewegung/hooks/useBewegungErlaubt";
import { useMedienAbfrage } from "../../bewegung/hooks/useMedienAbfrage";
import { starteStadt, type Marke, type StadtSteuerung } from "./stadt/stadtSzene";
import { PHASEN_TEXT, type Phase } from "./stadt/ablauf";

interface Props {
  klassen?: string;
  /** Jede Erhöhung löst einen Angriff auf ein zufälliges Ziel aus. */
  ausloeser?: number;
  /** Meldet, ob die bewegte Szene läuft (nur dann ergibt der Knopf Sinn). */
  beiBereit?: (bereit: boolean) => void;
}

export default function HeimatSignatur({ klassen = "", ausloeser = 0, beiBereit }: Props) {
  const bewegungErlaubt = useBewegungErlaubt();
  const schmal = useMedienAbfrage("(max-width: 767px)");
  const [ausgefallen, setAusgefallen] = useState(() => !hatWebGL());
  const [phase, setPhase] = useState<Phase>("ruhe");
  const [nachLinks, setNachLinks] = useState(false);
  const huelle = useRef<HTMLDivElement>(null);
  const schild = useRef<HTMLDivElement>(null);
  const steuerung = useRef<StadtSteuerung | null>(null);

  useEffect(() => {
    if (ausgefallen || !huelle.current) return;
    // Position direkt ins DOM, nur der seltene Phasenwechsel geht durch React
    const beiMarke = ({ phase: neu, x, y, nachLinks: links }: Marke) => {
      setPhase(neu);
      setNachLinks(links);
      if (schild.current) schild.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    try {
      steuerung.current = starteStadt(huelle.current, {
        schmal, ruhig: !bewegungErlaubt, beiMarke, beiAusfall: () => setAusgefallen(true),
      });
    } catch {
      setAusgefallen(true);
    }
    beiBereit?.(steuerung.current !== null && bewegungErlaubt);
    return () => {
      beiBereit?.(false);
      steuerung.current?.beenden();
      steuerung.current = null;
      setPhase("ruhe");
    };
  }, [ausgefallen, beiBereit, bewegungErlaubt, schmal]);

  useEffect(() => {
    if (ausloeser > 0) steuerung.current?.angriff();
  }, [ausloeser]);

  if (ausgefallen) {
    return (
      <picture>
        <source media="(max-width: 767px)" srcSet="/medien/heimat/stadt-schmal.webp" />
        <img src="/medien/heimat/stadt-breit.webp" alt="" className={`${klassen} h-full w-full object-cover object-top`} />
      </picture>
    );
  }

  return (
    <div
      ref={huelle}
      className={`${klassen} overflow-hidden`}
      onClick={(e) => steuerung.current?.angriff({ x: e.clientX, y: e.clientY })}
    >
      <div ref={schild} className="absolute left-0 top-0 z-10 pointer-events-none">
        {phase !== "ruhe" && phase !== "anflug" && (
          <div key={phase} className="absolute bottom-0 left-0 animate-einblenden motion-reduce:animate-none">
            <span className={`absolute bottom-0 left-0 h-14 w-px ${phase === "offen" ? "bg-signal-rot" : "bg-akzent-300"}`} />
            <span
              className={`absolute bottom-14 ${nachLinks ? "right-0" : "left-0"} whitespace-nowrap border bg-grund-950 px-2.5 py-1.5 font-mono text-xs ${
                phase === "offen" ? "border-signal-rot/60 text-signal-rot" : "border-akzent-300/60 text-akzent-200"
              }`}
            >
              {PHASEN_TEXT[phase]}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
