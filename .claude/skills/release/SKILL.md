---
name: release
description: Release a new version of Sidemakker - choose the number, write the notes and open the pull request that makes GitHub publish it. Use when a milestone is finished, when an important fix is merged, or when asked for a release.
---

# Release a version

A release tells people what is new. It doesn't put anything on the server.

## When

- The first one comes after ticket 9, when the user has played the whole journey and said go.
- After that, when a milestone is finished: all its tickets are closed, which means that the user has tried them.
- An important fix is merged and the user has tried it.
- Never while an issue labelled `red-night` is open.
- Never when nobody would notice anything new, for example after a milestone with only a prototype.

## Which number

`major.minor.patch`, after [Semantic Versioning](https://semver.org), counted from what users notice:

| Part  | Goes up when                                                                          | Example |
| ----- | ------------------------------------------------------------------------------------- | ------- |
| major | A class uses it for real for the first time, or people must do something in a new way | 1.0.0   |
| minor | People can do something new                                                           | 0.2.0   |
| patch | Something that was wrong now works                                                    | 0.2.1   |

The first release is 0.1.0. **Ask the user before any new major version.** 1.0.0 needs every point under "Version one is done when" in `SPEC.md`.

## How

The three rules at the top of the [ticket skill](../ticket/SKILL.md) and its section "In the cloud" count here too.

1. Find everything merged since the last release: `gh api repos/Mortenjenne/sidemakker/releases/latest` and `git log`. If there is no release yet, take everything, and make it 0.1.0.
2. Add a section at the top of `CHANGELOG.md`, right under the introduction:

   ```markdown
   ## 0.1.0 - 2027-01-15

   One sentence about what this release means for the class.

   - Seat a whole class with one press.
   - Open the plan on a phone with a code.
   ```

   Use `###` for headings inside the notes, never `##`. Write for the teacher, not for developers. Leave out changes that nobody notices. Say so if people must do something.

3. Set the same number in `package.json`. The gate refuses it when the number and the newest notes don't match.
4. Open a pull request with only these two files, and call it "Release 0.1.0". Leave out "Part of", because a release has no ticket. It is reviewed and merged like any other change, with one fresh agent that compares the notes with what was really merged.
5. When main is green, GitHub creates the version tag and the release. Check that it is there, and give the user the link and the notes. If it isn't, read the failed run and tell the user why.

Never create a release or push a tag yourself, change a published release or use a number again. If a release was wrong, fix it in a new one.
