// ═══════════════════════════════════════════════════════
// SEITE: ImpressumSeite, Route: /impressum
// Pflichtangaben nach § 5 DDG.
// ═══════════════════════════════════════════════════════

import { GlanzTitel } from "../bewegung/GlanzTitel";
import { motion } from "framer-motion";
import { SEITEN_EINGANG } from "../bewegung/varianten";
import { SeitenMeta } from "../bausteine/SeitenMeta";
import { PERSOENLICH } from "../models/daten";

export default function ImpressumSeite() {
  return (
    <>
      <SeitenMeta titel="Impressum" beschreibung="Impressum und Anbieterkennzeichnung nach § 5 DDG für FREE DATA Solutions, Michael Fleps." pfad="/impressum" />
      <motion.div variants={SEITEN_EINGANG} initial="versteckt" animate="sichtbar" exit="verlassen" className="pt-24 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <GlanzTitel element="h1" sofort klassen="font-display text-2xl md:text-[2rem] font-bold mb-8" kinder="Impressum" />

          <div className="space-y-6 text-sm leading-relaxed text-white/70">
            <p>
              Dieses Impressum gilt auch für den YouTube-Kanal „Glutpunkt“:{" "}
              <a
                href="https://www.youtube.com/@glutpunkt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-akzent-400 hover:text-akzent-300 transition-colors break-words"
              >
                https://www.youtube.com/@glutpunkt
              </a>
            </p>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Angaben gemäß § 5 DDG</h2>
              <div className="flex items-start gap-5">
                {/* Kleines Inhaber-Foto: zeigt, wer verantwortlich ist, ohne die Startseite zur Bewerbung zu machen */}
                <img
                  src="/profilbild.jpg"
                  alt={`${PERSOENLICH.name}, Inhaber`}
                  width={72}
                  height={72}
                  loading="lazy"
                  decoding="async"
                  className="w-[72px] h-[72px] rounded-md object-cover border border-white/10 flex-shrink-0"
                  onError={(ereignis) => { (ereignis.target as HTMLImageElement).style.display = "none"; }}
                />
                <p>
                  {PERSOENLICH.name} (Inhaber)<br />
                  {PERSOENLICH.firma}<br />
                  {PERSOENLICH.strasse}<br />
                  {PERSOENLICH.plzOrt}<br />
                  Deutschland
                </p>
              </div>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Kontakt</h2>
              <p>E-Mail: {PERSOENLICH.email}<br />Telefon: {PERSOENLICH.telefon}</p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Umsatzsteuer</h2>
              <p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: DE459129384</p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Verantwortlich i. S. d. § 18 Abs. 2 MStV</h2>
              <p>{PERSOENLICH.name} (Anschrift wie oben).</p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-white mb-2">Verbraucherstreitbeilegung</h2>
              <p>
                Ich bin nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen.
              </p>
            </section>
          </div>
        </div>
      </motion.div>
    </>
  );
}
