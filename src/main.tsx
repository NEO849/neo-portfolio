// ═══════════════════════════════════════════════════════════════════
// EINSTIEGSPUNKT: main.tsx
// Hier startet die gesamte Anwendung.
// BrowserRouter umschließt alles, Router muss am äußersten Rand sein.
// ═══════════════════════════════════════════════════════════════════

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { Anbieter } from "./app/Anbieter";
import App from "./app/App";
import { starteFehlerUeberwachung } from "./dienste/fehlerUeberwachung";
import { protokollFuer } from "./dienste/protokoll";
import "./gestaltung/schriften.ts";
import "./gestaltung/global.css";

// Globale Fehlerüberwachung ZUERST starten, damit auch Fehler beim ersten
// Rendern protokolliert werden. Enthält auch die Stale-Chunk-Selbstheilung
// (vite:preloadError → einmaliger, Loop-geschützter Hard-Reload).
starteFehlerUeberwachung();
const log = protokollFuer("start");

// Vorschau-Builds (z. B. als statische Vorschau ohne Server-Rewrites) nutzen
// Hash-Routing: VITE_ROUTER=hash. Produktion bleibt bei sauberen URLs.
const Router = import.meta.env.VITE_ROUTER === "hash" ? HashRouter : BrowserRouter;

const wurzelElement = document.getElementById("root");
if (!wurzelElement) {
  const referenz = log.fehler("Root-Element #root fehlt im HTML: App kann nicht starten");
  throw new Error(`Root-Element nicht gefunden (${referenz})`);
}
log.info("App startet", { router: import.meta.env.VITE_ROUTER === "hash" ? "hash" : "browser" });

createRoot(wurzelElement).render(
  <StrictMode>
    <Router>
      <Anbieter>
        <App />
      </Anbieter>
    </Router>
  </StrictMode>
);
