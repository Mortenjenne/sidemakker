import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { measurePage, slowest, table } from "./measure.mjs";

test("95% within means that one in twenty was slower", () => {
  const times = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(slowest(times, 0.95), 95);
  assert.equal(slowest(times, 0.5), 50);
  assert.equal(slowest([7], 0.95), 7);
});

test("counts time, size and answers that are wrong", async () => {
  let asked = 0;
  const server = createServer((_, response) => {
    asked++;
    response.writeHead(asked % 10 === 0 ? 500 : 200).end("x".repeat(1234));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const numbers = await measurePage(`http://127.0.0.1:${server.address().port}/`, 200);
  assert.equal(asked, 151);
  assert.equal(numbers.errors, 15);
  assert.equal(numbers.bytes, 1234);
  assert.ok(numbers.half <= numbers.most);
  server.close();
});

test("an address that doesn't answer is only errors", async () => {
  const numbers = await measurePage("http://127.0.0.1:9/", 200);
  assert.equal(numbers.errors, 150);
});

test("only numbers are taken from the file with those from before", () => {
  const now = { "Start page": { half: 12, most: 30, errors: 0, bytes: 900 } };
  const odd = { "Start page": { half: "::error::x", most: null, errors: {}, bytes: 800 } };
  assert.match(table(now, odd), /\| 12 ms \| 30 ms \| 0 \| 900 B \(800 B\) \|/);
});

test("the table shows the numbers from before in brackets, if there are any", () => {
  const now = { "Start page": { half: 12, most: 30, errors: 0, bytes: 900 } };
  assert.match(table(now), /\| Start page \| 12 ms \| 30 ms \| 0 \| 900 B \|/);
  const before = { "Start page": { half: 10, most: 25, errors: 1, bytes: 800 } };
  assert.match(
    table(now, before),
    /12 ms \(10 ms\) \| 30 ms \(25 ms\) \| 0 \(1\) \| 900 B \(800 B\)/,
  );
});
