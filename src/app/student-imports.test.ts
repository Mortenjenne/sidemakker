import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { expect, test } from "vitest";

const src = join(import.meta.dirname, "..");
/** Any way to name another file: from "x", import "x", import("x"), require("x"), also after a comment. */
const IMPORT =
  /(?:\bfrom|\bimport|\brequire)\s*\(?\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*["'`]([^"'`]+)["'`]/g;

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
  return [...seen].map((file) => relative(src, file));
}

const isTeachersOwn = (file: string) => /^seating\/|\/laerer\/|example-classes/.test(file);

test("the student page can't reach the teacher's rules, not even through another file", () => {
  const files = everythingBehind(join(src, "app/plan/[code]/route.tsx"));
  expect(files).toContain("app/seat-drawing.tsx");
  expect(files).toContain("room/room.ts");
  expect(files.filter(isTeachersOwn)).toEqual([]);
});

test.each(["page", "layout", "error", "not-found"])(
  "neither can the other pages that students see: %s",
  (page) => {
    expect(everythingBehind(join(src, `app/${page}.tsx`)).filter(isTeachersOwn)).toEqual([]);
  },
);

test("the search above does find the rules when they are there", () => {
  const files = everythingBehind(join(src, "app/laerer/page.tsx"));
  expect(files).toContain("seating/arrange.ts");
  expect(files).toContain("server/example-classes.ts");
});
