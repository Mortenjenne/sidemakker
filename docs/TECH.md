# Technology

**Status: agreed by the user on 2026-12-30.** The start page, the student page, the first of the planner, its database, publishing and the login with a password and a code are built.

## The stack

| Part                | Choice                                                                        | Why                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Database            | **Postgres, on the user's own server** (decided by the user)                  | Already running there. The student page can get its own database user that is unable to read the rules.            |
| Language            | TypeScript 7                                                                  | Catches mistakes before the app runs. One language everywhere.                                                     |
| Runtime             | Node.js 26                                                                    | Long-term support until April 2029.                                                                                |
| Framework           | **Next.js 16 with React 19**                                                  | The user knows it, so they can read, review and fix the code. One app for planner, show, student view and backend. |
| The show            | three.js                                                                      | What the prototype uses. A game engine would mean a much larger download, for a show nobody steers.                |
| Talking to Postgres | The `postgres` package and plain SQL                                          | Small, no dependencies of its own, and values are always kept apart from the SQL.                                  |
| Checking input      | Valibot                                                                       | Everything sent to the server is checked against a fixed shape.                                                    |
| Lint                | Oxlint                                                                        | Fast, and works with TypeScript 7. ESLint's TypeScript tools only support versions below 6.1 so far.               |
| Tests               | Vitest for logic, Playwright for the running app                              | Playwright clicks through the real thing in a browser.                                                             |
| Hosting             | One Docker container behind the web server already running there              | It handles HTTPS. The app is kept apart from everything else on the server.                                        |
| Own computer        | Node and pnpm installed directly, **no dev containers** (decided by the user) | Simple and light. Locked versions keep it the same everywhere.                                                     |
| Code                | GitHub (**public**, decided by the user), pnpm, GitHub Actions                | Every change is tested and reviewed before it is merged.                                                           |

**Next.js or SvelteKit?** Both have a backend, use TypeScript and run on the server. Claude first proposed SvelteKit because it can switch off JavaScript for a page with one line and usually needs less code. Those gains are small here. Code the user can review themselves is worth more.

What Next.js asks of us:

