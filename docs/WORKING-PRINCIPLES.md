# Working principles

Why we work the way we do. The steps are in [QUALITY.md](QUALITY.md). Based on [Addy Osmani's "How to hand Claude Code bigger work"](https://x.com/addyosmani/status/2136723307953262903) and [Boris Cherny's "How I use Claude Code today"](https://x.com/bcherny/status/2135821781680509089).

- **Interview first.** Before a big piece of work, ask about anything unclear, starting with the answers that would change the design. Give a best guess with each question. `grill-with-docs` does this.
- **Describe the outcome, not the steps.** State the goal, the constraints and how we'll know it's done. Use a number where there is one.
- **Be ambitious.** Design the whole up front, with the user in the key decisions. Build it in small, reviewable pieces.
- **Record departures.** If work has to depart from the plan, take the safer option and write down what changed and why.
- **Try it in the running app,** not only with tests. Two faults in an earlier project got past more than a thousand automated tests and only showed when the app was used for real.
- **Challenge important conclusions.** For critical code, a second, fresh agent tries to prove the first one wrong.
- **Review by risk.** Look hardest at what is difficult to undo: login, student data, deletion and database migrations. Say what was checked, what wasn't, and which decisions were made.
- **Measure on the real server.** An earlier project had calls of 4.5 seconds while every check was green.
- **Ask what was missing.** When an agent gets something wrong, ask what it would have needed to see to get it right. Corrected twice? Make it a rule in `AGENTS.md`. Use a skill for a whole process.
