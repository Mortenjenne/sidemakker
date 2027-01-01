import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { isPacked, measurePage, measureRounds, slowest, table } from "./measure.mjs";

/** A small server for one test. It is closed also when a check fails, or the run would never end. */
async function serve(t, answer) {
  const server = createServer(answer);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

test("95% within means that one in twenty was slower", () => {
  const times = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(slowest(times, 0.95), 95);
  assert.equal(slowest(times, 0.5), 50);
  assert.equal(slowest([7], 0.95), 7);
});

test("counts time, size and answers that are wrong", async (t) => {
  let asked = 0;
  const address = await serve(t, (_, response) => {
    asked++;
    response.writeHead(asked % 10 === 0 ? 500 : 200).end("x".repeat(1234));
  });
  const numbers = await measurePage(`${address}/`, 200);
  assert.equal(asked, 180);
  assert.equal(numbers.errors, 15);
  assert.equal(numbers.bytes, 1234);
  assert.ok(numbers.half <= numbers.most);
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

test("opening the connections is not part of the time", async (t) => {
  const connections = new Set();
  let openedLate = 0;
  let asked = 0;
  const address = await serve(t, (request, response) => {
    asked++;
    if (!connections.has(request.socket) && asked > 30) openedLate++;
    connections.add(request.socket);
    // Slow enough that all 30 are under way at once.
    setTimeout(() => response.end("hello"), 20);
  });
  await measurePage(`${address}/`, 200);
  assert.equal(connections.size, 30);
  assert.equal(openedLate, 0);
});

test("gives the numbers for every page in each of three rounds", async (t) => {
  const address = await serve(t, (request, response) => {
    response.writeHead(request.url === "/laerer" ? 401 : 200).end("x".repeat(request.url.length));
  });
  const numbers = await measureRounds(address, "/plan/ABCD2345");
  assert.deepEqual(Object.keys(numbers), [
    "Start page",
    "Health check, asks the database",
    "Login page",
    "Student page",
  ]);
  for (const rounds of Object.values(numbers)) {
    assert.equal(rounds.length, 3);
    for (const { errors } of rounds) assert.equal(errors, 0);
  }
  assert.equal(numbers["Student page"][0].bytes, 14);
});

test("it is seen whether the web server in front packs what it sends", async (t) => {
  const packed = await serve(t, (_, response) =>
    response.writeHead(200, { "Content-Encoding": "gzip" }).end(gzipSync("x")),
  );
  const plain = await serve(t, (_, response) => response.end("x"));
  assert.equal(await isPacked(packed), true);
  assert.equal(await isPacked(plain), false);
});
