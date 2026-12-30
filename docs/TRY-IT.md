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

## Ticket 7: seat a class with one press

1. Open http://localhost:3000/laerer and press the black button. Watch the names find their seats.
2. Press it ten times, also quickly. Yusuf and Åse always share a table. Noah never sits with Oskar or Emil, and Emma K never with Emma S.
3. Three other made-up classes show what can happen:
   - http://localhost:3000/laerer?eksempel=ulige has 23 students, so one sits alone.
   - http://localhost:3000/laerer?eksempel=for-mange has 27 students for 24 seats.
   - http://localhost:3000/laerer?eksempel=umulig has rules that can't be followed.

The page has no login, so it must not go on the internet yet.

Not checked: a real phone, Safari, Firefox and a real screen reader.

Ideas that weren't built:

- When the rules can't be followed, say which of them get in each other's way.
- Undo, so that a good plan isn't lost by one press too many.
- Seat only half of the class again.
