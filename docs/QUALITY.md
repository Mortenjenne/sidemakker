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
| A person decides when something is delivered                    | Same: the user presses auto-merge                                                                                                |
| Important choices are written down with the reason              | Same, in the pull request                                                                                                        |
| `ready/` branches and the `gh tt` commands                      | A pull request with auto-merge                                                                                                   |
| A secret key that can push to main                              | Not needed. GitHub merges by itself, which is safer in a public repository                                                       |
| Pull requests are optional                                      | Always used, because Claude writes most of the code and the user needs one place to read it                                      |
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

Everything runs at the same time, and all of it must be green:

- Types, lint, complexity and architecture rules. For example: seating logic may not know about screens, and shows may not know about rules.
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

## The morning

1. A red night opens **one** issue that says what failed and which changes went in since the last green night.
2. That issue is the first job of the day. Nothing else is merged before it is fixed or the change is taken back.
3. A fault found at night gets a quick test in step 2, so the same fault is stopped earlier next time.

A test that fails now and then is fixed or removed the same day. It is never just run again until it is green.

## The board

Backlog, Ready, In progress, **Measure**, Done. **At most two issues in progress.** Every issue says what it looks like when it is finished and fits in a day. One issue is one branch and one pull request.

**On main is not done.** An issue waits in Measure until the change is live and has met its goals on the real server. Small changes are measured by the script alone, so the column doesn't become a new queue. A whole feature is also played through by a person. If the numbers don't hold, the feature is switched off and gets a new issue.

A pull request says "Part of #5", not "Closes #5", because GitHub would otherwise close the issue at the merge, before it is measured.

### Ready to start

Every issue uses [the same card](../.github/ISSUE_TEMPLATE/ticket.md). It follows Addy Osmani's format for tasks, with a user story and the problem, solution and value on top. It is ready when:

- it goes through all layers, and someone can use the result the same day
- it has at most three acceptance criteria, each answered with yes or no, and the verification covers what happens when something goes wrong
- it is size M or smaller, and has no open questions
- the issues it waits for are done

### Labels, size and milestone

- **Labels** say which part of the app an issue is about: `planner`, `student page`, `show` or `server`. `security review` means that a fresh agent tries to break the change before the merge. A label that would sit on nearly every issue is not worth having.
- **Size** is XS, S or M.
- **Milestone** is the larger goal that the issue is part of.
- **Priority** is the order on the board. The top card in Ready comes first.

### Done for every ticket

- All acceptance criteria are met, and new behaviour has a test that fails without the change.
- It works on both phone and computer, by touch, mouse and keyboard.
- The gate is green, and the user has approved the change.
- It has been tried where it is really used. Until the app is live, that is the finished build on the user's own computer.
- The docs say how things are now.

## Who says yes

- Claude opens the pull request and writes what was checked and what wasn't.
- The user presses "auto-merge", which is their approval. GitHub then merges as soon as the gate is green.
- Login, student data, deletion, migrations and the gate itself also get a review by a fresh agent that tries to break the change.
- Nobody weakens a check to get a green result. Changing a limit is its own pull request with a reason.

## What GitHub allows

- Rules that block main, auto-merge and CodeQL are free for a public repository on a personal account.
- A merge queue is not: it needs an organization. Instead, a branch must be up to date with main before it is merged.
- GitHub switches nightly runs off after 60 days without activity, such as a summer holiday. They must then be switched on again.

## What the gate can't check

- **How smoothly the show runs.** GitHub's machines are not a classroom computer. The gate can limit the show's size and complexity, but the speed is measured by hand on the real screen.
- **Whether the show is impressive.** That takes people.

## What runs today

The gate grows with the app, and each check is added together with the first feature it can test. There is no app yet, so these run now:

| When         | What                                                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Every commit | Formatting, lint, tests, and a search for passwords, keys and private words                                                             |
| Pull request | The same checks, CodeQL, a check of new packages, and a stop if last night was red                                                      |
| Every night  | The tests ten times over and a check of all packages for known security holes. A red night opens one issue, and a green night closes it |

A pull request that fixes a red night gets the label `fixes-red-night`, so it can get through.

Run the checks yourself with `pnpm check`. Private words, such as the school's name, are listed in a file called `.private-words` that never leaves the user's computer.

### Tried on GitHub, 2026-12-30

| Tried                                            | Result                                             |
| ------------------------------------------------ | -------------------------------------------------- |
| Pushing straight to main                         | Refused                                            |
| Committing a broken test                         | Stopped before the commit                          |
| A pull request with a broken test                | Could not be merged                                |
| A night with a broken test                       | Opened one issue                                   |
| A healthy pull request while that issue was open | Could not be merged                                |
| A green night                                    | Closed the issue, and the pull request could go on |

The pull request gate took about 80 seconds, most of it CodeQL.
