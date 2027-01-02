# Plan: version one

Source spec: [SPEC.md](../SPEC.md)

## How we use it

- One ticket is one branch and one pull request.
- A ticket touches about five files, takes at most a couple of hours and has at most three acceptance criteria.
- The next tickets are written in full. What comes after them is headlines until we get there, because we'll know more by then.
- Riskiest first.
- Every ticket also has to pass the [quality gate](../docs/QUALITY.md) and work on both phone and computer.

## Next

Tickets 5 to 11, 21 to 30 and 45 are built. The user approved the order on 2026-12-31. The full text is only on GitHub. Read a ticket again before it is started, because we know more by then.

| Ticket                                                                                                          | Size | Waits for |
| --------------------------------------------------------------------------------------------------------------- | ---- | --------- |
| [57. Invite a teacher with a link](https://github.com/Mortenjenne/sidemakker/issues/57)                         | M    | 23        |
| [44. Get a message when something is wrong with the login](https://github.com/Mortenjenne/sidemakker/issues/44) | M    | 23        |
| **Arrange by hand**                                                                                             |      |           |
| [31. Move a student](https://github.com/Mortenjenne/sidemakker/issues/31)                                       | M    | 24        |
| [32. Lock a student to a seat](https://github.com/Mortenjenne/sidemakker/issues/32)                             | M    | 31        |
| [48. Know for sure that the students see the newest plan](https://github.com/Mortenjenne/sidemakker/issues/48)  | S    | 45        |
| [33. Move a table](https://github.com/Mortenjenne/sidemakker/issues/33)                                         | M    | 31, 48    |
| [34. Turn a table](https://github.com/Mortenjenne/sidemakker/issues/34)                                         | M    | 33        |
| [35. Add and remove tables](https://github.com/Mortenjenne/sidemakker/issues/35)                                | M    | 33        |
| [36. Go back to one of the last five plans](https://github.com/Mortenjenne/sidemakker/issues/36)                | M    | 35        |

The spec for 31 to 35 is [#74](https://github.com/Mortenjenne/sidemakker/issues/74).

**Stop and look:** after 36. The user tries what is built before the next group starts. No new ticket starts while three merged ones are waiting in Measure.

**What to watch:**

- **A full room on a phone** is hard to drag in. 31 finds out, before the tables are made movable.
- **33 and 35 each start with a change to the database:** a room for each teacher, and seats that belong to a table. That part is built first in the ticket.
- **A plan is stored as a row of seats in the order of the tables.** Removing a table in a shared room would move students in every class. 35 has to solve that first, and it changes the database.
- **Already built and tested, but not on the screen:** locked students, overlaps between turned tables, and the nearest free spot for a table.

## Later, as headlines

- **The jump:** its own window. The plane and the door. The dive. The parachutes. The landing. A calm version.
- **Before real names:** backup and a tried restore. A backup every night, and old ones removed after a number of days, so a deleted class really disappears from them. A separate test site. A security review. A reminder at the end of the school year.
- **When the drawings arrive:** the real classrooms.

## Risks

| Risk                                               | What we do                                       |
| -------------------------------------------------- | ------------------------------------------------ |
| The show is too heavy for the classroom's computer | Ticket 20 finds out before the show is built     |
| A room full of tables is hard to use on a phone    | Scroll sideways, and tap instead of drag         |
| The gate gets slower as tests are added            | 5-minute limit, and slow tests move to the night |
