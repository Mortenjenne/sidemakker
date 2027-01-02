import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { expect, test } from "vitest";

const src = join(import.meta.dirname, "..");
/** Spaces and comments. Each letter can be read in one way only, so the search is always quick. */
const GAP = String.raw`(?:\s|/\*(?:[^*]|\*(?!/))*\*/|//[^\n]*\n)*`;
/** Any way to name another file: from "x", import "x", import("x"), require("x"), also after a comment. */
const IMPORT = new RegExp(
  String.raw`\b(?:from|import|require)${GAP}(?:\(${GAP})?["'\`]([^"'\`]+)["'\`]`,
  "g",
);

function fileFor(from: string, name: string): string {
  const base = join(dirname(from), name.replace(/\.js$/, ""));
  const found = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(
    (file) => existsSync(file) && /\.\w+$/.test(file),
  );
  if (!found) throw new Error(`${relative(src, from)} imports ${name}, and there is no such file`);
  return found;
}

/** Every file of ours that a page is made of, however far away it is imported. */
function everythingBehind(start: string): string[] {
  const seen = new Set([start]);
  for (const file of seen) {
    for (const [, name] of readFileSync(file, "utf8").matchAll(IMPORT)) {
      // A nickname from package.json could lead anywhere.
      if (name?.startsWith("#")) throw new Error(`${relative(src, file)} imports ${name}`);
      if (name?.startsWith(".")) seen.add(fileFor(file, name));
    }
  }
  // Windows writes paths with another slash.
  return [...seen].map((file) => relative(src, file).replaceAll("\\", "/"));
}

const isTeachersOwn = (file: string) => /^seating\/|^server\/(planner|rules)|teacher/.test(file);

test("the student page can't reach the teacher's rules, not even through another file", () => {
  const files = everythingBehind(join(src, "app/plan/[code]/route.tsx"));
  expect(files).toContain("app/_components/seat-drawing.tsx");
  expect(files).toContain("room/room.ts");
  expect(files.filter(isTeachersOwn)).toEqual([]);
});

test.each(["page", "layout", "error", "not-found"])(
  "neither can the other pages that students see: %s",
  (page) => {
    expect(everythingBehind(join(src, `app/${page}.tsx`)).filter(isTeachersOwn)).toEqual([]);
  },
);

const SHOW_PAGE = "teacher/classes/[classId]/show/page.tsx";

test("only the page of the show fetches anything from one", () => {
  const starts = readdirSync(join(src, "app"), { recursive: true, encoding: "utf8" }).filter(
    (file) =>
      /(^|[\\/])(page|route|layout|template|loading|default|error|global-error|not-found)\.tsx?$/.test(
        file,
      ),
  );
  expect(starts.length).toBeGreaterThan(10);
  const others = starts.filter((start) => start.replaceAll("\\", "/") !== SHOW_PAGE);
  expect(others).toHaveLength(starts.length - 1);
  for (const start of others) {
    const files = everythingBehind(join(src, "app", start));
    // Also the address of a show's file, a worker, or three.js by itself.
    const isShow = (file: string) =>
      file.startsWith("shows/") ||
      /\bshows\/|["'`]three\b/.test(readFileSync(join(src, file), "utf8"));
    expect(files.filter(isShow), start).toEqual([]);
  }
});

test("what the browser gets on the show's page can't reach the teacher's rules", () => {
  const files = everythingBehind(
    join(src, "app", SHOW_PAGE.replace("page.tsx", "_components/show.tsx")),
  );
  expect(files).toContain("shows/parachute/film.ts");
  const known = /^seating\/|^server\/(planner|rules)|^texts\/.*teacher|_lib\/addresses/;
  expect(files.filter((file) => known.test(file))).toEqual([]);
});

test("the film is only fetched when it is used", () => {
  const folder = join(src, "app", SHOW_PAGE.replace("page.tsx", "_lib"));
  const names = readdirSync(folder).map((file) => readFileSync(join(folder, file), "utf8"));
  // Types are gone when it is built, and `import()` waits until someone asks.
  const atOnce = /^import (?!type)[^;]*shows\//m;
  expect(names.filter((text) => text.includes("shows/parachute/film")).length).toBeGreaterThan(0);
  expect(names.filter((text) => atOnce.test(text))).toEqual([]);
});

test("an import is found however it is written", () => {
  const written = [
    'import a from "x"',
    "export * from 'x'",
    'import "x"',
    "await import(`x`)",
    'require ( "x" )',
    'import(/* a * note */ /* two */ "x")',
    'import( // a note\n "x")',
  ];
  for (const text of written) expect([...text.matchAll(IMPORT)][0]?.[1], text).toBe("x");
  expect([...`import${"/**/".repeat(50_000)}`.matchAll(IMPORT)]).toEqual([]);
});

test("the search above does find the rules when they are there", () => {
  const files = everythingBehind(join(src, "app/teacher/classes/[classId]/page.tsx"));
  expect(files).toContain("seating/arrange.ts");
  expect(files).toContain("server/planner.ts");
});
