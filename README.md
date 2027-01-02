# Sidemakker

A web app where a teacher makes seating plans, and the class watches the seats being drawn on the big screen. _Sidemakker_ is Danish for the person you sit next to.

**Being built.** So far a teacher can log in, make classes, decide who sits apart or together, seat everyone with one press, and share the plan with a code. Students see their seats without logging in. It is only used with made-up classes.

- [Product](docs/PRODUCT.md): what we're building
- [Design](docs/DESIGN.md): how it should look and feel
- [Technology](docs/TECH.md): tools, structure, data and speed
- [Security](docs/SECURITY.md): what we protect, and how
- [Decisions](docs/adr/): why some things are built in a surprising way
- [Glossary](GLOSSARY.md): the words we use
- [Quality gate](docs/QUALITY.md): how a change reaches main
- [Going live](docs/SERVER.md): how a version reaches the server, and what must be ready first
- [Try it](docs/TRY-IT.md): how to run the finished app on your own computer
- [Working principles](docs/WORKING-PRINCIPLES.md): how we build with agents, whose guide is [AGENTS.md](AGENTS.md)

## Run it

You need Node 24 or newer, pnpm, Chrome and Postgres 16 or newer. `docs/TRY-IT.md` shows a quick way to get Postgres.

```sh
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm dev
```

Then open http://localhost:3000.

## Run the checks

```sh
pnpm check
pnpm test:db
pnpm build
pnpm test:e2e
```

All names in this repository are made up.
