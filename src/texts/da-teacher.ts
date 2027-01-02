import { daMoving } from "./da-moving-teacher";
import { daTables } from "./da-tables-teacher";

/** Only for the teacher's page, so that no student is ever sent a word about rules. */
export const daTeacher = {
  title: "Hvem sidder hvor?",
  classes: "Klasser",
  classTabs: "Faner for klassen",
  planTab: "Plan",
  studentsTab: "Elever",
  rulesTab: "Regler",
  closeClasses: "Luk klasser",
  expandClasses: "Udvid klasselisten",
  foldClasses: "Fold klasselisten sammen",
  noStudents: "Der er ingen elever i klassen endnu.",
  logOut: "Log ud",
  loggedInAs: "Logget ind som",
  classMenu: (name: string) => `Mere om ${name}`,
  deletion: {
    start: "Slet klassen",
    question: (name: string) => `Slet ${name}?`,
    consequence:
      "Elever, regler og planer bliver slettet med det samme, og koden til elevernes side holder op med at virke. Det kan ikke fortrydes.",
    backups: "Sikkerhedskopierne har stadig klassen, indtil de ældste af dem bliver fjernet.",
    write: (name: string) => `Skriv ${name} for at slette klassen`,
    cancel: "Annuller",
    deleting: "Sletter …",
    done: (name: string) => `${name} er slettet.`,
    otherName: "Det er ikke klassens navn. Der er ikke slettet noget.",
    refused:
      "Det kunne ikke lade sig gøre. Klassen er måske allerede slettet, eller du er logget ud. Genindlæs siden.",
    noAnswer: "Der kom intet svar, så klassen er måske slettet. Prøv igen.",
  },
  noClasses: {
    title: "Du har ingen klasser endnu",
    text: "Indsæt en liste med fornavne, så kan du give alle en plads.",
  },
  newClass: {
    title: "Ny klasse",
    onlyMadeUp: "Brug kun opdigtede navne. Appen er ikke klar til rigtige elever endnu.",
    name: "Klassens navn",
    students: "Elevernes fornavne",
    studentsHelp: "Ét på hver linje, eller med komma eller tabulator imellem.",
    count: (students: number) => (students === 1 ? "1 elev" : `${students} elever`),
    look: (names: number) => `${names === 1 ? "Et navn" : `${names} navne`} skal ses efter.`,
    fullName: "Ligner et fuldt navn. Her bruger vi kun fornavne.",
    alike: "Flere hedder det samme. Giv hver et bogstav, for eksempel Emma K og Emma S.",
    tooLong: "Navnet er for langt.",
    use: (name: string) => `Brug ${name}`,
    keep: (name: string) => `${name} er et fornavn`,
    correct: (name: string) => `Ret ${name}`,
    columns: "Er efternavnene kommet med?",
    columnsHelp: "Der er flere navne på de fleste linjer, og her bruger vi kun fornavne.",
    joinColumns: "Ja, hver linje er én elev",
    keepColumns: "Nej, alle er fornavne",
    useAll: "Brug alle forslag",
    save: "Gem klassen",
    saving: "Gemmer …",
    noName: "Giv klassen et navn.",
    longName: "Klassens navn er for langt.",
    noStudents: "Skriv mindst ét fornavn.",
    tooMany: (most: number) => `En klasse kan højst have ${most} elever.`,
    lookFirst: "Se navnene efter, før du gemmer.",
    taken: "Du har allerede en klasse med det navn.",
    refused: "Klassen blev ikke gemt. Du er måske logget ud. Kopiér navnene, og log ind igen.",
    noAnswer: "Der kom intet svar. Alt står her endnu, så prøv igen.",
  },
  students: {
    add: "Tilføj en elev",
    addButton: "Tilføj",
    rename: (name: string) => `Ret ${name}`,
    newName: (name: string) => `Nyt navn til ${name}`,
    save: "Gem",
    cancel: "Annuller",
    remove: (name: string) => `Fjern ${name}`,
    removed: (name: string) => `${name} er fjernet.`,
    undo: "Fortryd",
    isBack: (name: string) => `${name} er tilbage.`,
    undoFailed: (name: string) => `Der kom intet svar. ${name} er måske ikke tilbage.`,
    undoTaken: (name: string) =>
      `En anden hedder ${name} nu, eller mangler et bogstav. Ret det navn, og prøv igen.`,
    tryAgain: "Prøv igen",
    taken: "Navnet er allerede i klassen. Genindlæs siden, og giv hver et bogstav.",
    oneAtATime: "Skriv ét navn ad gangen.",
    otherAlike: (name: string) => `${name} skal også have et bogstav. Ret det navn først.`,
    changed: "Det blev ikke gemt. Klassen er ændret, eller du er logget ud. Genindlæs siden.",
    noAnswer: "Der kom intet svar. Genindlæs siden, og se om det blev gemt.",
    outdated: "Eleverne ser stadig den gamle plan. Den skifter, når du udgiver igen under Plan.",
    protectedName: "Har en elev beskyttet navn, så brug et andet navn her.",
  },
  rules: {
    hidden: "Kun du må se reglerne. Vis dem, når klassen ikke kan se skærmen.",
    show: "Vis reglerne",
    help: "Reglerne handler om, hvem der deler bord. De gælder, næste gang du blander.",
    tooFew: "Der skal være mindst to elever i klassen, før du kan lave en regel.",
    first: "Første elev",
    second: "Anden elev",
    choose: "Vælg en elev",
    add: { apart: "Hver for sig", together: "Sammen" },
    sentence: {
      apart: (one: string, other: string) => `${one} og ${other} skal sidde hver for sig.`,
      together: (one: string, other: string) => `${one} og ${other} skal sidde sammen.`,
    },
    none: "Der er ingen regler endnu.",
    why: (rules: number, students: number) =>
      `${rules === 1 ? "Denne regel kan ikke følges." : `Disse ${rules} regler kan ikke følges på én gang.`} ` +
      `Klassen har ${students} elever, og det er et ` +
      (students % 2 === 0
        ? "lige tal, så ingen må sidde alene. "
        : "ulige tal, så kun én må sidde alene. ") +
      (rules === 1 ? "Fjern den." : "Fjern én af dem, så kan resten af dem følges."),
    whyLocked: (rules: number, locked: number) =>
      `${rules === 1 ? "Denne regel" : `Disse ${rules} regler`} kan ikke følges, så længe ` +
      `${locked === 1 ? "den låste elev" : `de ${locked} låste elever`} bliver siddende. ` +
      `Lås ${locked === 1 ? "eleven" : "alle"} op, eller fjern ` +
      (rules === 1 ? "reglen." : "én af reglerne."),
    unlock: (locked: number) => (locked === 1 ? "Lås eleven op" : "Lås alle op"),
    inAll: (name: string) => `Det handler om ${name}, som er med i alle reglerne her.`,
    inTheWay: "Regler, der ikke passer sammen",
    others: "De andre regler",
    solved: "Nu kan reglerne følges",
    nowSeat: "Så er der ikke flere regler i vejen.",
    close: "Luk",
    added: "Reglen er gemt.",
    remove: (one: string, other: string) => `Fjern reglen om ${one} og ${other}`,
    removed: "Reglen er fjernet.",
    chooseTwo: "Vælg to elever først.",
    exists: "Den regel er der allerede.",
    opposite: (rule: string) => `Der er allerede en regel: ${rule} Fjern den først.`,
    partner: (one: string, other: string) =>
      `${one} skal allerede sidde sammen med ${other}, og der er kun to pladser ved et bord.`,
    changed:
      "Det blev ikke gemt. Klassen eller reglerne er ændret, eller du er logget ud. Genindlæs siden.",
    noAnswer: "Der kom intet svar, så det er måske ikke gemt. Prøv igen.",
  },
  seat: "Giv alle en plads",
  again: "Bland igen",
  waiting: (students: number) =>
    `${students === 1 ? "1 elev" : `${students} elever`} venter på en plads.`,
  seated: (students: number) => `Alle ${students} har fået en plads.`,
  seatedButSome: (students: number, alone: number) =>
    `Alle ${students} har fået en plads. ${alone} elever sidder alene.`,
  seatedButOne: (students: number, alone: string) =>
    `Alle ${students} har fået en plads. ${alone} sidder alene.`,
  moving: daMoving,
  tables: daTables,
  saveBeforeLeaving: "Gem planen, før du skifter klasse eller fane.",
  saving: "Gemmer …",
  saved: "Gemt.",
  failed:
    "Planen blev ikke gemt. Den er her, til du lukker siden. " +
    "Er klassen ændret i et andet vindue, så genindlæs siden.",
  retry: "Gem igen",
  hidden: "Eleverne kan ikke se planen endnu.",
  outdated: "Eleverne ser den gamle plan",
  visible: "Eleverne kan se planen med koden",
  publish: "Udgiv",
  draft: "Kladde",
  published: "Udgivet",
  publishAgain: "Udgiv igen",
  publishing: "Udgiver …",
  notPublished:
    "Planen blev ikke udgivet. Er klassen ændret i et andet vindue, så genindlæs siden.",
  maybePublished: "Måske blev den ikke udgivet",
  notifications: "Beskeder",
  publishSuccess: "Planen er udgivet",
  publishNoReply: "Intet svar på udgivelsen",
  publishRefused: "Kunne ikke udgive planen",
  open: "Se siden",
  /** Opens what the class watches. It doesn't say which show it is, because there will be more. */
  showClass: "Vis for klassen",
  share: {
    show: "Vis QR-kode",
    view: "QR-kode til klassens plan",
    picture: "QR-kode",
    close: "Luk",
    noAddress: "Der er ingen QR-kode, fordi serveren mangler appens adresse.",
    newCode: "Ny kode",
    question: "Giv klassen en ny kode?",
    consequence:
      "Den gamle kode, linket og QR-koden holder op med at virke med det samme. Det gælder også dem, der er printet.",
    cancel: "Annuller",
    replace: "Lav en ny kode",
    replacing: "Laver en ny kode …",
    replaced: "Klassen har fået en ny kode",
    refused: "Koden blev ikke skiftet. Du er måske logget ud. Genindlæs siden.",
    noAnswer: "Der kom intet svar, så koden er måske skiftet. Prøv igen.",
    uncertain: "Koden er måske skiftet. Genindlæs siden, og se den.",
  },
  missing: (missing: number, seats: number, students: number) =>
    `${missing === 1 ? "En elev mangler" : `${missing} elever mangler`} en plads. ` +
    `Der er ${seats} pladser til ${students} elever, så ingen er blevet flyttet. ` +
    `Du kan tilføje et bord under »Ret bordene«.`,
  breaksRules: "Planen følger ikke alle reglerne.",
  cannotFollow: "Reglerne kan ikke alle følges",
  impossible: "Reglerne kan ikke alle følges på én gang, så ingen er blevet flyttet.",
  seeWhy: "Se hvorfor",
};
