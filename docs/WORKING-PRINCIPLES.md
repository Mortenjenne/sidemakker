# Working principles

How we build Sidemakker with Claude. Based on [Addy Osmani's "How to hand Claude Code bigger work"](https://x.com/addyosmani/status/2136723307953262903) and [Boris Cherny's "How I use Claude Code today"](https://x.com/bcherny/status/2135821781680509089), both read on 2026-12-30.

## Planning

- **Interview first.** Before a big piece of work, Claude asks about anything unclear, starting with the answers that would change the design, and gives a best guess with each question.
- **Describe the outcome, not the steps.** State the goal, the constraints and how we'll know it's done. Use a number where there is one.
- **Be ambitious.** Design the whole app up front, with the user involved in the key decisions. Build it in small, reviewable pieces.
- **Write principles down in the repo.** Product, design and security principles live in `docs/`, so every session works from the same ones.

## Building

- **Test first.** Write a failing test, then the code that makes it pass.
- **Keep the seating logic separate from the screens**, so it can be tested on its own.
- **Add dependencies only when they're needed.**
- **Record departures.** If work has to depart from the plan, take the safer option and write down what changed and why.

## Checking

- **Claude checks its own work in the running app**, not only with tests. A `verify` skill will describe how to start the app and click through it.
- **No "done" on a broken build.** A Stop hook will run the tests before Claude can finish.
- **Challenge important conclusions.** For critical code, a second, fresh agent tries to prove the first one wrong.
- **Review by risk.** Look hardest at what is difficult to undo: login, student data, deletion and database migrations. Claude says what it checked, what it didn't, and which decisions it made.

## Improving

- **Corrected twice? Make it a rule** in `CLAUDE.md`. Use a skill for a whole process.
- **Ask what was missing.** When Claude gets something wrong, ask what it would have needed to see to get it right.

## Later, once there is something to run

- Small pull requests with automated checks and a code review, as described in [QUALITY.md](QUALITY.md). Agents merge when both are clean, and the user tries what was built.
- Cloud sessions and a Claude Project for larger features. Both need the code on GitHub.
- Clear rules for what auto mode must not touch.
- Scheduled upkeep, such as flaky tests, dead code and outdated docs.
- An interactive overview of how the app works.
