/**
 * The show's page. The class sees everything on it, so it has a file of its own without a word about
 * rules, locks or chance.
 */
export const daShow = {
  start: "Start",
  preparing: "Gør klar …",
  /** Take turns in the button while the film gets ready. They belong to the jump, not to the seats. */
  gettingReady: ["Tanker flyet …", "Pakker faldskærme …", "Spænder hjelme …", "Tjekker vinden …"],
  notReady: "Planen er ikke klar. Åbn den for at se hvorfor.",
  openPlan: "Åbn planen",
  noAnswer: "Der kom intet svar. Tjek, at du er på nettet, og prøv igen.",
  failed: "Filmen kan ikke vises her.",
  showSeats: "Vis pladserne",
  tryAgain: "Prøv igen",
  inAir: (students: number) => `${students} i luften`,
  and: "+",
  skip: "Til slutningen",
  again: "Se igen",
  close: "Luk",
  map: "Kort: © OpenStreetMap contributors",
};
