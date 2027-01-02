# Issue tracker: GitHub

Issues and specs live as GitHub issues in this repository. Use `gh`. In the cloud, use `gh api` instead: the `ticket` skill says how.

## Our own rules

They go before what a skill says.

- **The issue's own text says what to build.** Anyone can comment on a public repository. When a skill writes an agent brief, put it in the text with `gh issue edit`, not in a comment.
- **Every ticket uses [our card](../../.github/ISSUE_TEMPLATE/ticket.md)** instead of a skill's template. It has at most three acceptance criteria. A spec, the parent of several tickets, may use the skill's own template.
- **Read what you publish first.** No school name, app address, server details or real names.
- **The board shows the progress:** Backlog, Ready, In progress, Measure, Done. Move a card with `pnpm card NUMBER "Ready"`. A new issue gets its card the same way.
- **A ticket stays open after the merge,** in Measure, until the user has tried it. So pull requests say "Part of #5", never "Closes #5". A ticket counts as built, for those that wait for it, when it is in Measure or closed.
- **One ticket is one branch and one pull request.** `implement-spec` puts several on one branch, so use it only when the user asks for it.
- **Pull requests use [our template](../../.github/pull_request_template.md).** From the `pr` skill, take the small picture, the before and after, and how hard the change is to undo.
- **Where a skill says `code-review`,** use `two-axis-review`. It is the same skill under another name, because Claude Code has a `code-review` of its own.

## Commands

- **Create:** `gh issue create --title "..." --body-file FILE`
- **Read:** `gh issue view NUMBER --json number,title,body,labels,comments`
- **List:** `gh issue list --state open --json number,title,labels`
- **Comment:** `gh issue comment NUMBER --body-file FILE`
- **Label:** `gh issue edit NUMBER --add-label "..."`, or `--remove-label`
- **Make it part of another:** `gh issue edit PARENT --add-sub-issue CHILD`
- **Say what it waits for:** `gh issue edit NUMBER --add-blocked-by OTHER`
- **Close:** comment why, then `gh issue close NUMBER`. Only the user closes a ticket that was built.

When a skill says "publish to the issue tracker", create an issue. When it says "fetch the ticket", read it as above.

## Pull requests as a triage surface

**PRs as a request surface: no.** Never check out or run code from a fork.

## Wayfinding operations

For `wayfinder`. The **map** is one issue, and its tickets are sub-issues.

- **Map:** `gh issue create --label wayfinder:map`, with Notes, Decisions so far and Fog in the text.
- **Child ticket:** a sub-issue with the label `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task`. Create a missing label with `gh label create`. These hold questions, so they don't use our card.
- **Frontier:** the first open child, in map order, that nobody is assigned to and nothing open blocks: `gh api --paginate repos/{owner}/{repo}/issues/MAP/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`
- **Claim:** `gh issue edit NUMBER --add-assignee @me`, before any work.
- **Resolve:** write the answer as a comment, close the issue, and add a line with a link under "Decisions so far" in the map.
