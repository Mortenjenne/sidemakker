/** Only for the teacher's page, so that no student is ever sent a word about rules. */
export const daTeacher = {
  title: "Hvem sidder hvor?",
  classes: "Klasser",
  classTabs: "Faner for klassen",
  planTab: "Plan",
  studentsTab: "Elever",
  closeClasses: "Luk klasser",
  noStudents: "Der er ingen elever i klassen endnu.",
  logOut: "Log ud",
  noClasses: {
    title: "Du har ingen klasser endnu",
    text: "Når du får din første klasse, åbner den her.",
  },
  seat: "Giv alle en plads",
  again: "Bland igen",
  waiting: (students: number) => `${students} elever venter på en plads.`,
  seated: (students: number) => `Alle ${students} har fået en plads.`,
  seatedButOne: (students: number, alone: string) =>
    `Alle ${students} har fået en plads. ${alone} sidder alene.`,
  saveBeforeLeaving: "Gem planen, før du skifter klasse eller fane.",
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
  notPublished: "Planen blev ikke udgivet",
  maybePublished: "Måske blev den ikke udgivet",
  open: "Se siden",
  missing: (missing: number, seats: number, students: number) =>
    `${missing === 1 ? "En elev mangler" : `${missing} elever mangler`} en plads. ` +
    `Der er ${seats} pladser til ${students} elever, så ingen er blevet flyttet.`,
  impossible: "Reglerne kan ikke alle følges på én gang, så ingen er blevet flyttet.",
};
