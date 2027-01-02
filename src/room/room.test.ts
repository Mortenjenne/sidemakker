import { expect, test } from "vitest";
import { roomToGrow } from "./room";

const room = { width: 800, depth: 800 };

test("tables side by side grow until they touch", () => {
  const spots = [
    { x: 300, y: 400 },
    { x: 480, y: 400 },
  ];
  expect(roomToGrow(room, spots)).toBeCloseTo(180 / 120);
});

test("tables behind each other leave room for the chairs", () => {
  const spots = [
    { x: 400, y: 300 },
    { x: 400, y: 457.5 },
  ];
  expect(roomToGrow(room, spots)).toBeCloseTo(157.5 / 105);
});

test("a table grows no further than the nearest wall", () => {
  expect(roomToGrow(room, [{ x: 90, y: 400 }])).toBeCloseTo(90 / 60);
  expect(roomToGrow(room, [{ x: 720, y: 400 }])).toBeCloseTo(80 / 60);
  expect(roomToGrow(room, [{ x: 400, y: 70 }])).toBeCloseTo(70 / 52.5);
  expect(roomToGrow(room, [{ x: 400, y: 740 }])).toBeCloseTo(60 / 52.5);
});

test("tables that already stand close are drawn in true size, never smaller", () => {
  const spots = [
    { x: 300, y: 400 },
    { x: 410, y: 400 },
    { x: 360, y: 505 },
  ];
  expect(roomToGrow(room, spots)).toBe(1);
});

test("an empty room is no problem", () => {
  expect(roomToGrow(room, [])).toBe(1);
});

test("turned tables grow until their real shapes meet", () => {
  // Front against front, 105 from middle to middle when they touch.
  const facing = [
    { x: 300, y: 400, angle: 90 },
    { x: 457.5, y: 400, angle: 270 },
  ];
  expect(roomToGrow(room, facing)).toBeCloseTo(157.5 / 105);
  // A slanted one reaches (120 + 105) / 2 / √2 out.
  expect(roomToGrow(room, [{ x: 100, y: 400, angle: 45 }])).toBeCloseTo(100 / 79.55, 3);
  const slanted = [
    { x: 300, y: 300, angle: 45 },
    { x: 400, y: 400, angle: 45 },
  ];
  expect(roomToGrow(room, slanted)).toBeCloseTo((100 * Math.SQRT2) / 120);
});
