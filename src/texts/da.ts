export const da = {
  language: "da",
  name: "Sidemakker",
  start: {
    title: "Hvor skal du sidde?",
    code: "Klassens kode",
    hint: "Du får koden af din lærer.",
    find: "Find min plads",
    empty: "Skriv klassens kode i feltet først.",
    unknown: "Der er ingen plan med den kode. Tjek den, og prøv igen.",
  },
  plan: {
    title: "Find din plads",
    board: "Tavle",
    everyone: "Alle fra A til Å",
    table: (number: number) => `Bord ${number}`,
    nextTo: (name: string) => `med ${name}`,
    alone: "alene",
    none: "Her er ingen plan",
    noneText: "Der er ingen plan med den kode. Tjek den, og prøv igen.",
  },
  planner: {
    title: "Hvem sidder hvor?",
    seat: "Giv alle en plads",
    again: "Bland igen",
    waiting: (students: number) => `${students} elever venter på en plads.`,
    seated: (students: number) => `Alle ${students} har fået en plads.`,
    seatedButOne: (students: number, alone: string) =>
      `Alle ${students} har fået en plads. ${alone} sidder alene.`,
    saving: "Gemmer …",
    saved: "Gemt.",
    failed: "Planen blev ikke gemt. Den er her, til du lukker siden.",
    retry: "Gem igen",
    missing: (missing: number, seats: number, students: number) =>
      `${missing === 1 ? "En elev mangler" : `${missing} elever mangler`} en plads. ` +
      `Der er ${seats} pladser til ${students} elever, så ingen er blevet flyttet.`,
    impossible: "Reglerne kan ikke alle følges på én gang, så ingen er blevet flyttet.",
  },
  notFound: {
    title: "Her er ingen plads",
    text: "Siden findes ikke. Måske er der en fejl i adressen.",
    back: "Skriv en kode",
  },
  failed: {
    title: "Vi kunne ikke få svar",
    text: "Tjek, at du er på nettet, og prøv igen.",
    back: "Prøv igen",
  },
};
