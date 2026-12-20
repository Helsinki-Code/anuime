import { describe, expect, it } from "vitest";

import {
  ATTRIBUTION_DAYS,
  CREATOR_FEE_CENTS,
  FOUNDING_FEE_CENTS,
  FOUNDING_SLOTS,
  REVIEW_CHECKS,
  adminCanMove,
  cleanPage,
  feeFor,
  parsePrice,
  payoutDate,
  reviewPassed,
  saleSource,
  shareFor,
  slugAllowed,
  slugify,
  splitSale,
} from "./catalog";

const day = 86_400_000;

describe("creator fee", () => {
  it("charges founders less until the founding spots are gone", () => {
    expect(feeFor(0)).toEqual({ founding: true, cents: FOUNDING_FEE_CENTS });
    expect(feeFor(FOUNDING_SLOTS - 1).founding).toBe(true);
    expect(feeFor(FOUNDING_SLOTS)).toEqual({ founding: false, cents: CREATOR_FEE_CENTS });
    expect(CREATOR_FEE_CENTS).toBe(99_900);
    expect(FOUNDING_FEE_CENTS).toBe(69_900);
  });
});

describe("split", () => {
  it("pays 80% by default and 70% for buyers our marketing brought", () => {
    expect(shareFor("direct")).toBe(80);
    expect(shareFor("creator")).toBe(80);
    expect(shareFor("anuime")).toBe(70);
    expect(splitSale(4_727, 80)).toEqual({ creator: 3_781, platform: 946 });
    expect(splitSale(4_727, 70)).toEqual({ creator: 3_308, platform: 1_419 });
  });
  it("never pays a negative share", () => {
    expect(splitSale(-10, 80).creator).toBe(0);
  });
  it("holds money for the refund window", () => {
    expect(payoutDate(0).getTime()).toBe(14 * day);
  });
});

describe("attribution", () => {
  const now = 100 * day;
  it("lets the creator's own link win", () => {
    expect(saleSource({ via: "creator", ref: "hana", at: now - day }, "hana", now)).toBe("creator");
    expect(saleSource({ via: "creator", ref: "other", at: now - day }, "hana", now)).toBe("direct");
  });
  it("counts AnUIme campaigns only inside the window", () => {
    expect(saleSource({ via: "anuime", at: now - day }, "hana", now)).toBe("anuime");
    expect(saleSource({ via: "anuime", at: now - (ATTRIBUTION_DAYS + 1) * day }, "hana", now)).toBe(
      "direct",
    );
  });
  it("ignores missing or future visits", () => {
    expect(saleSource(null, "hana", now)).toBe("direct");
    expect(saleSource({ via: "anuime", at: now + day }, "hana", now)).toBe("direct");
  });
});

describe("price", () => {
  it("accepts whole dollars inside the limits", () => {
    expect(parsePrice("49")).toEqual({ cents: 4_900 });
    expect(parsePrice("$1,000")).toHaveProperty("error");
    expect(parsePrice("9")).toHaveProperty("error");
    expect(parsePrice("49.50")).toHaveProperty("error");
    expect(parsePrice("abc")).toHaveProperty("error");
  });
});

describe("slugs", () => {
  it("makes safe page addresses and keeps the house cast's", () => {
    expect(slugify("Hana  Kurosawa!")).toBe("hana-kurosawa");
    expect(slugify("Émile")).toBe("emile");
    expect(slugAllowed("hana-kurosawa")).toBe(true);
    expect(slugAllowed("kira")).toBe(false);
    expect(slugAllowed("-bad")).toBe(false);
    expect(slugAllowed("ab")).toBe(false);
  });
});

describe("review", () => {
  it("passes only when every check passes", () => {
    const all = Object.fromEntries(Object.keys(REVIEW_CHECKS).map((k) => [k, true]));
    expect(reviewPassed(all)).toBe(true);
    expect(reviewPassed({ ...all, original: false })).toBe(false);
    expect(reviewPassed({})).toBe(false);
  });
  it("allows only the hand moves an admin may make", () => {
    expect(adminCanMove("briefed", "production")).toBe(true);
    expect(adminCanMove("review", "approved")).toBe(false);
    expect(adminCanMove("applied", "live")).toBe(false);
    expect(adminCanMove("live", "delisted")).toBe(true);
  });
});

describe("page fields", () => {
  it("keeps safe text and images only", () => {
    const page = cleanPage({
      tagline: "  A courier who outruns storms \u0007",
      accent: "#F2A65A",
      hero: "javascript:alert(1)",
      gallery: ["/characters/kira-key-art.webp", "https://evil.example/x.png", "//evil.example/y"],
      includes: "Kit\n\nTheme",
    });
    expect(page.tagline).toBe("A courier who outruns storms");
    expect(page.accent).toBe("#f2a65a");
    expect(page.hero).toBeUndefined();
    expect(page.gallery).toEqual(["/characters/kira-key-art.webp"]);
    expect(page.includes).toEqual(["Kit", "Theme"]);
    expect(cleanPage({ accent: "red" }).accent).toBeUndefined();
  });
});
