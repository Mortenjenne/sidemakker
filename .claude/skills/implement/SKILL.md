---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Before you change behaviour, call the Skill tool with "tdd".

Run typechecking regularly, and only the tests that are new or that the change touches. Never run the full suites here: the gate does. Before the review, try the finished app yourself instead, and improve its logic, use and looks. `docs/QUALITY.md` says more, under "Which tests to run while building".

Once done, commit your work to the current branch. Never commit to main: make a branch for the ticket first.

Then call the Skill tool with "two-axis-review" to review all commits made in this session, and start the `security-auditor` at the same time if the change is risky. Once is enough: fix what matters, check the fixes yourself, and commit them on top. Don't ask the agents again.
