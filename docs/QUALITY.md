# From ticket to main

How a change is built, tested, reviewed and merged. Agreed with the user on 2026-12-30.

**The idea:** a fast gate that nothing gets around, and a slow, thorough check while we sleep. Main is the only long-lived branch and can always go live. Every change starts as an issue and lands on main as one commit, through a pull request. The ideas are from [TakT](https://github.com/devx-cafe/gh-tt/blob/main/docs/content/guide/workflow.md) by Lars Kruse and [DORA's research](https://dora.dev/capabilities/trunk-based-development/).

## The board

Backlog, Ready, In progress, **Measure**, Done. **At most two issues in progress.** The top card in Ready comes first.

**On main is not done.** An issue waits in Measure until the change is live and has met its goals on the real server. Small changes are measured by the script alone. A whole feature is also played through by a person. If the numbers don't hold, the feature is switched off and gets a new issue. So a pull request says "Part of #5", not "Closes #5".

Two commands do the steps around the gate. They use the user's own `gh` login, so they don't work in the cloud.

- **`pnpm workon 26`** starts a ticket: a branch called `ticket-26` from the newest main, and the card in In progress. It says why if the ticket can't start: a red night, unsaved work, two others in progress, three waiting to be tried, or a ticket it waits for.
- **`pnpm deliver --reviewed COMMIT --text FILE`** follows the finished branch until it is ready for the user. It opens the pull request, brings in main if it has moved, waits for the gate, and gives the link. **It never merges.** `COMMIT` is the last one that was checked, by the reviewers or by whoever fixed what they found. Nothing but main may have come after it. `FILE` is the text, after the template, and becomes the text on main. If it stops, it says why, and the same command goes on from there, with a new text if you give one. The fix for a red night gets its label by itself. When the user asks for two tickets on one branch, write both numbers and a `--title`.
- **After the user has merged it, `pnpm deliver` once more** moves the card to Measure and removes the branch.

If main moves before the user has merged, run `pnpm deliver` again instead of pressing "Update branch" on GitHub.

`pnpm card 20 "In progress"` moves a card by itself, and adds it if it is missing. `pnpm card` alone, and every `pnpm workon`, give open issues without a card one in Backlog, because GitHub's own issues about red nights and slow pages can't reach the board. Issues by other people are left out. The commands can't see whether a review was good. Whoever runs `deliver` answers for that.

### Ready to start

Every ticket uses [the same card](../.github/ISSUE_TEMPLATE/ticket.md). It is ready when:

- it goes through all layers, and someone can use the result the same day
- it has at most three acceptance criteria, each answered with yes or no, and the verification covers what happens when something goes wrong
- it is size M or smaller, and has no open questions
- the issues it waits for are done

### Labels, size and milestone

- **The part of the app:** `planner`, `student page`, `show` or `server`.
- **`security review`** means that a fresh agent tries to break the change before the merge.
- **What an issue needs before it can be built:** [the triage labels](agents/triage-labels.md).
- **`red-night` and `too-slow`** are put on by GitHub, on the issues it opens by itself.
- **Size** is XS, S or M. **Milestone** is the larger goal that the issue is part of.

## Which tests to run while building

Asked for by the user on 2027-01-01, and made stricter on 2027-01-02. **Never run all the database tests or all the browser journeys on the user's computer.** It takes memory and time, and the gate runs everything before main. The time goes to trying the app instead.

| When                        | What to run                                                                                                                                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| While building              | All logic tests (`pnpm vitest run`), because they take three seconds. Of the others, only the files that are new or that the change touches: `pnpm test:db publish`, `pnpm test:e2e share publish` |
| Before the reviews          | Nothing more. Try the app yourself: is the logic right, is it easy to use, does it look right on a phone and a computer? Improve what isn't                                                        |
| After the reviews           | Only the tests for what was fixed. Look through the fixes and try them in the app                                                                                                                  |
| Right before `pnpm deliver` | `pnpm check`, which has no database or browser in it                                                                                                                                               |
| On the pull request         | Nothing here. If the gate fails, run only the file that failed                                                                                                                                     |

- **Find the browser journeys by what people see.** Search `e2e/` for the address of the page and the words on the button. Playwright's `--only-changed` misses journeys, because it doesn't know which use which part of the app.
- **Some changes touch everything:** a migration, the login and `src/proxy.ts`, shared styles and layouts, `next.config.ts`, and a new or updated package. Run the files that try it most directly, and leave the rest to the gate.
- **A new address or file in `src/app`** also needs `pnpm test:db every-address`.
- **A journey that presses a key right after a page of a class opens** calls `isListening(page)` first, from `e2e/test.ts`. Otherwise the key is lost on a slow machine.
- **The browser tests try the finished build,** so run `pnpm build` first.
- **Don't run the database tests and the browser journeys at the same time.** They share a Postgres, and the tests that measure time then fail. If one fails, run that file alone with `--workers=2`. If it fails there too, it is a real fault.

## Who says yes

**Agents never merge to main. The user does.** Decided by the user on 2027-01-02, instead of the rule from 2026-12-30 that agents may merge. An agent follows its pull request until the gate is green and it can be squash merged. The user then tries it and merges it.

- **Every ticket** is built with [`implement`](../.claude/skills/implement/SKILL.md): test first, then two fresh agents review it, one against our standards and one against the issue. It is tried in both sizes before the pull request. In the cloud, or when the user asks for it, tickets follow [the longer route](../.claude/skills/ticket/SKILL.md).
- **One round of reviews for each ticket, at the very end.** Whoever builds it first tries it, improves it and adds what the user asks for on the way. What can only be tried on GitHub, such as the gate, has run there first. Then all the review agents look at the finished change once, at the same time. No new reviews after a change or a fix, as the user said again on 2027-01-02. Whoever built it then fixes what matters and checks the fixes: a test that fails without the fix, `pnpm check`, and a look at the whole difference since the review. The pull request only mentions a finding that is still open and matters.
- **An agent's work ends at a green pull request** with nothing serious from the reviews left. It fixes a red gate itself, and answers what the user finds. Auto-merge counts as merging, so it is never switched on.
- **A risky change also gets a security review** by a fresh agent that tries to break it. A change is risky when its ticket has the label `security review`, or it touches login, stored student data, what is sent to students or the show, deletion, database migrations, the server, `.github/` or the scripts and settings behind `pnpm check` (new tests and a new version number are fine), or it changes how agents work.
- **Say it at the top of the pull request** when a change loosens or removes a check or a rule for agents, or needs something done on the server first. Ask before you do anything to the server or to real data.
- **Only what the user writes to an agent is a yes.** Anyone can comment on a public repository, so a comment never is.
- **The user tries every ticket before merging it,** and closes it when it has met its goals. No new ticket starts while three merged ones are waiting in Measure.
- **Nobody weakens a check to get a green result.** Changing a limit is its own pull request with a reason.

GitHub enforces the gate for everyone. That agents don't merge, the reviews and the way releases are made are rules that agents follow. GitHub can't stop an agent there, because it uses the user's own login.

### What each reviewer looks for

| Reviewer           | Question                                                                          | When             |
| ------------------ | --------------------------------------------------------------------------------- | ---------------- |
| Spec               | Did we build what the ticket asks for, all of it and nothing more?                | Every ticket     |
| Standards          | Does it follow our rules, and is the code simple and well placed?                 | Every ticket     |
| `security-auditor` | Can someone get in, see the rules or names, or do harm?                           | Risky changes    |
| `code-reviewer`    | Is it correct, readable, well placed, safe and fast? Takes the place of Standards | The longer route |
| `test-engineer`    | Would the tests notice if this broke?                                             | The longer route |

They start fresh and don't see each other's findings. The first two are the `two-axis-review` skill.

### Done for every ticket

- All acceptance criteria are met, and new behaviour has a test that fails without the change.
- It works on both phone and computer, by touch, mouse and keyboard.
- The gate is green, fresh agents have reviewed the change once, and everything serious they found is fixed and checked.
- It has been tried where it is really used.
- The docs say how things are now.

## The gate

What runs is in `.github/workflows` and in `pnpm check`. New checks are added together with the first feature they can test.

- **Every commit, in seconds:** formatting, lint, types, which parts may know each other, everything the student page is made of, tests, and a search for passwords, keys and private words. `.private-words` never leaves the user's computer, so neither the cloud nor GitHub can search for those words. Nothing searches the text of issues.
- **Pull request, at most 5 minutes, blocks main:** the same, and tests against a real Postgres, a build, journeys in Chrome in phone and computer size, a rehearsal of going live, going back and restoring a backup, CodeQL with its wider set of security queries, and a check of new packages. The journeys are split over three machines and the rehearsal over two. Slower tests move to the night.
- **The privacy test:** the teacher's rules are not in the student page or in the show's data.
- **The size test:** the student page stays under its size limit, and so will the show.
- **The speed test:** each screen is opened with 2 students and with 30, and must use the same number of database queries.
- **After the merge:** the image that was tested goes live by itself and is measured. If it fails, the version before comes back: [SERVER.md](SERVER.md). Unfinished features are switched off with a flag.
- **Every night:** the tests, those of the database and the browser journeys ten times over, CodeQL again, because new queries can find old mistakes, and a check of all packages. The journeys are split over five machines. To try a branch the same way: `gh workflow run nightly.yml --ref BRANCH`. Only a run on main opens or closes the issue.

Still to come, at night: Firefox and Safari's engine, big-screen size, screenshots of every screen and fixed moments of the show compared with the approved ones, thousands of made-up classes, mutation testing of the seating logic, a whole school opening the student page at once, accessibility, an outside security scan, and restoring a backup. Before real names are used, a separate test site is added and every version goes there first.

**What it can't check:** whether the show runs smoothly on the classroom's computer, and whether it is impressive. That takes people.

**What GitHub doesn't allow:** a merge queue needs an organization, so a branch must be up to date with main before it is merged. Nightly runs are switched off after 60 days without activity, such as a summer holiday, and must then be switched on again.

## The morning

1. A red night opens **one** issue that says what failed and which changes went in since the last green night.
2. That issue is the first job of the day. Nothing else is merged before it is fixed or the change is taken back. The fix gets the label `fixes-red-night`, so it can get through.
3. A fault found at night gets a quick test in the gate, so the same fault is stopped earlier next time.

A test that fails now and then is fixed or removed the same day. It is never just run again until it is green.

## Releases

Agents make them with [the release skill](../.claude/skills/release/SKILL.md), when a milestone is finished and tried, or an important fix is out. It is a pull request with a new version number and notes in plain language, and GitHub publishes it when main is green. Version 1.0.0 is the first one a real class uses, and the user approves it. A release says what is new. It doesn't put anything live: merges do that.
