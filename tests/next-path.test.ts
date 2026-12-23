import { expect, test } from "bun:test";
import { safeNextPath } from "../apps/web/src/lib/next-path";

test("keeps pages of this website", () => {
  expect(safeNextPath("/memory/inbox")).toBe("/memory/inbox");
  expect(safeNextPath("/memory/p/1?a=b")).toBe("/memory/p/1?a=b");
});

test("never leads to another website", () => {
  for (const next of [null, "", "https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "memory"]) {
    expect(safeNextPath(next)).toBe("/memory");
  }
});
