# Technology

How the app is built, and the rules that new code follows. Security has [a file of its own](SECURITY.md), and the surprising choices are explained in [docs/adr](adr/).

## The stack

| Part                | Choice                                                                        | Why                                                                                        |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Database            | **Postgres, on the user's own server** (decided by the user)                  | Already running there                                                                      |
| Language            | TypeScript 7                                                                  | Catches mistakes before the app runs                                                       |
| Runtime             | Node.js 26                                                                    | Long-term support until April 2029                                                         |
| Framework           | Next.js 16 with React 19                                                      | [The user knows it](adr/0001-nextjs-instead-of-sveltekit.md)                               |
| The show            | three.js                                                                      | A game engine would be a much larger download, for a show nobody steers                    |
| Talking to Postgres | The `postgres` package and plain SQL                                          | Small, and values are always kept apart from the SQL                                       |
| Checking input      | Valibot                                                                       | Everything sent to the server is checked against a fixed shape                             |
| Lint                | Oxlint                                                                        | Fast, and works with TypeScript 7                                                          |
| Tests               | Vitest for logic, Playwright for the running app                              | Playwright clicks through the real thing. `jsqr` reads the QR code back, in the tests only |
| Hosting             | One Docker container behind the web server already running there              | It handles HTTPS. The app is kept apart from everything else on the server                 |
| Own computer        | Node and pnpm installed directly, **no dev containers** (decided by the user) | Locked versions keep it the same everywhere                                                |
| Code                | GitHub (**public**, decided by the user), pnpm, GitHub Actions                | Every change is tested and reviewed before it is merged                                    |

The login uses `otpauth` for the codes and `uqr` for QR codes ([why](adr/0005-login-without-a-framework.md)).

**Left out on purpose:** an ORM, a login service, a separate API, microservices, Redis, analytics, Tailwind, an animation package and a component library. A few teachers and their classes need none of them.

## How it fits together

One app with four parts that are kept apart:

1. **Seating and room logic.** Plain functions that know nothing about screens or the database. Tested first and hardest.
2. **Server.** The only part that talks to Postgres.
3. **Planner and student page.** The screens.
4. **Shows.** Each is its own module, and is only downloaded when used. It is given the plan, never the rules. A test checks that only the show's page can reach one.

Where things go:

- **`src/app` holds the addresses, and little else.** What a page is made of lies beside it, in `_components` and `_lib`. What several pages use lies in the nearest folder they share. What the teacher's buttons send goes to `src/app/teacher/api`.
- **Names in the code and the addresses are English.** Danish is for the texts. `/laerer` still leads on to `/teacher`, because the server's own check and `scripts/measure.mjs` ask for it, whichever version is running. It can go when no version from before can come back.
- **CSS Modules** for the teacher's pages and the start page's form ([why](adr/0007-css-modules-and-no-component-library.md)). What every page shares is in `src/app/_styles/look.ts`.
- **What happens to a plan is a reducer,** plain functions without React, in `src/app/teacher/classes/[classId]/_lib/plan.ts`. The screen only shows the result.
- **A file in `src` has at most 200 lines and a function 50.** Tests and scripts may have 300. Empty lines and comments don't count, and `tryouts` and stylesheets are left out. Split what is over the limit. The limit isn't raised.

## The database

