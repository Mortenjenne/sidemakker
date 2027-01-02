# Domain docs

This repository has one context.

- **`GLOSSARY.md`**: the project's words. Use them in code, tests, issues and docs, and not the ones listed under _Avoid_. Older text may still have those: correct it when you change it anyway. It holds words only. Links to other docs are in `AGENTS.md`.
- **`docs/adr/`**: why something is built in a surprising way. Read those that touch your change. If you go against one, say so: "Goes against ADR-0003, but worth opening again because …"
- **`docs/PRODUCT.md`**: what the user has decided about how the app behaves. Product decisions go here, not in an ADR.

If a word you need is missing, either the project doesn't use it, or there is a gap. Use the `domain-modeling` skill to add it.
