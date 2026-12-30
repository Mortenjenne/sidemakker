# Sidemakker

A web app where a teacher makes seating plans, and the class watches the seats being drawn on the big screen. _Sidemakker_ is Danish for the person you sit next to.

**Being built.** So far there is a start page with a box for the class code, a page where students see their seats, and a page where the teacher seats a made-up class with one press and publishes the plan.

- [Product](docs/PRODUCT.md): what we're building
- [Design](docs/DESIGN.md): how it should look and feel
- [Technology](docs/TECH.md): tools, security, speed and build order
- [Quality gate](docs/QUALITY.md): how a change reaches main
- [Going live](docs/SERVER.md): how a version reaches the server, and what must be ready first
- [Try it](docs/TRY-IT.md): what is built so far, and how to try it
- [Working principles](docs/WORKING-PRINCIPLES.md): how we build with Claude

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
