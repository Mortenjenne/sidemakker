import { expect, test } from "vitest";
import { ARROWS, nextTowards } from "./steer";

/** Three tables in each of four rows. The two seats at a table are one above the other. */
const seats = [0, 1, 2, 3].flatMap((row) =>
  [0, 1, 2].flatMap((column) =>
    [0, 1].map((seat) => ({ x: column * 90, y: row * 80 + seat * 22 })),
  ),
);
const from = (seat: number, arrow: keyof typeof ARROWS) => nextTowards(seats, seat, ARROWS[arrow]);

test("an arrow goes to the next seat that way, and stops at the edge", () => {
  expect(from(0, "ArrowRight")).toBe(2);
  expect(from(2, "ArrowLeft")).toBe(0);
  expect(from(0, "ArrowDown")).toBe(1);
  expect(from(1, "ArrowDown")).toBe(6);
  expect(from(0, "ArrowUp")).toBe(0);
  expect(from(23, "ArrowRight")).toBe(23);
});

test("every seat can be reached from the first one, also when the tables stand unevenly", () => {
  const uneven = seats.map(({ x, y }, i) => ({ x: x + ((i * 7) % 31), y: y + ((i * 11) % 17) }));
  const reached = new Set([0]);
  for (const seat of reached) {
    for (const arrow of Object.values(ARROWS)) reached.add(nextTowards(uneven, seat, arrow));
  }
  expect(reached.size).toBe(seats.length);
});
