# Quality gate

**Status: agreed by the user on 2026-12-30.** Which tools we use for the method below is Claude's recommendation. The gate builds on the one in an earlier project: trunk-based with a small kanban board, pull requests, strong checks, fast delivery to main, and slow tests at night.

**The idea:** a fast gate that nothing gets around, and a slow, thorough one while we sleep.

## The method: Kruse's principles, GitHub's own tools

That project used [TakT](https://github.com/devx-cafe/gh-tt/blob/main/docs/content/guide/workflow.md) by Lars Kruse. We keep its principles and leave out its tooling.

| From TakT                                                       | In Sidemakker                                                                                                                    |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Main is the only long-lived branch and can always go live       | Same                                                                                                                             |
| Every change starts as an issue and lands on main as one commit | Same                                                                                                                             |
| Nothing reaches main without passing the full gate              | Same                                                                                                                             |
| A person decides when something is delivered                    | Changed on 2026-12-30: agents merge when the gate and the reviews are clean                                                      |
| Important choices are written down with the reason              | Same, in the pull request                                                                                                        |
| `ready/` branches and the `gh tt` commands                      | A pull request, and our own `pnpm workon` and `pnpm deliver`                                                                     |
| A secret key that can push to main                              | Not needed. Everything goes through a pull request and the gate, which is safer in a public repository                           |
| Pull requests are optional                                      | Always used, because Claude writes most of the code, and there must be one place to read it and its reviews                      |
| Releases with version numbers                                   | Same, but agents write them and GitHub publishes them                                                                            |
| A dev container                                                 | Not used (decided by the user). Versions are locked in the project instead, and GitHub runs the same commands as our own machine |

It also follows [DORA's research](https://dora.dev/capabilities/trunk-based-development/) on trunk-based development: at most three active branches, merging to main at least once a day, and tests that answer within a few minutes, with about ten as the upper limit.

## What we learned from the earlier project

Read in its workflows, its docs and its last 100 runs on GitHub.

| There                                                                                                         | In Sidemakker                                                                         |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Worked:** one small issue, one branch, one commit on main.                                                  | Keep it.                                                                              |
| **Worked:** quick checks on every commit, the full gate before main, and a deploy of exactly what was tested. | Keep it.                                                                              |
| **Worked:** architecture and complexity rules checked by a machine.                                           | Keep them.                                                                            |
| The gate grew from about 5 to 11 minutes as tests were added.                                                 | A 5-minute limit. Slower tests move to the night.                                     |
| The SonarQube gate ran after the merge. It caused 15 of the 17 failed runs on main.                           | All code scanning runs before the merge.                                              |
| Only an agreement stopped people from pushing straight to main.                                               | GitHub blocks it, for everyone.                                                       |
| The nightly run only refreshed the docs site.                                                                 | The nightly run tests the app.                                                        |
| Pages were slow on the real server while the gate was green.                                                  | Queries are counted before main, and time is measured on the real server before Done. |
| Work went on for about a day while a check was red.                                                           | A red night blocks every pull request except the one that fixes it.                   |
| GitHub's alerts for unsafe packages were off.                                                                 | On from day one.                                                                      |

## The four steps

### 1. On every commit: seconds

Formatting, lint and a search for passwords and keys.

### 2. Pull request: at most 5 minutes, blocks main

As much as possible runs at the same time, and all of it must be green:

- Types, lint, complexity, the length of files and functions, and architecture rules. For example: seating logic may not know about screens, and shows may not know about rules.
- All logic tests, and database tests against a real Postgres, including every migration.
- A production build, and a few journeys in a real browser: log in, randomize, publish, find your seat. Each one runs in phone and computer size.
- **The privacy test:** the teacher's rules are not in the student page or in the show's data.
- CodeQL security scan, a check of new packages and a search for secrets.
- **The speed test:** each screen is opened with 2 students and with 30, and must use the same number of database queries. The student page uses one. Counting queries gives the same answer on every machine; counting seconds doesn't.
- The student page and the show stay under their size limits.

### 3. After the merge: live within minutes

The image that was tested goes live by itself, and a script measures it there: answer time, errors and page size, compared with the version before. A quick check of the live site follows, and if it fails, the previous version comes back by itself. Unfinished features are switched off with a flag, so main can always go live. Before real names are used, a separate test site is added and every version goes there first.

### 4. Every night

- Every browser journey in Chrome, Firefox and Safari's engine, at phone, computer and big-screen sizes.
- Screenshots of every screen and fixed moments of the show, compared with the approved ones.
- Randomizing thousands of made-up classes, to prove that no rule is ever broken quietly.
- Mutation testing: small faults are put into the seating logic on purpose, to see if the tests notice.
- A whole school opening the student page at once.
- Accessibility, an outside security scan of the test site, and a scan of packages and the image.
- Restoring a backup made of made-up data.
- The quick tests ten times over, to find tests that only fail now and then.

## Which tests to run while building

Asked for by the user on 2027-01-01, and made stricter on 2027-01-02. **Never run all the database tests or all the browser journeys on the user's computer.** It takes memory and time, and the gate runs everything before main and stops what fails. The time goes to trying the app instead.

| When                        | What to run                                                                                                                                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| While building              | All logic tests (`pnpm vitest run`), because they take three seconds. Of the others, only the files that are new or that the change touches: `pnpm test:db publish`, `pnpm test:e2e share publish` |
| Before the reviews          | Nothing more. Try the app yourself: is the logic right, is it easy to use, does it look right on a phone and a computer? Improve what isn't                                                        |
| After the reviews           | Only the tests for what was fixed. Look through the fixes and try them in the app. No second review                                                                                                |
| Right before `pnpm deliver` | `pnpm check`, which has no database or browser in it                                                                                                                                               |
| On the pull request         | Nothing here. The gate runs everything. If it fails, run only the file that failed                                                                                                                 |

- **Find the browser journeys by what people see.** Search `e2e/` for the address of the page and the words on the button. Don't use Playwright's `--only-changed`: it doesn't know which journeys use which part of the app. In ticket 27 it skipped the journeys about publishing, though that card was what had changed.
- **Some changes touch everything:** a migration, the login and `src/proxy.ts`, shared styles and layouts, `next.config.ts`, and a new or updated package. Run the files that try it most directly, and leave the rest to the gate.
- **A new address or file in `src/app`** also needs `pnpm test:db every-address`, which finds addresses by looking in the folders.
- **A journey that presses a key right after a page of a class opens** calls `isListening(page)` first, from `e2e/test.ts`. Otherwise the key is lost on a slow machine, and the test only fails now and then.
- **The browser tests try the finished build,** so run `pnpm build` first, or they test the version before.
- **Don't run the database tests and the browser journeys at the same time.** They share a Postgres, and the tests that measure time then fail. If one fails, run that file alone with `--workers=2` before anything else. If it fails there too, it is a real fault.

## The morning

1. A red night opens **one** issue that says what failed and which changes went in since the last green night.
2. That issue is the first job of the day. Nothing else is merged before it is fixed or the change is taken back.
3. A fault found at night gets a quick test in step 2, so the same fault is stopped earlier next time.

A test that fails now and then is fixed or removed the same day. It is never just run again until it is green.

## The board

Backlog, Ready, In progress, **Measure**, Done. **At most two issues in progress.** Every issue says what it looks like when it is finished and fits in a day. One issue is one branch and one pull request.

**On main is not done.** An issue waits in Measure until the change is live and has met its goals on the real server. Small changes are measured by the script alone, so the column doesn't become a new queue. A whole feature is also played through by a person. If the numbers don't hold, the feature is switched off and gets a new issue.

A pull request says "Part of #5", not "Closes #5", because GitHub would otherwise close the issue at the merge, before it is measured.

**The card follows the work.** `pnpm card 20 "In progress"` moves ticket 20, and adds its card if it is missing. It refuses a third ticket in progress.

**Two commands do the steps around the gate,** so none is forgotten. The idea is from TakT's `gh workon` and `gh deliver`. They use the user's own `gh` login, so they don't work in the cloud.

- `pnpm workon 26` starts a ticket: a branch called `ticket-26` from the newest main, and the card in In progress. It says why if the ticket can't start: a red night, unsaved work, two others in progress, three waiting to be tried, or a ticket it waits for.
- `pnpm deliver --reviewed COMMIT --text FILE` takes the finished branch to main. It opens the pull request, brings in main if it has moved, waits for the gate, merges exactly the commit that passed, and moves the card to Measure. `COMMIT` is the last one that was checked: by the reviewers, or by whoever built it when fixes came after the review. Nothing but main may have come after it. `FILE` is the text, after the template. If it stops, it says why, and the same command goes on from there, with a new text if you give one. The fix for a red night gets its label by itself. When the user asks for two tickets on one branch, write both numbers and a `--title`.

The commands can't see whether a review was good. Whoever runs `deliver` answers for that.

### Ready to start

Every issue uses [the same card](../.github/ISSUE_TEMPLATE/ticket.md). It follows Addy Osmani's format for tasks, with a user story and the problem, solution and value on top. It is ready when:

- it goes through all layers, and someone can use the result the same day
- it has at most three acceptance criteria, each answered with yes or no, and the verification covers what happens when something goes wrong
- it is size M or smaller, and has no open questions
- the issues it waits for are done

### Labels, size and milestone

- **Labels** say which part of the app an issue is about: `planner`, `student page`, `show` or `server`. `security review` means that a fresh agent tries to break the change before the merge. A label that would sit on nearly every issue is not worth having. GitHub puts `red-night` and `too-slow` on the issues it opens by itself.
- **Size** is XS, S or M.
- **Milestone** is the larger goal that the issue is part of.
- **Priority** is the order on the board. The top card in Ready comes first.

### Done for every ticket

- All acceptance criteria are met, and new behaviour has a test that fails without the change.
- It works on both phone and computer, by touch, mouse and keyboard.
- The gate is green, fresh agents have reviewed the change once, and everything serious they found is fixed and checked.
- It has been tried where it is really used. Until the app is live, that is the finished build on the user's own computer.
- The docs say how things are now.

## Who says yes

The user decided on 2026-12-30 that agents may merge, as long as the whole route is strong. The user then tries what was built.

- **Every ticket** is built with [`implement`](../.claude/skills/implement/SKILL.md): build test first, then two fresh agents review it, one against our standards and one against the issue. It is also tried in both sizes before the pull request. It starts with `pnpm workon` and ends with `pnpm deliver`. The user chose this shorter route on 2027-01-01, because the longer one used many tokens. In the cloud, or when the user asks for it, tickets follow [the longer route](../.claude/skills/ticket/SKILL.md).
- **One round of reviews is enough.** Decided by the user on 2027-01-01. All the review agents look at the finished change once, at the same time. Whoever built it then fixes what matters and checks the fixes: a test that fails without the fix, `pnpm check`, and a look at the whole difference since the review. The agents are not asked again. The pull request says what was fixed after the review, and which small findings were left.
- **Agents merge** by themselves when the gate is green and nothing serious from the reviews is left. Waiting for the user would make everything slow.
- **A risky change also gets a security review** by a fresh agent that tries to break it. A change is risky when its ticket has the label `security review`, or it touches login, stored student data, what is sent to students or the show, deletion, database migrations, the server, `.github/` or the scripts and settings behind `pnpm check` (new tests and a new version number are fine), or it changes how agents work.
- **The user approves first** only when a change loosens or removes a check or a rule for agents, or when it does something to the server or to real data.
- **Only what the user writes to Claude is a yes.** Anyone can comment on a public repository, so a comment never is.
- **The user tries every ticket** before it is closed. Tickets 5 to 11 are built in one go and tried together afterwards. After that, no new ticket starts while three merged ones are waiting. Otherwise we would only move the queue from building to checking.
- Nobody weakens a check to get a green result. Changing a limit is its own pull request with a reason.

GitHub enforces the gate for everyone. The reviews, the few approvals and the way releases are made are rules that agents follow, not something GitHub can stop. An agent could also change the gate in its own pull request, which is why such a change gets the security review, and why loosening a check always needs the user.

## Releases

Agents make the releases, with [the same steps](../.claude/skills/release/SKILL.md) each time. The idea is from TakT: numbered versions of main.

- **When:** the user has tried the first whole journey after ticket 9. After that, when a milestone is finished and tried, or an important fix is out.
- **How:** a pull request with a new version number and notes in plain language. GitHub publishes the release when main is green, so no agent needs a key that can push tags.
- **Numbers:** the first release is 0.1.0. Version 1.0.0 is the first one a real class uses, and the user approves it.
- A release says what is new. It doesn't put anything live. Merges do that, once ticket 10 is built.

## What GitHub allows

- Rules that block main, auto-merge and CodeQL are free for a public repository on a personal account.
- A merge queue is not: it needs an organization. Instead, a branch must be up to date with main before it is merged.
- GitHub switches nightly runs off after 60 days without activity, such as a summer holiday. They must then be switched on again.

## What the gate can't check

- **How smoothly the show runs.** GitHub's machines are not a classroom computer. The gate can limit the show's size and complexity, but the speed is measured by hand on the real screen.
- **Whether the show is impressive.** That takes people.

## What runs today

The gate grows with the app, and each check is added together with the first feature it can test. These run now:

| When         | What                                                                                                                                                                                                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every commit | Formatting, lint, types, the rules for which parts may know each other, a search through everything the student page is made of, tests, and a search for passwords, keys and private words                                                                                                                      |
| Pull request | The same checks except private words, tests against a real Postgres, a build of the app, journeys through it in Chrome in phone and computer size, a rehearsal in containers of going live, going back and restoring a backup, CodeQL, a check of new packages, and a stop if last night was red                |
| Every night  | The tests, those of the database and the browser journeys ten times over, and a check of all packages for known security holes. A red night opens one issue, and a green night closes it. The server also measures itself, and a page that is too slow opens an issue of its own, which doesn't stop other work |

A pull request that fixes a red night gets the label `fixes-red-night`, so it can get through.

Run the checks yourself with `pnpm check`. Private words, such as the school's name, are listed in a file called `.private-words` that never leaves the user's computer. Commits made in the cloud are therefore not searched for them, and neither is the text of issues and pull requests.

### Tried on GitHub, 2026-12-30

| Tried                                            | Result                                             |
| ------------------------------------------------ | -------------------------------------------------- |
| Pushing straight to main                         | Refused                                            |
| Committing a broken test                         | Stopped before the commit                          |
| A pull request with a broken test                | Could not be merged                                |
| A night with a broken test                       | Opened one issue                                   |
| A healthy pull request while that issue was open | Could not be merged                                |
| A green night                                    | Closed the issue, and the pull request could go on |

The pull request gate took about 80 seconds then, most of it CodeQL. By 2027-01-01 it took 200 to 240, and once 278, because everything about the app ran one after the other. Since ticket 49 the app is built once, and the browser journeys and the rehearsal try that same build at the same time.
