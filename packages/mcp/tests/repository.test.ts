import { describe, expect, it } from "vitest";

import {
  getInstallCommand,
  getRegistryItem,
  listComponentItems,
  readDesignSpec,
} from "../src/repository.js";

describe("AnUIme MCP registry access", () => {
  it("exposes 60 workhorses, 24 specials and 27 signature components", () => {
    const names = new Set(listComponentItems().map((item) => item.name));
    const own =
      readDesignSpec<Record<"specials" | "signature", Record<string, string[]>>>(
        "character-items.json",
      );
    const specials = Object.values(own.specials).flat();
    const signature = Object.values(own.signature).flat();

    expect(specials).toHaveLength(24);
    expect(signature).toHaveLength(27);
    expect([...specials, ...signature].filter((name) => !names.has(name))).toEqual([]);
    expect(names.size).toBe(60 + 24 + 27);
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