- **Fast security updates.** In December 2025 a flaw in React Server Components let attackers run code on Next.js servers ([advisory](https://nextjs.org/blog/CVE-2025-66478)). It is fixed, but updates must go live quickly.
- **Login is checked where data is read and changed**, not only at the front door.
- **Only what a screen needs is sent to the browser**, because anything handed to an interactive part of the page can be read there.
- **The student page is sent as plain HTML** from a route of its own, so phones still get no JavaScript. Tested in ticket 6, see below.

**Left out on purpose:** an ORM, a login service, a separate API, microservices, Redis, analytics and a component library. A few teachers and their classes need none of them.

## How it fits together

One app with four parts that are kept apart:

1. **Seating and room logic.** Plain functions that know nothing about screens or the database. Tested first and hardest.
2. **Server.** The only part that talks to Postgres.
3. **Planner and student view.** The screens.
4. **Shows.** Each show is its own module and is only downloaded when used. It receives names, seats, tables and the room, never the rules. The other three shows can be added later without touching the first.

Publishing writes a separate copy of the plan that holds only first names, tables and seats. The student page reads that copy and nothing else.

## Security

What we protect: names and seats of 13-16-year-olds, the teacher's rules (the most sensitive part) and the teacher's login. The likeliest attacker is a curious student.

| Risk                                                | What we do                                                                                                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A student sees the rules                            | The student page's own database user has no access to them. A test also searches the page and the show data for them.                                              |
| A student gets into the planner                     | Long password stored with Argon2id, plus a code from an authenticator app the first time on each device. Wrong attempts are slowed down. There is no sign-up page. |
| Someone guesses a class code                        | Random codes, about 380 billion possible. Only wrong guesses count towards the limit, because a whole class shares the school's one internet address.              |
| A link spreads                                      | The teacher can change the code. Pages are hidden from search engines and do not name the school.                                                                  |
| The planner shows on the big screen                 | The show has its own page. The rules have their own tab, which is covered until the teacher asks.                                                                  |
| The app is used to reach other things on the server | Its own database, limited database users and its own container.                                                                                                    |
| Names end up in logs                                | Names, codes and passwords are never logged.                                                                                                                       |
| Harmful or outdated packages                        | Few packages, locked versions, no install scripts without approval, and a check on every change.                                                                   |

**The school is OK with it**, according to the user on 2026-12-30. Datatilsynet says a "fri grundskole" is itself responsible for the apps used in its teaching ([checklist, advice 5](https://www.datatilsynet.dk/Media/638091909929979891/Tjekliste_skoler.pdf)). It also reminds schools of children with a protected name and address, so the teacher must be able to use another name or leave a student off the student page.

Before launch: check that there is a data processing agreement with the hosting company, that backups are encrypted and stored elsewhere, and that a restore has been tried.

**The repository is public**, so anyone can read all of it, including its history:

- No passwords, keys or server details in the code. They live only on the server and in GitHub's secret settings.
- No real names or class codes, not even in old commits or screenshots.
- The school's name, its map and the app's address are settings on the server, never in the code.
- The first prototype shows the real school, so it stays on the user's own computer. Its seating logic lives on in `src/seating` and `src/room`, rewritten in TypeScript.
- The app must be safe even for someone who has read all the code.

### Styles and structure: recommended by Claude on 2026-12-31, built in ticket 21

- **CSS Modules for the teacher's pages.** Next.js has them built in. A name such as `.failed` then only counts in its own part, so two parts can't change each other by accident. The start page's form has one too. What every page shares, also the buttons, stays in `src/app/_styles/look.ts`.
- **No Tailwind.** It solves the same problem, but the look is made of light, shadows and a drawing in true size, which would be long strings of special cases. It would also be a second way to write styles, because the student page is sent as one file without a stylesheet.
- **No component library,** as decided before. The app must not look like other apps.
- **What happens to a plan is a reducer,** plain functions without React, in `src/app/teacher/classes/[classId]/_lib/plan.ts`. The screen only shows the result.
- **The gate limits how long a file and a function may be,** so a page is split before it is too large: 200 lines for a file in `src` and 50 for a function, and 300 for tests and scripts. Empty lines and comments don't count, and `tryouts` and stylesheets are left out. A file over the limit is split. The limit isn't raised.

### The login: agreed on 2026-12-31

Built in tickets 22 and 23.

- **A small library for the codes, and no login framework.** `otpauth` makes and checks the six digits, and `uqr` draws the QR code, which the class codes need as well. Better Auth can do all of it, but brings accounts, sign-up and 17 packages, for a few teachers that the user knows. Look at it again if teachers should be able to sign up by themselves.
- **The password** is stored with Argon2id, which Node has built in. Node's guide has no warning about it, so no package is needed. It uses 46 MiB of memory and goes through it twice, which is twice the work that OWASP asks for as the least. Each stored password remembers what it was made with, so this can be raised.
- **A login has a random key** in a cookie that scripts can't read and that only the app's own address gets. The database keeps a SHA-256 fingerprint of it. That is enough here, because the key is random and far too long to guess. A login ends when the teacher logs out, when the password or the phone is changed and after 30 days without use.
- **The email is only there to log in with,** and for mail about a forgotten password one day. After a wrong try it is kept for five minutes in a cookie that scripts can't read, so it isn't typed again. It is never put in the address, because addresses end up in logs.
- **Guessing is slowed down and tells nothing.** The answer is the same for a wrong email and a wrong password. After ten wrong passwords in ten minutes, an address waits three seconds for each answer. Someone who sends many at once can still try about eight a second, so what really protects the login is that the password is long and not a known sentence. The comparison takes as long however much is right, and an app without an account takes just as long to say no.
- **The login page stands on the address that was asked for,** with the answer 401. It is an ordinary form without scripts. The browser tells which site a form comes from, and only our own may log in or out. Saving and publishing only take JSON, which other sites can't send.
- **The cookie is the safest kind unless `ALLOW_HTTP` is set,** which is only for your own computer. A mistake in the web server in front then can't make it less safe.
- **A request to the teacher's addresses can be 20 KB at most.** Next.js keeps a copy of each before our own checks. Its own limit is 10 MB, and the security review used that to fill the memory and stop the app.
- **The times of devices and wrong codes have no index of their own,** although old ones are searched for when someone logs in. There are only ever a few.
- **A test finds every address by itself** and asks it without a login, with an old key and with a made-up one. It also fails if someone adds a server action, because those can be called through any page.
- **The code is asked for on a new device,** and that device is then known. It has a second key of its own, which stays when the teacher logs out, and lasts for 30 days after it was last used. A code can only be used once. A new phone or a new password makes the app forget all of that teacher's devices. A login that never had a code opens nothing, also those from before the codes.
- **A device gets a new key when a code is typed,** in case someone has copied the one it had. Two teachers can share a computer, and both are then known on it.
- **Between the password and the code** the browser has a third key, which is worth nothing but a try at the code. It lasts for ten minutes.
- **Known weakness: a shared computer.** For 30 days after a code was typed there, the password alone is enough on that computer, also for a student who has seen it. Someone who copies the device's key from the browser can use it elsewhere together with the password. A new password or phone stops both.
- **Wrong codes close the door for a while.** The limit for class codes never makes a right answer wait, and six digits are too few for that. After 5 wrong codes in 15 minutes, new codes are refused without being looked at, also right ones. They are counted for the account, in the database, one at a time. Only someone who has just given the right password can try a code, and devices that are known aren't affected. **Known weakness:** someone who has the password can try 480 codes a day, and three codes are right at any time. That is about one chance in 700 each day, and 4% in a month without a break. It also keeps the teacher from confirming new devices for as long as it lasts. A new password stops both, and ticket 44 tells the teacher about it.
- **Three passwords are checked at a time,** because Argon2id uses a lot of memory on purpose. Two of the places are for new devices, with one for each address, and the last is kept for known devices, with one for each device. So a student who guesses without a break on the school's network can't keep a known device out. The rest are turned away before the work starts, and a password can have at most 1,000 characters. **Known weakness:** the same student can keep a new device from logging in there for as long as it lasts, because the whole school shares one address. Mobile data is the way around it.
- **The key behind the codes is stored locked** with AES-256-GCM, and the password is only in the server's settings, as `PHONE_PASSWORD`. A copy of the database is then not enough to make codes. The setting has to be random, so no slow work is needed to protect it.
- **Accounts are made by a command on the server,** `scripts/teacher.mjs`, never on a page. It shows the QR code in the terminal, and only connects the phone when a code from it is right. The same command helps when the phone is lost, so there are no rescue codes to lose. If a code is from another time, it says how far apart the clocks are, or what its own clock says. Less than a minute can pass unnoticed.

## Speed

| Where         | Goal                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Student page  | Under 60 KB in total, no JavaScript, visible within 1 second on a phone. With 30 students opening it at once, 95% of answers leave the server within 0.2 seconds |
| Planner       | Ready within 2 seconds on both phone and computer. Randomizing takes under 0.1 seconds. Dragging never waits for the server                                      |
| Show          | 60 frames per second on the classroom's computer, never below 30. Lowers its own detail if the computer is slow                                                  |
| Show download | Under 1.5 MB, fetched in advance so it starts at once                                                                                                            |

The last goal, 95% within 0.2 seconds on the server, also counts for the start page, the login page and the health check (decided by the user on 2027-01-01). The server measures itself after each new version and every night: three rounds, and again a minute later. A page that misses the goal both times opens one issue on GitHub, which closes by itself when every page is fast enough. Numbers measured from GitHub include the network, so they are only a rough alarm.

Measured on the real server on 2026-12-31, from the server itself, in three rounds of 150 answers with 30 at once. None were wrong:

| Page         | One at a time, half within | 30 at once, 95% within |
| ------------ | -------------------------- | ---------------------- |
| Start page   | 7 ms                       | 113 to 247 ms          |
| Student page | 8 ms                       | 194 to 344 ms          |

The student page is 16 KB. Its goal of 0.2 seconds is only just met in the best round, so it is **not met yet**. The next part says what was done about it.

Tried in containers on the development computer on 2027-01-01, to see what sets the limit. 30 at once, 95% within, in two rounds:

| Processor   | Student page   | Login page     | Health check  |
| ----------- | -------------- | -------------- | ------------- |
| Half a core | 243 and 244 ms | 365 and 361 ms | 37 and 139 ms |
| One core    | 54 and 49 ms   | 280 and 208 ms | 77 and 42 ms  |
| Four cores  | 70 and 93 ms   | 218 and 242 ms | 78 and 35 ms  |

So the processor sets the limit, not the database, and one app can't use more than about one core. A version that has just started is also slower at first: 160 ms in the student page's first round and 50 ms in its third.

**Made faster on 2027-01-01, for ticket 61.** Measured on the server that day, all four pages missed the goal in both measurements of at least one run. The login page was the worst, with 429 to 1868 ms. The time went to three things, changed and measured one after the other:

- **Next.js packed every answer with gzip,** on the one processor the app has. That is switched off, and the web server in front does it instead. The measurement from the server asks the app directly, so the web server's own packing is not part of those numbers.
- **The login page was made by Next.js's page system,** which takes three times as long, though the page needs no script. It is a route with finished HTML now, like the student page.
- **The same plan was drawn again for every student.** A finished student page is now used again for up to a minute, but only for exactly the same plan. The database is still asked every time, so an old or deleted plan is never shown. Names can stay in memory for up to a minute after a class is deleted, but nobody can open them. Without this, a student page takes 4.5 to 5.1 ms of the processor's time, and with it 2.7 to 3.3 ms.

Tried in containers with half a core, a little less than the server seems to give, 30 at once, 95% within, in three rounds:

| Page         | Before             | After            |
| ------------ | ------------------ | ---------------- |
| Start page   | 282, 133, 170 ms   | 47, 33, 67 ms    |
| Health check | 230, 339, 249 ms   | 150, 137, 59 ms  |
| Login page   | 1128, 832, 1118 ms | 152, 246, 151 ms |
| Student page | 435, 353, 341 ms   | 140, 55, 64 ms   |

The login page still missed the goal in one round. The health check wasn't changed itself, so part of the difference is chance, or gzip. The server has the last word. Other apps share its processor, so single rounds can still be slow.

The show is the biggest risk. The prototype ran at about 30 frames per second on the development computer, so it must be tried on the real classroom computer early.

### Why an earlier project was slow

Its busiest page had calls of about 4.5 seconds and one report took 8 to 10, while every check was green. Three causes, and what we do instead:

| What went wrong                                                             | Rule here                                                                                                    |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| The report asked the database once per restaurant.                          | **The number of database queries is fixed.** It may not grow with the number of students, tables or classes. |
| Prices and totals were worked out again every time someone opened the page. | **Work is done when the teacher saves or publishes, not when someone looks.**                                |
| The test allowed 2 seconds, on a faster machine with little data.           | **Time is measured on the real server**, with more data than we expect to have.                              |

### Data rules

- **The student page is one query.** Publishing stores the finished plan as one row, found by its class code through an index.
- **The planner opens with at most three queries**, sent at the same time: the class with its students and rules, the room, and the latest plan.
- **Randomizing happens in memory.** Rules are turned into a lookup per student first, so checking a seat never means searching through a list. The database is not involved until the result is saved, in one go.
- **Dragging shows at once** and is saved when the student or table is dropped. If saving fails, the teacher is told and nothing is lost.
- **Every column we search by has an index**, including links between tables. A test checks it.
- **Only the needed columns are read.** No "fetch everything and filter afterwards".
- **No cache that can show an old plan.** The database is asked every time. Only the drawing of exactly the same plan is used again, for a minute (`src/app/_lib/recent.ts`).

## How we build it

Small steps. For each one: write the test, build it, check it in the running app, have it reviewed, and merge it. Login, student data and deletion also get a separate security review.

Every step after the first is a **vertical slice**: it goes through all layers, and someone can use the result the same day. A whole but thin journey comes first, so we see early if the idea works.

1. **Foundation.** The [quality gate](QUALITY.md) and an empty page live on the server, including a test of the student page as plain HTML.
2. **The whole journey, thin.** One made-up class in one square room: press randomize, publish, and open the plan with a code on a phone. The planner is closed to the outside with a simple server password until step 3.
3. **Login and own classes.** The teacher makes classes, writes in students and gets a code and QR for each class.
4. **Rules.** Who must sit apart and who must sit together.
5. **By hand.** Drag tables and students, real measurements, no overlaps.
6. **The parachute jump.** The new animation starts as a prototype alongside step 2, so it can be tried in the classroom early.
7. **Before real names.** Security review, backup and restore test.

## What was tried

Throwaway trials outside the project, on 2026-12-30:

- These trials used SvelteKit, before the recommendation changed.
- SvelteKit 3.7, Svelte 5, Vite 8 and TypeScript 7.1 install and build together, and run on Node 26 in a container using about 65 MB of memory.
- A small student page with 24 made-up names was 1.8 KB plus styles, with no JavaScript. With 30 visitors at once, half the answers came within 66 ms. It did not use Postgres.
- In Postgres 17, the student page's user could read the published plan, but was refused the rules, the classes and any change. Deleting a class also removed its rules and published plan.

Learned while building, from ticket 5 on:

- Next.js 16.5 builds and checks types with TypeScript 7.1 without any workaround.
- The header `Referrer-Policy: no-referrer` makes browsers hide where a form comes from, and Next.js then refuses the form when JavaScript hasn't loaded. We use `same-origin`, which still never passes a class code on to another site.

- **The student page works without JavaScript in Next.js.** An ordinary page always gets scripts, so the plan is a route handler (`route.tsx`) that turns React into finished HTML. Next.js only allows `react-dom/server` there when it is imported while the app runs. That is one line, in `src/app/plain-html.ts`. The page with 24 names is about 16 KB in total. The start page is an ordinary page and has JavaScript.
- On a phone, a table in true size is too small for a name. The positions are true, but the tables are drawn larger, as far as the space between them allows. Rooms with less space between the tables need another look when the real drawings arrive.

- **"That can't be done" is always true.** The prototype tried at random and gave up after 80 attempts, so it could call rules impossible when they weren't. The app uses an exact method for pairing people (Edmonds' blossom algorithm, in `src/seating/matching.ts`). The tests compare it with trying every way. The same goes for old neighbours: as few as possible meet again, and never more than they have to. In the hardest made-up classes of 30 it took 76 ms, normally a few.
- The names glide with the browser's own animations, so no animation package is needed. They always start from where they are on the screen, so pressing again in the middle of a glide makes no jump. View transitions were tried first, but they can't be redirected midway.

- **The database is changed by numbered files** in `db/migrations`, run in order by `pnpm db:migrate`. Each is run once, all of them or none, and two runs never overlap. Never change a file that has been merged: add a new one.
- A plan is one row per class, saved in one statement. The same statement refuses someone from another class, the same student twice and a wrong number of seats. Going back to one of the last five plans will need more rows.
- **Saving has an address of its own** (`/teacher/api/save-plan`), and so has publishing (`/teacher/api/publish-plan`). They are not server actions. Next.js sends server actions one at a time and can't cancel them, so after one that got lost, "Gem igen" sent nothing. Now the browser gives up after ten seconds and really cancels. Each save carries a number, so an older one that was held up on the way can't replace a newer one.
- **A removed student is deleted at once.** The answer holds the seat and the ids in the rules, the page keeps them while there is an undo, and sends them back if it is pressed. So nothing about someone who has left stays in the database, apart from the published plan until it is published again. The price is that if the answer to a removal is lost on the way, there is no undo. Changes to the students of a class wait for each other.
- **Rules have addresses of their own** (`/teacher/api/add-rule` and `/teacher/api/remove-rule`). The page says why a rule can't be added, and the server checks the same with the same code, one change at a time for each class. So two windows can't give a student two partners. Sending a change twice is harmless, which makes it safe to try again after a lost answer.
- **Saving a plan checks the rules too,** because the page that made it can be older than a rule. The plan that is already saved may break a newer rule, and can be saved and published as it is.
- **A class is deleted with one row.** Every table about classes points at `classes` with `on delete cascade`, and a new one must do the same. A test looks in every table in the database, and fails when a new table is neither filled by the test nor listed as having nothing to do with classes. The server checks the written name too, not only the page.
- Students have a random id of their own, so a name can be corrected without losing the plan, and saving a plan sends no names.

- **The student page has a database user of its own**, `sidemakker_student`, made by a migration. It can read the code and the plan of published plans, and nothing else: not even which class a plan belongs to. It has no password, so on a server it can't log in until it gets one there. If the app's own user may not make users, an administrator makes `sidemakker_student` first, with `alter role sidemakker_student set default_transaction_read_only = on` and `alter role sidemakker_student set statement_timeout = '3s'`, and the migration uses it. The app's own user must own the database. `STUDENT_DATABASE_URL` is its address.
- **Someone who guesses codes is slowed down.** After 40 wrong codes in ten minutes, every wrong answer to that address waits two seconds, and when a hundred are waiting the rest are turned away. A right code never waits, however much someone on the same network guesses. It was a line for everyone at first, but then one student with a script could keep the whole class out. The count is in the app's memory, so it starts again after an update. The web server in front must add the caller's address as the last one in `X-Forwarded-For`.
- **The address in a QR code comes from the setting `APP_ADDRESS`,** never from the request, where a visitor can write what they want. `server/check.sh` asks that address if it leads to the version that has just gone live. Without the setting there is no QR code, and everything else works. `uqr` draws the code in the page, so the link isn't sent to anyone.
- **A new code is asked for by naming the old one** (`/teacher/api/replace-code`). If the old one is gone already, nothing changes and the answer is the code that the class has. So asking again after a lost answer is always safe.
- **The browser tests read the QR code back** from a picture of the screen with `jsqr`, which has no packages of its own and is only used in the tests.
- **The teacher's texts are in a file of their own,** `src/texts/da-teacher.ts`. Otherwise the scripts of the start page would tell a curious student that there are rules.
- Codes have 8 characters from 28 letters and digits, which gives 378 billion.

- **Every class and device belongs to a teacher,** and every query for a class asks for the teacher in the same query. Somebody else's class looks exactly like one that doesn't exist. A class without an owner is shown to nobody, so a mistake hides something instead of showing it to the wrong teacher. A test asks every address for a class as a teacher who doesn't own it.
- **The login is checked twice.** `src/proxy.ts` stands at the door, and each page and address checks it as well, so forgetting the door for a new address can't open it. Each check is one small query through an index.
- **Names in the code and the addresses are English.** Danish is for the texts. The addresses were Danish until 2027-01-01, when the user asked for English. `/laerer` still leads on to `/teacher`, because the server's own check and `scripts/measure.mjs` ask for it, whichever version is running. It can go when no version from before can come back.
- **`src/app` holds the addresses, and little else.** What a page is made of lies beside it, in `_components` and `_lib`, which Next.js never gives an address. What several pages use lies in the nearest folder they share, and what all pages use in `src/app/_components`, `_lib` and `_styles`. What the teacher's buttons send goes to `src/app/teacher/api`.
- **The app is built once,** by the gate, and copied into the container as it is. Next.js copies `.env` into its finished folder, so `scripts/pack.mjs` removes it again. Without that, passwords could have ended up in an image.
- Going live, the way back and the backups are described in [SERVER.md](SERVER.md). They are rehearsed on every pull request.

The server has been checked and is in the EU. Everything else about it is kept out of this file, because the repository is public.

Sources: [Node.js schedule](https://github.com/nodejs/Release), [SvelteKit page options](https://svelte.dev/docs/kit/page-options), [Postgres versions](https://www.postgresql.org/support/versioning/), [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

The parachute jump, from the tryout in `tryouts/parachute`:

- **Everything alike is drawn in one go** (three.js calls it instancing): all houses, all chairs, all helmets. Only the bodies are drawn one by one, because each bends in its own way. With 24 jumpers that is about 210 drawing calls and 600,000 triangles at the lowest level, and 710 calls and 1.6 million at the middle one, which also has shadows and glow.
- **Watch the trees.** Leaves were three quarters of everything there was to draw, until each tree became a few flat bunches of leaves around a dark middle. It costs less than round shapes and looks more like a tree.
- **Models and pictures are free to use** (CC0), and the map is from OpenStreetMap, whose licence (ODbL) asks for a line on the screen. Together they are about 1 MB, and listed in `tryouts/parachute/assets`. A new one is only added when its licence is just as clear.
- **Every moment is worked out from the time alone,** not from the moment before. A slow computer skips pictures but never falls behind, and any second can be looked at by itself.
- **Not measured yet: the classroom's computer.** The tryout has a button that does it and three levels of detail to choose from. How to do it is in its [README](../tryouts/parachute/README.md).

| Level        | Slowest twentieth, pictures per second | Average | Good enough |
| ------------ | -------------------------------------- | ------- | ----------- |
| Few details  | not measured                           |         |             |
| Medium       | not measured                           |         |             |
| Many details | not measured                           |         |             |
