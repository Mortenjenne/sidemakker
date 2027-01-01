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
  /** Anyone can open this page, so it can't be together with the rest of the teacher's texts. */
  login: {
    title: "Velkommen tilbage",
    email: "E-mail",
    password: "Adgangskode",
    hint: "Vi husker dig på denne enhed.",
    enter: "Log ind",
    empty: "Skriv både din e-mail og din adgangskode.",
    wrong: "E-mail og adgangskode passer ikke sammen. Prøv igen.",
    busy: "Der bliver prøvet mange adgangskoder lige nu. Vent lidt, og prøv igen.",
    failed: "Vi kan ikke svare lige nu. Prøv igen om lidt.",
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
