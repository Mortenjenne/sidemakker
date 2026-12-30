# Plan: version one

Source spec: [SPEC.md](../SPEC.md)

## How we use it

- One ticket is one session, one branch and one pull request.
- A ticket touches about five files, takes at most a couple of hours and has at most three "done when" points.
- Only the next tickets are written in full. Later ones are headlines until we get to them, because we'll know more by then.
- Riskiest first: Next.js without JavaScript on the student page, and the show on the classroom's computer.
- Every ticket also has to pass the [quality gate](../docs/QUALITY.md) and work on both phone and computer.

## Order

```text
1 Start page ──┬── 2 Student page ────────────────┐
               ├── 3 Randomize ── 4 Save ── 5 Publish and open
               └── 6 Goes live by itself
7 Better jump (on its own, can run alongside)
```

## The first tickets

### 1. Start page with a box for the class code

A visitor opens the app and sees one calm page with a box for a code. Any code gets a friendly "no plan with that code". This also puts the app itself into the gate.

Done when:

- [ ] `pnpm dev` shows the page, and it is easy to read and use on both phone and computer
- [ ] The gate checks types, builds the app and opens the page in a real browser in both sizes
- [ ] The gate still takes less than 5 minutes

Needs: nothing. Size: M.

### 2. Student page without JavaScript

A made-up published plan shows as a drawing of the room with first names at the tables. It is sent as plain HTML from a route of its own.

Done when:

- [ ] The page has no JavaScript and is under 60 KB in total, and a test fails if that changes
- [ ] A student finds their seat easily on a phone 375 pixels wide, and on a computer
- [ ] Search engines are told not to list the page

Needs: 1. Size: M.

**Checkpoint:** if Next.js can't do this cleanly, we stop and choose another way before building more.

### 3. Randomize a made-up class

The teacher's page shows the square room with 24 made-up students. One press seats everyone. The seating logic and its tests move over from the prototype, without the map of the school. The page is not on the internet yet.

Done when:

- [ ] Randomizing takes under 0.1 seconds and never breaks a rule quietly, tested on many random classes
- [ ] It works by touch, mouse and keyboard, on both phone and computer
- [ ] The gate stops seating logic that reaches into screens or the database

Needs: 1. Size: M.

### 4. The plan is still there after a reload

The draft is saved in Postgres.

Done when:

- [ ] After a reload, the same students sit in the same seats
- [ ] Opening the page takes at most three queries, with 2 students and with 30
- [ ] The gate runs every change to the database against a real Postgres

Needs: 3. Size: M.

### 5. Publish the plan and open it with a code

The teacher presses Publish and gets a code. A student types it on the start page and sees the plan.

Done when:

- [ ] A draft is never visible to students, only the last published plan
- [ ] The student page uses one query, and its database user is refused everything else
- [ ] Wrong codes are slowed down without locking out a whole class on the same network

Needs: 2 and 4. Size: M. Gets a security review.

**Checkpoint:** the user plays the whole journey: randomize, publish, and open the plan on a phone.

### 6. Every merge goes live by itself

The version that was tested goes to the server. The teacher's page is behind a server password until there is a real login.

Done when:

- [ ] A merge is live within minutes, and a failed check brings the previous version back by itself
- [ ] A script measures answer time, errors and page size on the real server after each merge
- [ ] The app can't reach anything else on the server

Needs: 1, and that the server is ready. Size: M. Gets a security review. The user approves everything that is done on the server.

### 7. Try a better jump in the classroom

A prototype, not the finished show: one jumper with a real body, a helmet and a flight suit runs out of the plane, dives, opens the parachute and lands.

Done when:

- [ ] The user says that it looks far better than the first prototype
- [ ] It runs at 30 frames per second or more on the classroom's computer, with 24 jumpers in the air
- [ ] We have written down how much detail that computer can handle

Needs: nothing. Size: M.

## Later, as headlines

- **Login and classes:** log in. Code from an authenticator app on a new device. Create a class by pasting names. Switch class. Link and QR. Change the code. Delete a class.
- **Rules:** keep two apart. Put two together. Explain rules that can't all be followed. Avoid the same neighbour.
- **By hand:** move a student, with a warning if a rule breaks. Drag a table. Add, turn and remove tables. Lock a student. Go back to one of the last five plans.
- **The jump:** its own window. The plane and the door. The dive. The parachutes. The landing. A calm version.
- **Before real names:** backup and a tried restore. A separate test site. A security review. A reminder at the end of the school year.
- **When the drawings arrive:** the real classrooms.

## Risks

| Risk                                               | What we do                                         |
| -------------------------------------------------- | -------------------------------------------------- |
| Next.js adds JavaScript to the student page        | Ticket 2 finds out early                           |
| The show is too heavy for the classroom's computer | Ticket 7 finds out before the show is built        |
| A room full of tables is hard to use on a phone    | Zoom, and tap instead of drag, tried from ticket 3 |
| The gate gets slower as tests are added            | 5-minute limit, and slow tests move to the night   |
