import { describe, expect, it } from "vitest";

import {
  getInstallCommand,
  getRegistryItem,
  listComponentItems,
  readDesignSpec,
} from "../src/repository.js";

describe("AnUIme MCP registry access", () => {
  it("exposes 60 workhorses, 24 specials, 27 signature components and 21 powers", () => {
    const names = new Set(listComponentItems().map((item) => item.name));
    const own =
      readDesignSpec<Record<"specials" | "signature" | "powers", Record<string, string[]>>>(
        "character-items.json",
      );
    const specials = Object.values(own.specials).flat();
    const signature = Object.values(own.signature).flat();
    const powers = Object.values(own.powers).flat();

    expect(specials).toHaveLength(24);
    expect(signature).toHaveLength(27);
    expect(powers).toHaveLength(21);
    expect([...specials, ...signature, ...powers].filter((name) => !names.has(name))).toEqual([]);
    expect(names.size).toBe(60 + 24 + 27 + 21);
  });

  it("returns exact authored source for a registry component", () => {
    const item = getRegistryItem("anuime-checkbox");

    expect(item?.type).toBe("registry:ui");
    expect(item?.files.some((file) => file.path === "anuime-checkbox.tsx")).toBe(true);
    expect(item?.files[0]?.content).toContain("AnuimeCheckbox");
  });

  it("builds one canonical shadcn command for multiple items", () => {
    expect(getInstallCommand(["anuime-theme-kira", "anuime-checkbox"])).toBe(
      "npx shadcn@latest add https://anuime.com/r/anuime-theme-kira.json https://anuime.com/r/anuime-checkbox.json",
    );
  });
});
