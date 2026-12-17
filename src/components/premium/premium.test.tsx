import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AtlasSaas, can, changeRole, inviteError, permissions, plans, roles } from "./atlas-saas";
import { KiraPortfolio, portfolioArticles, portfolioProjects } from "./kira-portfolio";
import { achievementProgress, achievements, MochiCommunity } from "./mochi-community";

describe("Atlas SaaS rules", () => {
  const team = [
    { email: "ada@orbit.studio", name: "Ada", role: "owner" as const },
    { email: "lin@orbit.studio", name: "Lin", role: "admin" as const },
  ];
  it("grants every permission to owners and only viewing to viewers", () => {
    for (const permission of Object.keys(permissions) as (keyof typeof permissions)[])
      expect(can("owner", permission)).toBe(true);
    expect(can("viewer", "View dashboards")).toBe(true);
    expect(can("viewer", "Edit projects")).toBe(false);
    expect(can("admin", "Manage billing")).toBe(false);
    expect(roles).toEqual(["owner", "admin", "member", "viewer"]);
  });
  it("validates invitations against the team, pending invites and seats", () => {
    expect(inviteError("nope", team, [], 3)).toMatch(/valid/);
    expect(inviteError("ADA@orbit.studio", team, [], 3)).toMatch(/already on the team/);
    expect(inviteError("sam@orbit.studio", team, ["sam@orbit.studio"], 5)).toMatch(/pending/);
    expect(inviteError("sam@orbit.studio", team, ["x@y.z"], 3)).toMatch(/No seats/);
    expect(inviteError("sam@orbit.studio", team, [], 3)).toBeNull();
  });
  it("never removes the last owner", () => {
    expect(changeRole(team, "ada@orbit.studio", "admin")).toBeNull();
    const two = changeRole(team, "lin@orbit.studio", "owner")!;
    expect(changeRole(two, "ada@orbit.studio", "member")?.find((m) => m.name === "Ada")?.role).toBe(
      "member",
    );
    expect(changeRole(team, "missing@x.y", "admin")).toBeNull();
  });
  it("orders plans by price and seats", () => {
    expect(plans.map((p) => p.price)).toEqual([0, 29, 99]);
    expect(plans.every((p, i) => i === 0 || p.seats > plans[i - 1].seats)).toBe(true);
  });
});

describe("Mochi achievements", () => {
  it("computes capped progress per metric", () => {
    const [first, kind, party] = achievements;
    expect(achievementProgress(first, { posts: 0, reactions: 0, events: 0 })).toBe(0);
    expect(achievementProgress(first, { posts: 4, reactions: 0, events: 0 })).toBe(1);
    expect(achievementProgress(kind, { posts: 0, reactions: 2, events: 0 })).toBeCloseTo(2 / 3);
    expect(achievementProgress(party, { posts: 0, reactions: 0, events: 1 })).toBe(0.5);
  });
});

describe("premium experiences render", () => {
  it("renders each experience with unique ids and only its own character's components", () => {
    for (const [character, Experience] of [
      ["kira", KiraPortfolio],
      ["mochi", MochiCommunity],
      ["atlas", AtlasSaas],
    ] as const) {
      const markup = renderToStaticMarkup(<Experience />);
      const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      const systems = new Set(
        Array.from(markup.matchAll(/data-character="([^"]+)"/g), (m) => m[1]),
      );
      expect(systems).toEqual(new Set([character]));
    }
  });
  it("has complete case studies and articles", () => {
    expect(portfolioProjects.length).toBeGreaterThanOrEqual(4);
    for (const p of portfolioProjects) {
      expect(p.approach.length).toBeGreaterThanOrEqual(3);
      expect(p.outcome.length).toBe(3);
    }
    expect(new Set(portfolioProjects.map((p) => p.slug)).size).toBe(portfolioProjects.length);
    expect(portfolioArticles.every((a) => a.body.length > 0)).toBe(true);
  });
});
