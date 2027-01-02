import { describe, expect, it } from "vitest";
import { isPrivatePath } from "./private-path";

describe("isPrivatePath", () => {
  it("covers the app and share links", () => {
    for (const path of ["/app", "/app/expenses/1", "/share/token"]) expect(isPrivatePath(path)).toBe(true);
  });

  it("leaves the public pages countable", () => {
    for (const path of ["/", "/legal/privacy", "/security", "/apple"]) expect(isPrivatePath(path)).toBe(false);
  });
});
