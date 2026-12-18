import { describe, expect, it } from "vitest";

import { safeNext } from "./client";

describe("safeNext", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNext("/oauth/authorize?client_id=a&state=b")).toBe(
      "/oauth/authorize?client_id=a&state=b",
    );
    expect(safeNext("/account/keys")).toBe("/account/keys");
  });
  it("refuses other sites", () => {
    expect(safeNext("//evil.example/x")).toBe("/account");
    expect(safeNext("https://evil.example")).toBe("/account");
    expect(safeNext("/\\evil.example")).toBe("/account");
    expect(safeNext(null)).toBe("/account");
  });
});
