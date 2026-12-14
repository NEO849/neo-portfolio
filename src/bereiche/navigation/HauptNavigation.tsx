// ═══════════════════════════════════════════════════════════════════
// BEREICH: HauptNavigation
// Sticky-Header mit React Router Links, Scroll-Blur und Mobile Menu.
// Kennt die aktive Route und hebt sie visuell hervor.
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect } from "react";
import { NavLink, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { usePortfolioZustand } from "../../zustaende/portfolioZustand";
import { MOBILE_MENU, MOBILE_MENU_EINTRAG } from "../../bewegung/varianten";
import { MobileMenu } from "./MobileMenu";
import { NAV_EINTRAEGE } from "./navKonfiguration";

export function HauptNavigation() {
  const { mobileMenuOffen, mobileMenuToggle } = usePortfolioZustand();
  const [gescrollt, setGescrollt] = useState(false);

  useEffect(() => {
    const handler = () => setGescrollt(window.scrollY > 40);
    window.addEventListener("scroll", handler, { passive: true });
    handler(); // Initialwert setzen
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <>
      <header
        className={`
          fixed top-0 left-0 right-0 z-50
          transition-all duration-500
          ${gescrollt
            ? "bg-grund-950/85 backdrop-blur-2xl border-b border-white/[0.06] shadow-[0_1px_40px_rgba(0,0,0,0.4)]"
            : "bg-transparent"
          }
        `}
      >
        <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo / Markenname */}
          <Link
            to="/"
            className="font-mono text-sm tracking-widest transition-colors duration-200 group"
          >
            <span aria-hidden className="inline-block w-2 h-2 bg-akzent-400 mr-2.5 align-middle" />
            <span className="text-white/90 group-hover:text-white font-semibold">FREE DATA </span>
            <span className="text-white/55 group-hover:text-white/75 transition-colors">Solutions</span>
          </Link>

          {/* Desktop-Navigation */}
          <ul className="hidden lg:flex items-center gap-0.5" role="navigation">
            {NAV_EINTRAEGE.map((eintrag) => eintrag.aufruf ? (
              <li key={eintrag.pfad} className="ml-3">
                <NavLink
                  to={eintrag.pfad}
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-md bg-akzent-400 text-grund-950 hover:bg-akzent-300 transition-colors duration-200"
                >
                  {eintrag.label}
                </NavLink>
              </li>
            ) : (
              <li key={eintrag.pfad}>
                <NavLink
                  to={eintrag.pfad}
                  end={eintrag.pfad === "/"}
                  className={({ isActive }) => `
                    relative px-3 py-2 text-sm rounded-lg
                    transition-colors duration-200
                    ${isActive
                      ? "text-white"
                      : "text-white/45 hover:text-white/80 hover:bg-white/[0.04]"
                    }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {eintrag.label}
                      {isActive && (
                        <motion.div
                          layoutId="nav-indikator"
                          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-px bg-akzent-400"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Hamburger (Mobile) */}
          <button
            onClick={mobileMenuToggle}
            aria-label={mobileMenuOffen ? "Menü schließen" : "Menü öffnen"}
            aria-expanded={mobileMenuOffen}
            className="lg:hidden w-10 h-10 flex flex-col items-center justify-center gap-[5px] rounded-lg hover:bg-white/5 transition"
          >
            <motion.span
              animate={mobileMenuOffen ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
              className="block w-5 h-px bg-white/90 origin-center"
              transition={{ duration: 0.25 }}
            />
            <motion.span
              animate={mobileMenuOffen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              className="block w-5 h-px bg-white/90"
              transition={{ duration: 0.2 }}
            />
            <motion.span
              animate={mobileMenuOffen ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
              className="block w-5 h-px bg-white/90 origin-center"
              transition={{ duration: 0.25 }}
            />
          </button>
        </nav>
      </header>

      {/* Mobile Menu (außerhalb des Headers) */}
      <MobileMenu eintraege={NAV_EINTRAEGE} />
    </>
  );
}
