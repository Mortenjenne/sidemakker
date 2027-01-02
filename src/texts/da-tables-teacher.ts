/** Moving the tables. Only for the teacher's page, as the rest of their texts. */
export const daTables = {
  open: "Ret bordene",
  done: "Færdig",
  forAll: "Gælder alle dine klasser i rummet.",
  how: "Træk et bord, eller tryk på det og flyt det med pilene. Hver rude er 1\u00a0m.",
  steer: "Brug piletasterne til at gå mellem bordene. Når et bord er valgt, flytter de bordet.",
  choose: "Vælg et bord",
  arrows: { left: "Til venstre", up: "Mod tavlen", down: "Væk fra tavlen", right: "Til højre" },
  chosen: (table: number) => `Bord ${table} er valgt.`,
  cancelled: "Intet bord er valgt.",
  moved: (table: number) => `Bord ${table} er flyttet.`,
  blocked: (table: number) => `Bord ${table} kan ikke komme længere.`,
  changed: "Bordene er flyttet i et andet vindue. Nu ser du, hvordan de står.",
  failed:
    "Bordene blev ikke gemt. De står sådan her, til du lukker siden. " +
    "Er klassen slettet, eller er du logget ud, så genindlæs siden.",
};
