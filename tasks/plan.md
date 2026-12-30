# Plan: version one

Source spec: [SPEC.md](../SPEC.md)

## How we use it

- One ticket is one session, one branch and one pull request.
- A ticket touches about five files, takes at most a couple of hours and has at most three acceptance criteria.
- Only the next tickets are written in full. Later ones are headlines until we get to them, because we'll know more by then.
- Riskiest first: Next.js without JavaScript on the student page, and the show on the classroom's computer.
- Every ticket also has to pass the [quality gate](../docs/QUALITY.md) and work on both phone and computer.

## Order

```text
5 Class code ──┬── 6 See my seat ────────────────────┐
               ├── 7 Randomize ── 8 Saved plan ── 9 Publish and open
               └── 10 Live by itself
11 Better jump (on its own)
```

The numbers are the tickets on GitHub. The tickets hold the full text, so it is only written in one place.

| Ticket                                                                                                   | Waits for                       |
| -------------------------------------------------------------------------------------------------------- | ------------------------------- |
| [5. Open the app and type a class code](https://github.com/Mortenjenne/sidemakker/issues/5)              | Nothing                         |
| [6. See my seat on a drawing of the room](https://github.com/Mortenjenne/sidemakker/issues/6)            | 5                               |
| [7. Seat a class at random with one press](https://github.com/Mortenjenne/sidemakker/issues/7)           | 5                               |
| [8. Find my plan again after closing the page](https://github.com/Mortenjenne/sidemakker/issues/8)       | 7, and the user's go after 6    |
| [9. Publish a plan and open it with a code](https://github.com/Mortenjenne/sidemakker/issues/9)          | 6 and 8                         |
| [10. Get every approved change live by itself](https://github.com/Mortenjenne/sidemakker/issues/10)      | 5, and that the server is ready |
| [11. Try a better parachute jump on the big screen](https://github.com/Mortenjenne/sidemakker/issues/11) | Nothing. The user starts it     |

**Stop and look after 5:** it is the first ticket that agents take all the way. We look at how it went and adjust the route.

**Stop and look after 6:** if Next.js can't send the student page cleanly without JavaScript, we choose another way before building more.

**Stop and look after 9:** the user plays the whole journey: randomize, publish, and open the plan on a phone.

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
| Next.js adds JavaScript to the student page        | Ticket 6 finds out early                           |
| The show is too heavy for the classroom's computer | Ticket 11 finds out before the show is built       |
| A room full of tables is hard to use on a phone    | Zoom, and tap instead of drag, tried from ticket 7 |
| The gate gets slower as tests are added            | 5-minute limit, and slow tests move to the night   |
