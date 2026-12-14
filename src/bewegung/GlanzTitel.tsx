// ═══════════════════════════════════════════════════════════════════
// BEWEGUNG: GlanzTitel, Standard-Titel der Webseite
//
// Zwei Effekte in einer Komponente:
//   1. Enthüllung: Der Titel wird beim ersten Sichtbarwerden von links nach
//      rechts freigelegt (clip-path + leichte Aufwärtsbewegung). Nur
//      transform/clip-path, kein Layout-Sprung, kein Blur auf großen Flächen.
//   2. Spiegel-Glanz: danach gleitet periodisch ein heller Reflex über die
//      Schrift (CSS-Klasse .glanz-text, animiert nur background-position).
//
// Bei prefers-reduced-motion: Titel sofort sichtbar, kein Glanz.
// Eine Quelle für alle Titel → überall exakt gleiche Wirkung.
// ═══════════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";
import { useBewegungErlaubt } from "./hooks/useBewegungErlaubt";
import { KURVEN } from "./varianten";

type TitelElement = "h1" | "h2" | "h3";

interface GlanzTitelEigenschaften {
  kinder: ReactNode;
  element?: TitelElement;
  klassen?: string;
  /** Verzögerung der Enthüllung in Sekunden. */
  verzoegerung?: number;
  /** true = beim Laden enthüllen (Hero), false = beim Hineinscrollen. */
  sofort?: boolean;
  /** Dauer eines Glanz-Durchlaufs in Sekunden. */
  glanzDauer?: number;
}

const BEWEGTE_ELEMENTE = { h1: motion.h1, h2: motion.h2, h3: motion.h3 } as const;

export function GlanzTitel({
  kinder,
  element = "h2",
  klassen = "",
  verzoegerung = 0,
  sofort = false,
  glanzDauer = 6,
}: GlanzTitelEigenschaften) {
  const bewegungErlaubt = useBewegungErlaubt();
  const Element = BEWEGTE_ELEMENTE[element];

  if (!bewegungErlaubt) {
    const Ruhig = element;
    return <Ruhig className={`text-white ${klassen}`}>{kinder}</Ruhig>;
  }

  const zustandVorher = { clipPath: "inset(-10% 100% -20% 0)", y: 18, opacity: 0.001 };
  const zustandNachher = { clipPath: "inset(-10% -2% -20% 0)", y: 0, opacity: 1 };
  const uebergang = { duration: 1.05, delay: verzoegerung, ease: KURVEN.expressiv };

  return (
    <Element
      className={`glanz-text ${klassen}`}
      style={{ "--glanz-dauer": `${glanzDauer}s` } as CSSProperties}
      initial={zustandVorher}
      {...(sofort
        ? { animate: zustandNachher }
        : { whileInView: zustandNachher, viewport: { once: true, margin: "-70px" } })}
      transition={uebergang}
    >
      {kinder}
    </Element>
  );
}
