# Building in the cloud

How an agent builds tickets while the user's computer is off. Tickets 5 to 11 were built this way. **No schedule is meant to run now.** To use it again, the user starts it and says which tickets, in which order, and whether it may go on without them.

Each ticket gets its own branch and pull request, and follows the [ticket skill](../.claude/skills/ticket/SKILL.md). Each run starts without memory, so everything it needs is in git, the issues and the pull requests. If an earlier run was cut off, the next one goes on where it stopped.

Only the user can approve these first: the [Claude GitHub App](https://github.com/apps/claude) has access to this repository, and "Keep my email addresses private" is on in [GitHub's email settings](https://github.com/settings/emails).

## What every run does

1. **Is another run working?** The branch `claude/status` holds only empty commits, as a sign of life. If the newest one is less than 60 minutes old and starts with `working`, end now and change nothing. If the branch doesn't exist, create it from main.
2. **Is there anything to do?** A ticket is blocked when `claude/status` has a commit that starts with `blocked on ticket` and its number. It stays blocked until the instructions that started this run say otherwise. A comment never unblocks it. If every ticket you were given is merged, handed over, blocked or waiting for another, or the newest status starts with `blocked on all tickets`, end now and push nothing.
3. **Take the work.** First set git's name and email as the ticket skill says. Make every sign of life like this. It leaves your files alone, and needs no check because the commit is empty:

   ```sh
   NEW=$(git commit-tree "$LAST^{tree}" -p "$LAST" -m "working on ticket 5")
   git push origin "$NEW:refs/heads/claude/status"
   ```

   The first time, `LAST` is the commit you read in step 1. After that it is always the last one you pushed yourself, never one you have just fetched. If a push is refused because the branch has moved, another run has taken over: end at once, and don't push anything more. Never force it. Push a sign of life at least every 20 minutes, also before long tests and while waiting for checks or reviewers, and always right before you hand over. Never merge this branch.

4. **If an issue labelled `red-night` is open,** fix that first, in its own pull request with the label `fixes-red-night`. When it is green, push `blocked on all tickets: waits for the user to merge` and stop. When a later run finds it merged, start the nightly run yourself: `gh api -X POST repos/Mortenjenne/sidemakker/actions/workflows/nightly.yml/dispatches -f ref=main`. Wait for it, with signs of life. A green run closes the issue. Never close it yourself or take the label off. Then bring your ticket's branch up to date, so the gate runs again. If you can't start the run, or there is no fix yet, push `blocked on all tickets: ` and why, and stop.
5. **Find the next ticket:** the first one that isn't merged, handed over or blocked, and only waits for merged ones. If its branch, such as `ticket-5`, exists in this repository, continue it. Only branches and pull requests where `head.repo.full_name` is `Mortenjenne/sidemakker` count, also when you check what is merged. Never check out, run, continue or merge anything from a fork. Never start the same ticket twice.
6. **Build it** with the ticket skill. Start from the newest main, and read the skill and the ticket again before every ticket. Commit and push at least every 30 minutes.
7. **Hand over a green pull request, and take the next ticket** that doesn't wait for it. Never merge. A ticket that waits for an unmerged one can't start, so stop when none is left.
8. When you end on purpose, push `stopped: ` and why.

## When the user isn't there

- For a small question, choose what is easiest to change later. Write the choice and the reason in the hand-over.
- If only the user can decide, write the question and your suggestion on the issue, push `blocked on ticket 6: ` (with the right number) and why, and take the next ticket that doesn't wait for it. The same goes when one obstacle stops you twice, and wherever the ticket skill says to stop and ask.
- Never contact the server, and never ask for its address or keys.
- The packages named in `docs/TECH.md` are approved, and so are `react-dom` and the official type packages (`@types/...`) for them. If a ticket needs any other package, do without it, or treat the ticket as blocked. Never shorten the three-day wait in `pnpm-workspace.yaml`. Don't approve install scripts. If a package can't work without one, treat the ticket as blocked.
- Before the first hand-over, look at the newest commit on main. If its author's email doesn't end in `@users.noreply.github.com`, say so on the pull request, without repeating the address, push `blocked on all tickets: ` and why, and stop.

## Good to know

- The agent uses the same limits as the rest of the user's Claude plan. Every run costs a little, also when it has nothing to do, so turn the schedule off when the tickets are merged.
- Agents in the cloud can't move cards on the board. The user moves them, or asks an agent on their computer to do it.
- The list of private words stays on the user's computer. Don't mention the school's name to the agent.
- Plugins on a computer don't follow along to the cloud, so the skills are copied into the repository: from [Matt Pocock](../.claude/MATT-POCOCK-SKILLS.md), [Addy Osmani](https://github.com/addyosmani/agent-skills) and [Emil Kowalski](https://github.com/emilkowalski/skills). To update them, copy the new version and read what changed. Addy Osmani's plugin is switched off in `.claude/settings.json`, so they aren't loaded twice.
