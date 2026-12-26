// ═══════════════════════════════════════════════════════════════════
// BAUSTEIN: Trichter3D, die Prüf-Pipeline als Wirbel aus Lichtpunkten
// Verbindet React mit der Szene (raum3d/trichter/*). Ohne WebGL oder bei
// Ausfall springt der gezeichnete Trichter (TrichterLebend) ein.
// Rein dekorativ: Steuerung und Texte liegen als echtes DOM daneben.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from "react";
import TrichterLebend from "../TrichterLebend";
import { hatWebGL } from "./webgl";
import { starteTrichter, type TrichterSteuerung } from "./trichter/trichterSzene";

interface Eigenschaften {
  aktiv: number;
  bewegt: boolean;
  breiten: readonly number[];
}

export default function Trichter3D({ aktiv, bewegt, breiten }: Eigenschaften) {
  const [ausgefallen, setAusgefallen] = useState(() => !hatWebGL());
  const huelle = useRef<HTMLDivElement>(null);
  const steuerung = useRef<TrichterSteuerung | null>(null);
  const aktivRef = useRef(aktiv);

  useEffect(() => {
    if (ausgefallen || !huelle.current) return;
    try {
      steuerung.current = starteTrichter(huelle.current, {
        stufe: aktivRef.current, ruhig: !bewegt, beiAusfall: () => setAusgefallen(true),
      });
    } catch {
      setAusgefallen(true);
    }
    return () => {
      steuerung.current?.beenden();
      steuerung.current = null;
    };
  }, [ausgefallen, bewegt]);

  useEffect(() => {
    aktivRef.current = aktiv;
    steuerung.current?.zeigeStufe(aktiv);
  }, [aktiv]);

  if (ausgefallen) return <TrichterLebend aktiv={aktiv} bewegt={bewegt} breiten={breiten} klassen="absolute inset-0 w-full h-full" />;
  return <div ref={huelle} aria-hidden="true" className="absolute inset-0 overflow-hidden" />;
}
