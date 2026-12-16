import { test, expect } from "vitest";

import { collections, permits } from "./catalog";
test("10 collections, 40 screens", () => {
  expect(Object.keys(collections)).toHaveLength(10);
  expect(Object.values(collections).flat()).toHaveLength(40);
});
test("expiry, team access and standalone versions", () => {
  const end = "2026-12-16",
    now = Date.parse("2027-01-01");
  expect(permits("agency", "pro", end, end, 0)).toBe(true);
  expect(permits("agency", "atlas", end, end, 0)).toBe(false);
  expect(permits("pro", "pro", end, end, now)).toBe(false);
  expect(permits("atlas", "atlas", end, "2026-02-01", now)).toBe(true);
  expect(permits("atlas", "atlas", end, "2027-01-01", now)).toBe(false);
  expect(permits("atlas", "kira", end, end, now)).toBe(false);
});
