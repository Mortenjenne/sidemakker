export const da = {
  language: "da",
  name: "Sidemakker",
  start: {
    title: "Hvor skal du sidde?",
    code: "Klassens kode",
    hint: "Du får koden af din lærer.",
    find: "Find min plads",
    empty: "Skriv klassens kode i feltet først.",
    failed: "Vi kan ikke hente planen lige nu. Prøv igen om lidt.",
    busy: "Der bliver prøvet mange koder lige nu. Vent lidt, og prøv igen.",
    unknown: "Der er ingen plan med den kode. Tjek den, og prøv igen.",
  },
  plan: {
    title: "Find din plads",
    board: "Tavle",
    everyone: "Alle fra A til Å",
    table: (number: number) => `Bord ${number}`,
    nextTo: (name: string) => `med ${name}`,
    alone: "alene",
    none: {
      title: "Her er ingen plan",
      text: "Der er ingen plan med den kode. Tjek den, og prøv igen.",
    },
    busy: {
      title: "Vent et øjeblik",
      text: "Der bliver prøvet mange koder lige nu. Prøv igen om lidt.",
    },
    failed: {
      title: "Vi kan ikke hente planen",
      text: "Det er ikke dig, der har gjort noget forkert. Prøv igen om lidt.",
    },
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
    hidden: "Eleverne kan ikke se planen endnu.",
    outdated: "Eleverne ser den gamle plan",
    visible: "Eleverne kan se planen med koden",
    publish: "Udgiv",
    publishAgain: "Udgiv igen",
    publishing: "Udgiver …",
    notPublished: "Planen blev ikke udgivet. Prøv igen.",
    open: "Se siden",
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