- **It is changed by numbered files** in `db/migrations`, run in order by `pnpm db:migrate`. Each is run once. All the missing ones are run together or not at all, and two runs never overlap. Never change a file that has been merged: add a new one. It must also work with the version of the app before it.
- **The student page is one query.** Publishing stores the finished plan as one row, found by its class code.
- **The planner opens with two queries,** sent at the same time. The room and seats come from the same query so a table can't be removed between the two reads.
- **The number of queries is fixed.** It may not grow with the number of students, tables or classes.
- **Each teacher has a room, and the database sees to it.** A trigger on `classes` puts a class in its owner's room, and makes that room with their first class, as a copy of the standard room, which belongs to nobody. It is done there because a class gets its owner in three ways: when it is made, when the first account takes over the made-up classes, and by the version before, which puts every class in the standard room. A link between the tables makes it impossible for a class to be in another teacher's room.
- **Work is done when the teacher saves or publishes,** not when someone looks.
- **Every column we search by has an index,** including links between tables. A test checks it. The times of devices and wrong codes are the exception, because there are only ever a few.
- **Only the needed columns are read.**
- **No cache that can show an old plan.** The database is asked every time. Only the drawing of exactly the same plan is used again, for up to a minute (`src/app/_lib/recent.ts`). Names can stay in memory that long after a class is deleted, but nobody can open them.
- **The student page's user** is made by a migration and has no password. If the app's own user may not make users, an administrator does it first: [SERVER.md](SERVER.md#before-the-first-time). The app's own user must own the database. `STUDENT_DATABASE_URL` is the student user's address.

## Saving

Saving has [addresses of its own](adr/0004-saving-has-its-own-addresses.md) under `/teacher/api`.

- **When two people change the same plan at once,** the last one to save wins.
- **Whether the students see the newest plan is found by comparing the plans,** never the times, because a server's clock can be set back. `src/server/student-copy.ts` makes the copy for publishing and for comparing. So when the copy gets a new field, every published plan counts as an old one until it is published again, unless the field is left out where it changes nothing. That is why a table that faces the board has no angle, neither in the room nor in the copy. Comparing is done when the teacher opens the page, and takes about 2 ms. `saved_at` and `published_at` are only written for the version that compared them, and can go when it can no longer come back.
- **Every change is safe to send twice,** so the teacher can try again after a lost answer. A new class code is asked for by naming the old one. If that is gone already, the answer is the code that the class has.
- **A plan is one row per class.** Saving it first locks the room, and then checks and writes the plan in one statement. Locked first, the check sees a student who was removed while the plan waited. Always lock in the same order: the class, its room, its draft. Saving refuses someone from another class, the same student twice and a wrong number of seats. Going back to one of the last five plans will need more rows.
- **The server checks the rules too,** because the page can be older than a rule. It only checks what chance made, since the teacher may break a rule by hand. So the page sends the last randomized plan along with the seats, until the server has said yes to it. The plan that is already saved may break a newer rule, and can be saved and published as it is.
- **Locks are saved with the plan,** in a column of their own in `drafts`. A lock only counts for someone who has a seat in the plan. Locking alone doesn't make the plan a newer one.
- **Tables are moved one at a time,** and not saved as a whole room, or two windows would undo each other's moves. The page and the server use the same logic, `src/room/moving.ts`. A move without an angle keeps the one that the table has, so a window that was opened before a turn doesn't undo it. The server locks the room, checks that the spot is free, and answers with how all the tables stand, so the page can correct itself. Publishing waits until every move is saved.
- **Adding or removing a table changes the room and every draft together.** A table has an identity and a number. Before the first addition or removal both come from its original position. A draft still stores two seats for each table in room order. The room lock protects changes to that order and to those drafts. The room version grows when the tables change in number or identity, so an older window has to reload before it can save. Undoing a student's removal looks up the original table's identity. The published copy stores the table number where it differs from its position, and older copies still count from one.
- **Changes to the students or rules of a class wait for each other,** so two windows can't give a student two partners.
- **Students have a random id,** so a name can be corrected without losing the plan, and saving a plan sends no names.
- **If the answer to a removal is lost, there is no undo.** That is the price of deleting the student at once.
- **Randomizing and dragging happen in the browser's memory** and show at once. Rules are turned into a lookup per student first. If saving fails, the teacher is told and nothing is lost.

## Speed

| Where         | Goal                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Student page  | Under 60 KB in total, no JavaScript, visible within 1 second on a phone. With 30 students opening it at once, 95% of answers leave the server within 0.2 seconds |
| Planner       | Ready within 2 seconds on both phone and computer. Randomizing takes under 0.1 seconds. Dragging never waits for the server                                      |
| Show          | 60 frames per second on the classroom's computer, never below 30. Lowers its own detail if the computer is slow                                                  |
| Show download | Under 1.5 MB, fetched in advance so it starts at once                                                                                                            |

**The goal of 0.2 seconds** also counts for the start page, the login page and the health check (decided by the user on 2027-01-01). The server measures itself after each new version and every night: three rounds, and again a minute later. A page that misses the goal both times opens one issue, which closes by itself when every page is fast enough. Numbers measured from GitHub include the network, so they are only a rough alarm. Measure with more data than we expect to have.

**What sets the limit is the processor, not the database.** One app can't use more than about one core, other apps share it, and a version that has just started is slower at first. So:

- **The app doesn't pack its answers with gzip.** The web server in front does.
- **The student page and the login page are finished HTML** ([why](adr/0002-student-page-is-finished-html.md)), and the drawing of the same plan is used again.

The newest numbers, in containers with half a core, 30 at once, 95% within, in three rounds on 2027-01-01 for ticket 61:

| Page         | Before             | After            |
| ------------ | ------------------ | ---------------- |
| Start page   | 282, 133, 170 ms   | 47, 33, 67 ms    |
| Health check | 230, 339, 249 ms   | 150, 137, 59 ms  |
| Login page   | 1128, 832, 1118 ms | 152, 246, 151 ms |
| Student page | 435, 353, 341 ms   | 140, 55, 64 ms   |

The login page still missed the goal in one round. The health check wasn't changed itself, so part of the difference is chance, or gzip. The server has the last word.

## Good to know

- **On a phone, a table in true size is too small for a name.** The positions are true, but there the tables are drawn larger, as far as the space between them allows. On a computer they have their true size. Where that isn't enough, the room is drawn wider than the phone and scrolls sideways, so a table is about 80 pixels wide or more (`src/app/_lib/readable-width.ts`). Names stay level when a table turns and then have less space, which `name-share.ts` works out from how the tables stand, so there the tables are up to 144 pixels wide. It is CSS alone, because the student page has no JavaScript.
- **Dragging is our own code,** in `_lib/dragging.ts`, without React, for names and for tables. Tapping, dragging and the keyboard all end in the same change: in `plan.ts` for a student, and in `use-tables.ts` for a table.
- **Names glide with the browser's own animations,** from where they are on the screen, so pressing again midway makes no jump. View transitions can't be redirected midway.
- **The app is built once,** by the gate, and copied into the container as it is. Next.js copies `.env` into its finished folder, so `scripts/pack.mjs` removes it again.

## The show

The parachute jump is in `src/shows/parachute`. The page at `/teacher/classes/NUMBER/show` plays it with a real class, and the tryout in `tryouts/parachute` with made-up names and rooms.

- **`film.ts` is the only way in.** It gets the room, the tables with a name for each seat, and a place to draw. It can play, skip to the end and stop. It knows nothing about the server or the page, and tells the page what to write beside the picture.
- **The movements are plain functions** in `movement/`, tested without a graphics card. The rest only draws, and is split by what it draws.
- **Its files are in `public/teacher/shows/parachute`,** because everything under `/teacher` is behind the login. The app doesn't name the school, so nobody else may get the map around it from there. Code isn't behind the login: the film's scripts are in `/_next/static`, where anyone with the address can fetch them. So only the show's page imports it, with `import()`, and the map and the photographs stay in the files. The school's shape is code, so it can be fetched by someone who knows the script's address. It is in the public repository too. `scripts/pack.mjs` copies them into the finished app.
- **The page asks for the plan when "Start" is pressed,** and not before. So the start picture has nothing to hide, and the film always has the newest plan.
- **The city gets ready behind the start picture,** with a class that has no names. That is nearly all of the work. After "Start" the real class is put in the same room (`seat` in `film.ts`). The old one is only hidden, because the graphics card forgets how to draw something when the last one is removed. `src/server/show.ts` builds it from what a student would get to see.
- **The film ends exactly where the drawing is.** The finished plan is on the page before it can be seen, and tells the camera where its walls are. The names end on the floor, because that is the height the camera fits to the drawing. Higher up they would be moved outwards.
- **Getting ready takes about 6 seconds,** and the drawing part of it is cut off there. The download and the preparing of the graphics card come before that, and aren't counted. Everything is drawn once before the film plays, or it would stand still each time something new comes into view. A slow computer starts with less of it done.
- **The browser tests have no graphics card,** so drawing the film takes nearly all their time. `e2e/show.spec.ts` skips the drawing itself and tests everything around it. `e2e/show-drawn.spec.ts` really draws the film, once in each size.
- **The order that materials are made in is part of the picture.** What is made first is drawn first, and wins where two surfaces touch.

The newest numbers, on 2027-01-02 for ticket 20: a laptop with graphics built into the processor, 1920 x 1080, 24 students, the middle level. **30 pictures per second on average, and 29.7 in the slowest twentieth.** That laptop's browser never shows more than 30, so the time for one picture says more: 14 to 22 milliseconds, where 33 is the limit. From "Start" to the film took 1 second when the start picture had been up for 9, and 3.5 when it was pressed at once.

The biggest risk: **the classroom's computer isn't measured yet.** The tryout has a button for it, and [its README](../tryouts/parachute/README.md) says how. Write the numbers here: pictures per second on average, and in the slowest twentieth, for each of the three levels of detail.

- **Everything alike is drawn in one go** (instancing). Only the bodies are drawn one by one. With 24 jumpers that is about 210 drawing calls and 600,000 triangles at the lowest level, and 710 calls and 1.6 million at the middle one, which also has shadows and glow.
- **Shadows cost as much as the picture itself,** because everything is drawn once more for them. So they stand still until the camera is 150 metres from the classroom, and cars far away have none.
- **Watch the trees.** Leaves were three quarters of everything there was to draw, until each tree became a few flat bunches around a dark middle.
- **Every moment is worked out from the time alone,** not from the moment before. A slow computer skips pictures but never falls behind.
- **Models and pictures are free to use** (CC0), and the map is from OpenStreetMap, whose licence (ODbL) asks for a line on the screen. Together they are about 1 MB, and listed beside them, in `public/teacher/shows/parachute`. A new one is only added when its licence is just as clear.
