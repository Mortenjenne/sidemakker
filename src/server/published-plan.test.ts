import { expect, test } from "vitest";
import { callerOf } from "./published-plan";

const from = (value: string) => callerOf(new Headers({ "x-forwarded-for": value }));

test("only the last address counts, because the others can be made up", () => {
  expect(from("made-up, also-made-up, real")).toBe("real");
  expect(callerOf(new Headers())).toBe("unknown");
});

test("all the long addresses of one home count as one", () => {
  const home = from("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
  expect(from("2001:db8:1:2::1")).toBe(home);
  expect(from("2001:DB8:1:2:0:0:0:9")).toBe(home);
  expect(from("2001:db8:1:3::1")).not.toBe(home);
  expect(from("::1")).toBe("0:0:0:0");
});
