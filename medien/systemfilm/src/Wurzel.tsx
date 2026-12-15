// ═══════════════════════════════════════════════════════════════════
// WURZEL: Registriert alle Kompositionen des Systemfilm-Projekts.
// Kompositions-IDs nur mit Bindestrich (Remotion verbietet Unterstriche).
// ═══════════════════════════════════════════════════════════════════

import { Composition, Still } from "remotion";
import { BILDRATE, LOOP_BILDER } from "./marke";
import { Systemfilm } from "./Systemfilm";
import { Markenbild } from "./Markenbild";
import { MarkenIntro } from "./MarkenIntro";

const MARKEN_TEXT = {
  zeileOben: "FREE DATA Solutions · Nürnberg",
  titel: "Sicherheit für KI-Systeme\nund Web-Anwendungen",
  unterzeile: "Penetrationstests, KI-Sicherheits-Checks und sichere Automation. Geprüft mit dem Blick des Angreifers.",
  fusszeile: "f3-data-solutions.com",
};

const INTRO_TEXT = {
  zeileOben: "FREE DATA Solutions · Nürnberg",
  wortA: "FREE DATA",
  wortB: "Solutions",
  unterzeile: "Schwachstellen finden, bevor es ein Angreifer tut.",
  fusszeile: "f3-data-solutions.com",
};

const INTRO_BILDER = BILDRATE * 5; // 5 s Marken-Intro

export function Wurzel() {
  return (
    <>
      <Composition
        id="Systemfilm"
        component={Systemfilm}
        durationInFrames={LOOP_BILDER}
        fps={BILDRATE}
        width={1920}
        height={1080}
        defaultProps={{ startwert: 849, rasterStaerke: 0.9 }}
      />
      <Composition
        id="MarkenIntro"
        component={MarkenIntro}
        durationInFrames={INTRO_BILDER}
        fps={BILDRATE}
        width={1920}
        height={1080}
        defaultProps={INTRO_TEXT}
      />
      <Still id="Heldenbild" component={Markenbild} width={1280} height={640} defaultProps={MARKEN_TEXT} />
      <Still id="Vorschaubild" component={Markenbild} width={1200} height={630} defaultProps={MARKEN_TEXT} />
    </>
  );
}
