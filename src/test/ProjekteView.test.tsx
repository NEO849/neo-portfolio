// ═══════════════════════════════════════════════════════════════════
// TEST: ProjekteView — Mehrwert-Block + Vorschau-Bild-Buttons im Detail
// (die separate Bildergalerie-Seite wurde entfernt; Bilder leben jetzt
// in der Projekt-Karte und öffnen die Lightbox).
// ═══════════════════════════════════════════════════════════════════

import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProjekteView from "../views/ProjekteView";
import { PROJEKTE } from "../models/daten";

// Alle aufklappbaren Karten öffnen (Kopf-Button hat aria-expanded="false").
function renderProjekteAufgeklappt() {
  const ergebnis = render(
    <MemoryRouter>
      <ProjekteView />
    </MemoryRouter>,
  );
  screen
    .getAllByRole("button")
    .filter((el) => el.getAttribute("aria-expanded") === "false")
    .forEach((el) => fireEvent.click(el));
  return ergebnis;
}

describe("ProjekteView — Detail", () => {
  it("zeigt für jedes Projekt den Mehrwert-Block 'WAS ES BRINGT'", () => {
    renderProjekteAufgeklappt();
    expect(screen.getAllByText("WAS ES BRINGT")).toHaveLength(PROJEKTE.length);
  });

  it("zeigt je Projekt mit Medien ein Karussell und öffnet die Vollbild-Ansicht", () => {
    renderProjekteAufgeklappt();

    // Ein Karussell je Projekt, das Medien hat (Video und/oder Bilder).
    const mitMedien = PROJEKTE.filter(
      (p) => !!p.video || (p.bilder?.length ?? 0) > 0,
    ).length;
    const karussells = screen.getAllByRole("region", { name: /^Medien von / });
    expect(karussells).toHaveLength(mitMedien);

    // In jsdom feuert der IntersectionObserver nicht → je Karussell bleibt
    // das erste Medium mittig/aktiv und trägt das „Öffnen:"-Label.
    const oeffnen = screen.getAllByRole("button", { name: /^Öffnen:/ });
    expect(oeffnen).toHaveLength(mitMedien);

    // Tap aufs mittige Medium öffnet die Vollbild-Lightbox (role=dialog).
    fireEvent.click(oeffnen[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
