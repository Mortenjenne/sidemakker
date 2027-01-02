# Spec: Sidemakker, version one

**Status: approved by the user on 2026-12-30.** This is the short contract for version one. The details are in [Product](docs/PRODUCT.md), [Design](docs/DESIGN.md), [Technology](docs/TECH.md), [Security](docs/SECURITY.md) and [Quality](docs/QUALITY.md). The words are in the [glossary](GLOSSARY.md).

## Objective

One teacher makes seating plans for their classes in seconds. The class watches the seats being drawn on the big screen, and every student can look up their seat afterwards. It must be as quick as the tool the teacher uses today, and much more fun to watch.

## Version one is done when

1. The teacher can log in, create a class by pasting first names, and have a plan with everyone seated within a minute.
2. Randomizing never breaks a rule quietly. If the rules can't all be followed, the app says so.
3. The teacher can move students and tables by hand, and tables never overlap or go through a wall.
4. Students see only the published plan, through their class's code, without logging in.
5. The teacher's rules can't be found in the student page, the show or anything sent to them.
6. The parachute jump plays on the classroom's big screen at 30 frames per second or more.
7. **The planner and the student page work fully on both phone and computer.**
8. The speed goals in [Technology](docs/TECH.md) are met on the real server.
9. Deleting a class deletes everything about it, and a backup has been restored as a test.

## Phone and computer

- **Student page:** made for the phone first, and just as readable on a computer.
- **Planner:** everything can be done on both. On a phone the room scrolls sideways when the tables stand close, and the teacher can tap a student and then a seat instead of dragging.
- **Show:** made for the big screen and played from a computer.
- Every browser journey is tested in both sizes before main: a phone 375 pixels wide, and a computer.

## Answers to the first open questions

| Question                     | Answer                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| A move by hand breaks a rule | Warn, but let the teacher decide                                                   |
| Locking students             | Yes. Locked students stay put when the rest are randomized                         |
| Same neighbour as last time  | Avoided when possible, but never at the cost of a rule                             |
| Old plans                    | The last five per class are kept                                                   |
| Language                     | Danish. Texts are kept in one place, so English can be added                       |
| Keeping student data         | Until the teacher deletes the class, with a reminder at the end of the school year |

## Commands

| Command           | What it does                                                    | Ready |
| ----------------- | --------------------------------------------------------------- | ----- |
| `pnpm check`      | Format, lint, types, tests and the search for private words     | Now   |
| `pnpm format`     | Fixes the formatting                                            | Now   |
| `pnpm dev`        | Runs the app on this computer                                   | Now   |
| `pnpm build`      | Builds the app as it will run on the server                     | Now   |
| `pnpm test:e2e`   | Clicks through the app in a browser, in phone and computer size | Now   |
| `pnpm test:db`    | Tests against a real Postgres                                   | Now   |
| `pnpm db:migrate` | Brings the database up to date                                  | Now   |
| `pnpm teacher`    | Makes an account for a teacher, or sets a new password or phone | Now   |

## Project structure

```text
src/app/        Pages and routes. No rules or SQL here
src/seating/    Who sits where. Knows nothing about screens or the database
src/names/      Reading a list of names, and which ones need a look
src/room/       Tables, walls and overlaps, in centimetres
src/server/     The only code that talks to Postgres or checks the login
src/shows/      One folder per show. Never receives the teacher's rules
db/migrations/  Changes to the database, in order
e2e/            Browser journeys
docs/           Why things are the way they are
```

A test sits next to the file it tests. The gate checks that these parts don't reach into each other.

## Code style

Small functions with everyday names, and a comment only where the reason isn't clear from the code:

```ts
/** The pairs who share a table. Seats 0 and 1 are table 0, seats 2 and 3 are table 1. */
export function neighbours(seats: readonly (StudentId | null)[]): Pair[] {
  const pairs: Pair[] = [];
  for (let i = 0; i + 1 < seats.length; i += 2) {
    const left = seats[i];
    const right = seats[i + 1];
    if (left && right) pairs.push([left, right]);
  }
  return pairs;
}
```

Code and docs are in English. Prettier decides the formatting, and complexity stays at 15 or below.

## Testing

- **Seating and room logic:** tested first and hardest, with thousands of random classes at night.
- **Database:** tested against a real Postgres, including what the student page's user is refused.
- **Screens:** a few browser journeys, in phone and computer size.
- There is no target for test coverage. At night, faults are put into the logic on purpose to see if the tests notice.

## Boundaries

**Always:** write the failing test first, check input on the server, use made-up names, and say what wasn't checked.

**Ask the user first:** new packages, changes to the database's structure, login, anything that deletes data, changes to the gate, and anything on the server. What a ticket asks for is already approved to build, and so are the packages named in [Technology](docs/TECH.md).

**Never:** put real names, passwords, the school's name or server details in the repository, send the teacher's rules to a student or the show, weaken a check to get a green result, or merge to main. The user does that.

## Not in version one

- The marble run, the departure board and the lamp. They come later, one at a time.
- The show in sync on students' phones.
- Drawing rooms in the app. The real classrooms are added from drawings.
- A page where teachers sign up, and sharing a class between teachers. Changed on 2027-01-01: several accounts are possible, each with its own classes.
- Installing it as an app from a store. It runs in the browser.
