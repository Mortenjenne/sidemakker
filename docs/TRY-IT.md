# Try it

How to run the finished app on your own computer. Use made-up names only.

You need Node 24 or newer, pnpm, Chrome and Postgres. With Docker, this gives you a Postgres of its own, and `docker rm -f sidemakker-db` removes it again:

```sh
docker run -d --name sidemakker-db -p 127.0.0.1:5432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=sidemakker postgres:17
```

With your own Postgres, make an empty database called `sidemakker`, and write its address in `.env` after the second line below. Then:

```sh
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm teacher
pnpm build
pnpm start
```

Write a `PHONE_PASSWORD` in `.env` before `pnpm teacher`, as the file says. The command asks for an email and a password of at least 20 characters, and shows a QR code for an authenticator app on your phone. Then open http://localhost:3000/teacher.

**After a new version:** look for new lines in `.env.example`, and run `pnpm db:migrate` and `pnpm build` again.

**On a phone:** connect it to the same network and open `http://`, the computer's own address on the network and `:3000`. To log in from it, add `ALLOW_HTTP=yes` to `.env`. To scan a class's QR code, set `APP_ADDRESS` to that same address.

**The parachute jump** needs neither a database nor a build: `pnpm tryout:parachute`, and then http://localhost:4000. [Its README](../tryouts/parachute/README.md) says more.

## What to try in a ticket

The steps are in the ticket's pull request, together with what nobody has checked. A real phone, Safari, Firefox and a real screen reader are never checked by an agent, so start there.
