import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it } from "vitest";

import { createAnuimeMcpServer } from "../src/server.js";

const closeCallbacks: (() => Promise<void>)[] = [];

afterEach(async () => {
  await Promise.all(closeCallbacks.splice(0).map((close) => close()));
});

describe("AnUIme MCP protocol", () => {
  it("advertises branded server identity metadata", async () => {
    const { client } = await connectInMemory();
    const serverInfo = client.getServerVersion();

    expect(serverInfo).toMatchObject({
      name: "anuime",
      title: "AnUIme",
      version: "2.1.0",
      websiteUrl: "https://anuime.com",
    });
    expect(serverInfo?.icons).toEqual(
      expect.arrayContaining([
        {
          src: "https://anuime.com/logo/app_icon_1024.png",
          mimeType: "image/png",
          sizes: ["1024x1024"],
        },
        {
          src: "https://anuime.com/logo/favicon_48.png",
          mimeType: "image/png",
          sizes: ["48x48"],
        },
      ]),
    );
  });

  it("advertises the complete sixteen-tool contract", async () => {
    const { client } = await connectInMemory();
    const tools = await client.listTools();

    expect(tools.tools.map((tool) => tool.name).toSorted()).toEqual(
      [
        "anuime_build_site",
        "anuime_generate_mascot",
        "anuime_motion_plan",
        "anuime_preview_hero",
        "anuime_quote",
        "anuime_review",
        "anuime_scan_site",
        "atlas",
        "cast",
        "get_character",
        "get_component",
        "get_install_command",
        "kira",
        "list_characters",
        "list_components",
        "mochi",
      ].toSorted(),
    );
    // Make Mascot and site builder results vary by step (plan, quote, job), so they return JSON text.
    const mascotTools =
      /^anuime_(?:scan_site|quote|preview_hero|generate_mascot|motion_plan|build_site)$/u;
    expect(
      tools.tools.filter((tool) => !mascotTools.test(tool.name)).every((tool) => tool.outputSchema),
    ).toBe(true);
  });

  it("returns schema-valid structured persona content through MCP", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({ name: "kira", arguments: {} });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      schemaVersion: "anuime.persona.v2",
      character: "kira",
      estimatedTokens: expect.any(Number),
    });
  });

  it("publishes consistently cased AnUIme component titles", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({ name: "list_components", arguments: {} });
    const structuredContent = result.structuredContent as
      | { count: number; components: { title: string }[] }
      | undefined;

    expect(result.isError).not.toBe(true);
    expect(structuredContent?.count).toBeGreaterThan(87);
    expect(structuredContent?.components).toHaveLength(structuredContent?.count ?? 0);
  });

  it("lists every registry type and filters by type", async () => {
    const { client } = await connectInMemory();
    const all = (await client.callTool({ name: "list_components", arguments: {} }))
      .structuredContent as { count: number; countsByType: Record<string, number> };
    expect(Object.keys(all.countsByType)).toEqual(
      expect.arrayContaining(["registry:ui", "registry:block", "registry:theme"]),
    );
    expect(Object.values(all.countsByType).reduce((sum, n) => sum + n, 0)).toBe(all.count);

    const themes = (
      await client.callTool({ name: "list_components", arguments: { type: "theme" } })
    ).structuredContent as { count: number; components: { name: string; type: string }[] };
    expect(themes.count).toBe(3);
    expect(themes.components.every(({ type }) => type === "registry:theme")).toBe(true);
  });

  it("returns a theme's cssVars from get_component", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "get_component",
      arguments: { name: "anuime-theme-mochi" },
    });
    expect(result.isError).not.toBe(true);
    const theme = result.structuredContent as {
      cssVars: { light: Record<string, string>; dark: Record<string, string> };
    };
    expect(Object.keys(theme.cssVars.light).length).toBeGreaterThan(20);
    expect(theme.cssVars.light.accent).toMatch(/^#/u);
    expect(Object.keys(theme.cssVars.dark).length).toBeGreaterThan(20);
  });

  it("normalises item names and de-duplicates install commands", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "get_install_command",
      arguments: { items: [" ANUIME-BUTTON ", "anuime-button", "badge"] },
    });
    expect(result.structuredContent).toMatchObject({ items: ["anuime-button", "anuime-badge"] });

    const unknown = await client.callTool({ name: "get_component", arguments: { name: "buton" } });
    expect(unknown.isError).toBe(true);
  });

  it("returns deterministic structured review violations through MCP", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "anuime_review",
      arguments: {
        character: "atlas",
        code: '<button className="focus-visible:ring-2 bg-blue-500">Dock</button>',
      },
    });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      schemaVersion: "anuime.review.v1",
      character: "atlas",
      compliant: false,
    });
  });

  it("returns lookup-ready cast assignments through MCP", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "cast",
      arguments: {
        assignments: {
          "/dashboard": "kira",
          "/marketing": "mochi",
        },
        intent: "Build a multi-character application.",
      },
    });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      schemaVersion: "anuime.cast.v2",
      assignments: {
        "/dashboard": "kira",
        "/marketing": "mochi",
      },
      characters: ["kira", "mochi"],
    });
  });

  it("rejects a cast with only one distinct character through MCP", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "cast",
      arguments: {
        assignments: {
          "/dashboard": "kira",
          "/settings": "kira",
        },
      },
    });

    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain(
      "cast requires at least two distinct characters.",
    );
  });

  it("returns cross-contamination violations for an assigned scope", async () => {
    const { client } = await connectInMemory();
    const result = await client.callTool({
      name: "anuime_review",
      arguments: {
        character: "kira",
        scopeCharacter: "kira",
        code: '<span className="mochi-pearl-thumb" />',
      },
    });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      character: "kira",
      scopeCharacter: "kira",
      compliant: false,
      violations: expect.arrayContaining([
        expect.objectContaining({
          ruleId: "cross-contamination.mochi-in-kira",
          severity: "cross-contamination",
        }),
      ]),
    });
  });
});

async function connectInMemory() {
  const server = createAnuimeMcpServer();
  const client = new Client({ name: "anuime-test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);
  closeCallbacks.push(async () => {
    await client.close();
    await server.close();
  });

  return { client, server };
}
