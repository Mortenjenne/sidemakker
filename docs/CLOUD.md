# Building in the cloud

A scheduled cloud agent builds the tickets, one at a time and in order. Each ticket gets its own branch and pull request, follows the [ticket skill](../.claude/skills/ticket/SKILL.md), and is reviewed by fresh agents. It works when the user's computer is off.

The agent starts every hour. If an earlier run is still working, the new one ends at once. If the earlier one was cut off by a usage limit or a crash, the new one goes on where it stopped. Each run starts without memory, so everything it needs is in git, the issues and the pull requests.

## Before the first ticket

Only the user can approve these:

1. The [Claude GitHub App](https://github.com/apps/claude) has access to this repository.
2. "Keep my email addresses private" is on in [GitHub's email settings](https://github.com/settings/emails). Otherwise GitHub writes the user's address on every merge, and this repository is public.

## The order

Tickets 5, 6, 7, 8, 9, 10 and 11, without waiting for the user, who tries it all afterwards. The user decided this on 2026-12-30. It goes before "Stop and look afterwards" and "the server is ready" in the issues and the plan.

Two of them can only be built in part, and stay open:

- **10, going live:** build and test everything that runs on GitHub or in a container: the image, the check, the way back to the previous version, the backup and the measuring script. Never contact a server, and never ask for its address or keys. The step that goes live stays off until the user has set it up, and main must stay green without it.
- **11, the jump:** build it in `tryouts/parachute`, outside the app, with one jumper and with 24, and with the frame rate shown. The user judges it, and tries it in the classroom. Keep it out of the app's build.

There is one reason to stop on the way: if ticket 6 shows that Next.js can't send the student page cleanly without JavaScript, write it on the issue. Tickets 7 to 10 depend on that choice, so go straight to 11 and then stop.

## What every run does

1. **Is another run working?** The branch `claude/status` holds only empty commits, as a sign of life. If the newest one is less than 60 minutes old and starts with `working`, end now and change nothing. If the branch doesn't exist, create it from main.
2. **Is there anything to do?** If 5 to 11 are merged, or the newest status starts with `blocked` and nothing has changed since, end now.
3. **Take the work.** Push an empty commit, `working on ticket 5`. If the push is refused, another run was first, so end now. Never force it. Push a new sign of life at least every 20 minutes, also before long tests and while waiting for checks. Never merge this branch.
4. **If an issue labelled `red-night` is open,** fix that first.
5. **Find the next ticket:** the first one that isn't merged. If a branch or an open pull request for it exists, continue it. Never start the same ticket twice. Branches are called `ticket-5`, `ticket-6` and so on.
6. **Build it** with the ticket skill. Start from the newest main, and read the skill and the ticket again before every ticket. Commit and push at least every 30 minutes.
7. **Merge, hand over, and take the next one.** After the last ticket, write on issue 9 how the user tries the whole journey and the jump on their own computer, from an empty folder to a running app.
8. When you end on purpose, push `stopped: ` and why.

## When the user isn't there

- For a small question, choose what is easiest to change later. Write the choice and the reason in the hand-over.
- If only the user can decide, write the question and your suggestion on the issue, push `blocked: ` and why, and stop. The same goes when one obstacle stops you twice.
- If a ticket needs a package that `docs/TECH.md` doesn't name, do without it or stop.
- Before the first merge, look at the newest commit on main. If its author's email doesn't end in `@users.noreply.github.com`, don't merge anything. Leave the pull request ready, and stop as `blocked`.

## Good to know

- The agent uses the same limits as the rest of the user's Claude plan, also the weekly one. When a limit is reached, the work waits for the next run after it.
- When 5 to 11 are merged, turn the schedule off. Until then every run costs a little, also when it has nothing to do.
- The list of private words stays on the user's computer, so neither the cloud nor GitHub can search for the school's name. Don't mention it to the agent.
- Plugins on a computer don't follow along to the cloud. The skills and review agents a ticket needs are therefore in `.claude/`, copied from [Addy Osmani](https://github.com/addyosmani/agent-skills). To update them, copy the new version and read what changed.
- Agents in the cloud can't move cards on the board. The user moves them, or asks Claude on their computer to do it.
- An earlier project of the user's was built this way. Two faults got past more than a thousand automated tests and only showed when the app was used for real. That is why every ticket is tried, and why the user tries it too before anything is released.
