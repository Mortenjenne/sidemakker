const list = new Intl.ListFormat("da-DK");

/** Moving and turning the tables. Only for the teacher's page, as the rest of their texts. */
export const daTables = {
  open: "Ret bordene",
  done: "Færdig",
  add: "Nyt bord",
  remove: "Fjern",
  removed: "Bordet er fjernet.",
  removeWhich: (table: number) => `Fjern bord ${table}?`,
  affected: (classes: { name: string; count: number }[]) =>
    `Mister deres plads: ${list.format(classes.map(({ name, count }) => `${count} i ${name}`))}.`,
  cancel: "Annuller",
  full: "Der er ikke plads til et nyt bord.",
  last: "Det sidste bord kan ikke fjernes.",
  occupied: "Bordet er taget i brug i et andet vindue og kan ikke fortrydes.",
  reloadRoom: "Genindlæs siden for at se de nuværende borde og pladser.",
  reload: "Genindlæs siden",
  forAll: "Gælder alle dine klasser i rummet.",
  how: "Træk et bord, eller tryk på det, og flyt eller drej det med knapperne. Tæt på et andet bord klikker det på plads, også når det er drejet. Hver rude er 1\u00a0m.",
  steer: "Brug piletasterne til at gå mellem bordene. Når et bord er valgt, flytter de bordet.",
  choose: "Vælg et bord",
  names: (names: readonly string[]) => list.format(names),
  arrows: { left: "Til venstre", up: "Mod tavlen", down: "Væk fra tavlen", right: "Til højre" },
  chosen: (table: number) => `Bord ${table} er valgt.`,
  cancelled: "Intet bord er valgt.",
  /** `beside` are the tables that it stands together with now. */
  moved: (table: number, beside: readonly number[]) =>
    beside.length === 0
      ? `Bord ${table} er flyttet.`
      : `Bord ${table} er flyttet. Det står sammen med bord ${list.format(beside.map(String))}.`,
  blocked: (table: number) => `Bord ${table} kan ikke komme længere.`,
  turn: "Drej",
  turnHow: "Drej bordet 45 grader med uret",
  /** `isAside` is true if it had to go to another spot to have the space. */
  turned: (table: number, isAside: boolean, beside: readonly number[]) =>
    [
      `Bord ${table} er drejet.`,
      isAside && "Det er rykket, så der er plads.",
      beside.length > 0 && `Det står sammen med bord ${list.format(beside.map(String))}.`,
    ]
      .filter(Boolean)
      .join(" "),
  noSpaceToTurn: (table: number) => `Der er ikke plads til at dreje bord ${table}.`,
  changed: "Bordene er flyttet i et andet vindue. Nu ser du, hvordan de står.",
  failed:
    "Bordene blev ikke gemt. De står sådan her, til du lukker siden. " +
    "Er klassen slettet, eller er du logget ud, så genindlæs siden.",
};
