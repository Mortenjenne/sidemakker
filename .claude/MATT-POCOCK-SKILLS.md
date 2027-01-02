# Skills from Matt Pocock

All 27 skills that he has released are here for both agents, from [mattpocock/skills](https://github.com/mattpocock/skills) at commit `558baad`, under [the MIT licence](MATT-POCOCK-LICENSE.txt). `skills-lock.json` lists 26 of them. His unfinished skills and the ones he has put aside are left out.

What is different here:

- `code-review` is called `two-axis-review`, because Claude Code has a skill of its own with that name. The text is his.
- `implement` is our own version: agents can start it too, it never commits to main, and it leaves the full test suites to the gate. It isn't in `skills-lock.json`, so an update can't overwrite it.

The rest is unchanged. What we do in another way is written in `docs/agents/`, so his files can be replaced.

**To update:** install the same names again with the newest commit in the address, for `claude-code` and `codex` and with `--copy`, and read what changed before you commit it. Install `code-review` by itself with `--rename two-axis-review`.
