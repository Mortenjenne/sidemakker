# The parachute jump, a tryout

The way to play the parachute jump until the app has a page for it. The film itself is in `src/shows/parachute`. This is only the menu, the made-up names and the measuring, and it is thrown away when the app has taken over.

```sh
pnpm install
pnpm tryout:parachute
```

Open http://localhost:4000 in Chrome. F is full screen and Esc stops.

- **Ét hop** follows one jumper from the red lamp to the chair.
- **Hele klassen, 24 hop** is the same jump with everyone.
- **Mål computeren** plays the hardest twenty seconds three times, with more to draw each time, and then shows a table.

The numbers in the corner are pictures per second right now, and in the slowest twentieth so far. The slowest is the one that matters, because that is what the eye sees as jerks.

## In the classroom

1. Connect the big screen, open the page in Chrome and press F.
2. Press "Mål computeren" and wait a minute. Every line should say "godt nok", which is at least 30 in the slowest twentieth.
3. Take a picture of the table. It goes into `docs/TECH.md`.
4. Play "Hele klassen" with the best level that was good enough. Stand at the back wall: can you read the names at the bottom when they land?

If even "Få detaljer" is too slow, the real show needs a simpler look.

## Looking at one moment

http://localhost:4000/?t=24&n=24 shows second 24 with 24 jumpers, and `&detail=høj` chooses the level. `&room=horseshoe` and `&room=groups` choose other tables than rows.

Add `&from=-80,-14,40&to=-80,-12,-60` to look from one place to another, in metres from the middle of the classroom: x along the street, y up (the ground is at -16.6), and the lake at -z.
