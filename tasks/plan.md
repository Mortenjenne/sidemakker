# Plan: version one

Source spec: [SPEC.md](../SPEC.md)

## How we use it

- One ticket is one branch and one pull request.
- A ticket touches about five files, takes at most a couple of hours and has at most three acceptance criteria.
- The next tickets are written in full. What comes after them is headlines until we get there, because we'll know more by then.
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

| Ticket                                                                                                   | Waits for                 |
| -------------------------------------------------------------------------------------------------------- | ------------------------- |
| [5. Open the app and type a class code](https://github.com/Mortenjenne/sidemakker/issues/5)              | Nothing                   |
| [6. See my seat on a drawing of the room](https://github.com/Mortenjenne/sidemakker/issues/6)            | 5                         |
| [7. Seat a class at random with one press](https://github.com/Mortenjenne/sidemakker/issues/7)           | 5                         |
| [8. Find my plan again after closing the page](https://github.com/Mortenjenne/sidemakker/issues/8)       | 7                         |
| [9. Publish a plan and open it with a code](https://github.com/Mortenjenne/sidemakker/issues/9)          | 6 and 8                   |
| [10. Get every approved change live by itself](https://github.com/Mortenjenne/sidemakker/issues/10)      | 5. Going live: the server |
| [11. Try a better parachute jump on the big screen](https://github.com/Mortenjenne/sidemakker/issues/11) | Nothing                   |

Tickets 5 to 11 are built in one go. [Building in the cloud](../docs/CLOUD.md) says how.

**Stop after 6 only if it fails:** if Next.js can't send the student page cleanly without JavaScript, we choose another way before building more.

**Stop and look after 9:** the user plays the whole journey: randomize, publish, and open the plan on a phone.

## Next: the teacher's own classes

**Status: approved by the user on 2026-12-31.** The user decided the order, and that all tickets are written now. The full text is only on GitHub. Read a ticket again before it is started, because we know more by then.

| Ticket                                                                                                          | Size | Waits for     |
| --------------------------------------------------------------------------------------------------------------- | ---- | ------------- |
| **My own classes**                                                                                              |      |               |
| [21. Keep the teacher's page in small parts](https://github.com/Mortenjenne/sidemakker/issues/21)               | M    | Nothing       |
| [22. Log in with my own password](https://github.com/Mortenjenne/sidemakker/issues/22)                          | M    | Nothing       |
| [45. Give each teacher their own classes](https://github.com/Mortenjenne/sidemakker/issues/45)                  | M    | 22            |
| [23. Confirm a new device with a code from my phone](https://github.com/Mortenjenne/sidemakker/issues/23)       | M    | 22 and 45     |
| [57. Invite a teacher with a link](https://github.com/Mortenjenne/sidemakker/issues/57)                         | M    | 23            |
| [44. Get a message when something is wrong with the login](https://github.com/Mortenjenne/sidemakker/issues/44) | M    | 23            |
| [24. Switch class in a sidebar that folds away](https://github.com/Mortenjenne/sidemakker/issues/24)            | M    | 21, 22 and 45 |
| [25. Create a class by pasting names](https://github.com/Mortenjenne/sidemakker/issues/25)                      | M    | 24            |
| [26. Correct the students in a class](https://github.com/Mortenjenne/sidemakker/issues/26)                      | M    | 25            |
| [27. Share a class with a link and a QR code](https://github.com/Mortenjenne/sidemakker/issues/27)              | S    | 24            |
| [28. Delete a class and everything about it](https://github.com/Mortenjenne/sidemakker/issues/28)               | S    | 24            |
| **My own rules**                                                                                                |      |               |
| [29. Decide who sits apart and who sits together](https://github.com/Mortenjenne/sidemakker/issues/29)          | M    | 24            |
| [30. See which rules get in each other's way](https://github.com/Mortenjenne/sidemakker/issues/30)              | M    | 29            |
| **Arrange by hand**                                                                                             |      |               |
| [31. Move a student](https://github.com/Mortenjenne/sidemakker/issues/31)                                       | M    | 24            |
| [32. Lock a student to a seat](https://github.com/Mortenjenne/sidemakker/issues/32)                             | S    | 31            |
| [33. Move a table](https://github.com/Mortenjenne/sidemakker/issues/33)                                         | M    | 31            |
| [34. Turn a table](https://github.com/Mortenjenne/sidemakker/issues/34)                                         | M    | 33            |
| [35. Add and remove tables](https://github.com/Mortenjenne/sidemakker/issues/35)                                | M    | 33            |
| [36. Go back to one of the last five plans](https://github.com/Mortenjenne/sidemakker/issues/36)                | M    | 35            |

**Stop and look:** after 23, 28, 30 and 36. The user tries what is built before the next group starts. No new ticket starts while three merged ones are waiting to be tried.

**What to watch:**

- **Login locks the teacher out.** Password and code can be made anew from the server, and this is tried before 22 and 23 are done.
- **A full room on a phone** is hard to drag in. 31 finds out, before the tables are made movable.
- **A plan is stored as a row of seats in the order of the tables.** Removing a table in a shared room would move students in every class. 35 has to solve that first, and it changes the database.
- **Already built and tested, but not on the screen:** locked students, overlaps between turned tables, and the nearest free spot for a table.

## Later, as headlines

- **The jump:** its own window. The plane and the door. The dive. The parachutes. The landing. A calm version.
- **Before real names:** backup and a tried restore. A backup every night, and old ones removed after a number of days, so a deleted class really disappears from them. A separate test site. A security review. A reminder at the end of the school year.
- **When the drawings arrive:** the real classrooms.

## Risks

| Risk                                               | What we do                                         |
| -------------------------------------------------- | -------------------------------------------------- |
| Next.js adds JavaScript to the student page        | Ticket 6 finds out early                           |
| The show is too heavy for the classroom's computer | Ticket 11 finds out before the show is built       |
| A room full of tables is hard to use on a phone    | Zoom, and tap instead of drag, tried from ticket 7 |
| The gate gets slower as tests are added            | 5-minute limit, and slow tests move to the night   |
