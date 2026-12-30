# Sidemakker

A web app where a teacher makes seating plans and students can see where they sit.

**Status: the spec, the plan and the quality gate are in place. No app code yet.** Build only the tickets that the user has started.

- The short contract for version one: [SPEC.md](SPEC.md)
- What we build next, in order: [tasks/plan.md](tasks/plan.md). The tickets are GitHub issues
- What we're building, what's decided and what's still open: [docs/PRODUCT.md](docs/PRODUCT.md)
- How it should look and feel, and what inspired it: [docs/DESIGN.md](docs/DESIGN.md)
- Technology, security, speed and build order: [docs/TECH.md](docs/TECH.md)
- The quality gate and how changes reach main: [docs/QUALITY.md](docs/QUALITY.md)
- How tickets are built in the cloud: [docs/CLOUD.md](docs/CLOUD.md)
- How we work: [docs/WORKING-PRINCIPLES.md](docs/WORKING-PRINCIPLES.md)

## Rules

- Build tickets with the `ticket` skill, and make releases with the `release` skill, from start to finish.
- The user is the only contributor. No "Co-Authored-By", "Generated with" or session links in commits and pull requests.
- Never put real student names or other real student data in code, tests, fixtures, screenshots or commits. Use made-up names.
- This repository is public. Never write the school's name, the app's address or server details in files, commits, issues or pull requests.
- When a product decision is made, update `docs/PRODUCT.md` in the same turn.
- Use the lightest process that fits. Small, clear changes go straight to a test and a fix. Save the interview, spec and tickets for new features or decisions that are hard to undo.
- Other skills are guidance, not a script. If a step adds nothing here, skip it and say so. In the `ticket` skill, never skip trying it, the review or the gate.
- Use `security-and-hardening` for login, the student view, stored student data and new dependencies.
- Keep this file short. Add a rule only after the same correction has been needed twice.
