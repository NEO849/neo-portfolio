// ═══════════════════════════════════════════════════════════════════
// BEREICH: Fusszeile
// Seitenfuß mit Links, Copyright und Social-Profilen.
// ═══════════════════════════════════════════════════════════════════

import { Link, NavLink } from "react-router-dom";
import { aktuellesJahr } from "../../hilfsmittel/formatierung";
import { PERSOENLICH } from "../../models/daten";
import { NAV_EINTRAEGE } from "../navigation/navKonfiguration";

const SOZIALE_LINKS = [
  { url: PERSOENLICH.github, label: "GitHub", kurz: "NEO849" },
];

export function Fusszeile() {
  return (
    <footer className="border-t border-white/[0.06] mt-8">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">

          {/* Marke */}
          <div>
            <Link
              to="/"
              className="inline-block mb-4 opacity-90 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 focus-visible:outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-akzent-400/60"
            >
              {/* Wortmarke als Text (statt altem Logo-SVG im Azur-Ton): gleiche Marke wie im Kopf */}
              <span className="font-mono text-sm tracking-widest">
                <span aria-hidden className="inline-block w-2 h-2 bg-akzent-400 mr-2.5 align-middle" />
                <span className="text-white/90 font-semibold">FREE DATA </span>
                <span className="text-white/55">Solutions</span>
              </span>
            </Link>
            <p className="text-xs text-white/70 leading-relaxed max-w-xs">
              Penetrationstests, KI-Sicherheit und sichere Automation.<br />
              Inhabergeführt aus Nürnberg, remote im DACH-Raum.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <p className="font-mono text-xs text-white/60 mb-3 uppercase tracking-widest">
              Navigation
            </p>
            <ul className="space-y-2">
              {NAV_EINTRAEGE.map((link) => (
                <li key={link.pfad}>
                  <NavLink
                    to={link.pfad}
                    end={link.pfad === "/"}
                    className={({ isActive }) =>
                      `text-sm transition-colors duration-200 focus-visible:outline-none ${
                        isActive
                          ? "text-akzent-400 font-medium"
                          : "text-white/80 hover:text-akzent-400 focus-visible:text-akzent-400"
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Soziale Links */}
          <div>
            <p className="font-mono text-xs text-white/60 mb-3 uppercase tracking-widest">
              Profile
            </p>
            <ul className="space-y-2">
              {SOZIALE_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-white/80 hover:text-akzent-400 transition-colors duration-200 group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/20 group-hover:bg-akzent-400 transition-colors" />
                    <span>{link.label}</span>
                    <span className="font-mono text-xs text-white/60">({link.kurz})</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright-Zeile */}
        <div className="pt-8 border-t border-white/[0.05] flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/55 font-mono">
            <span className="text-akzent-400">© {aktuellesJahr()} {PERSOENLICH.firma}</span>
            {" · Inhaber "}{PERSOENLICH.name}
          </p>
          <p className="text-xs text-white/60 font-mono flex items-center gap-3">
            <Link to="/impressum" className="hover:text-akzent-400 transition-colors">Impressum</Link>
            <span className="text-white/20">·</span>
            <Link to="/datenschutz" className="hover:text-akzent-400 transition-colors">Datenschutz</Link>
            <span className="text-white/20">·</span>
            <Link to="/agb" className="hover:text-akzent-400 transition-colors">AGB</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
