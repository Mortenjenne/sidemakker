# Try it

What was built, and how to try it on your own computer. Everything in the app is made up: names, class and room.

You need Node 24 or newer, pnpm, Chrome and Postgres. If you have Docker, this gives you a Postgres of its own. `docker rm -f sidemakker-db` removes it again.

```sh
docker run -d --name sidemakker-db -p 127.0.0.1:5432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=sidemakker postgres:17
```

If you have your own Postgres, make an empty database called `sidemakker`, and write its address in `.env` after the second line below. Then:

```sh
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm build
pnpm start
```

Then open http://localhost:3000. To try it on a phone, connect it to the same network and open the address that `pnpm start` calls "Network".

## Ticket 5: type a class code

1. Open the app. Press the button with nothing in the box: it tells you what to do.
2. Type any code, with or without spaces. The answer is friendly, and your text is still there.
3. Correct it and press Enter. You get a new answer right away.

Not checked: a real phone, Safari, Firefox and a real screen reader.

## Ticket 6: find a seat

1. Open http://localhost:3000/plan/eksempel on a phone and on a computer.
2. Ask someone who hasn't seen it to find Sebastian. It should take a few seconds.
3. Open http://localhost:3000/plan/forkert to see what a wrong code looks like.

The box on the start page doesn't lead to the plan yet. That comes with ticket 9.

Not checked: a real phone, Safari, Firefox, a real screen reader, and someone who sees the page for the first time.

Ideas that weren't built:

- Tap your own name in the list, and your table lights up in the drawing.
- A version made for printing, for the classroom door.

## Ticket 7: seat a class with one press

1. Open http://localhost:3000/laerer and press the black button. Watch the names find their seats.
2. Press it ten times, also quickly. Yusuf and Åse always share a table. Noah never sits with Oskar or Emil, and Emma K never with Emma S.
3. Three other made-up classes show what can happen:
   - http://localhost:3000/laerer?klasse=2 has 23 students, so one sits alone.
   - http://localhost:3000/laerer?klasse=3 has 27 students for 24 seats.
   - http://localhost:3000/laerer?klasse=4 has rules that can't be followed.

The page has no login, so it must not go on the internet yet.

Not checked: a real phone, Safari, Firefox and a real screen reader.

Ideas that weren't built:

- When the rules can't be followed, say which of them get in each other's way.
- Undo, so that a good plan isn't lost by one press too many.
- Seat only half of the class again.

## Ticket 8: find the plan again

1. Open http://localhost:3000/laerer, press the button, and close the browser. Open the page again: everyone sits where they sat.
2. Open the same page on a phone. It shows the same plan.
3. Stop the database (`docker stop sidemakker-db`) and press the button. The plan stays on the screen, and you are told that it wasn't saved.
4. Start it again (`docker start sidemakker-db`) and press "Gem igen". It is saved.

Not checked: a real phone, Safari, Firefox, and two people changing the same plan at once. The last one to save wins.

Ideas that weren't built:

- Save on the device as well, so a plan also survives a closed browser without a connection.
- Tell the teacher if the plan was changed on another device.
