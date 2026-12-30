# Try it

What was built, and how to try it on your own computer. Everything in the app is made up: names, class and room.

You need Node 24 or newer, pnpm and Chrome.

```sh
pnpm install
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
