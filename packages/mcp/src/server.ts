import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";

import { registerMascotTools } from "./mascot-tools.js";
import { castCharacters, getPersonaPack, listCharacters } from "./personas.js";
import {
  getInstallCommand,
  getRegistryItem,
  listRegistryItems,
  type RegistryItem,
} from "./repository.js";
import { reviewCode } from "./review.js";
import {
  CastAssignmentsSchema,
  CastResultSchema,
  CharacterIdSchema,
  PersonaPackSchema,
  ReviewResultSchema,
} from "./schema.js";
import { registerSiteTools } from "./site-tools.js";

const REGISTRY_TYPE_FILTERS = {
  all: undefined,
  component: "registry:ui",
  block: "registry:block",
  lib: "registry:lib",
  theme: "registry:theme",
  base: "registry:base",
} as const;

const KIND_BY_TYPE: Record<string, string> = {
  "registry:ui": "components",
  "registry:block": "blocks",
  "registry:lib": "lib",
  "registry:theme": "themes",
  "registry:base": "bases",
};

const RegistrySummarySchema = z.object({
  name: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string(),
  installCommand: z.string(),
});

const CssVarsSchema = z
  .object({
    theme: z.record(z.string()).optional(),
    light: z.record(z.string()).optional(),
    dark: z.record(z.string()).optional(),
  })
  .passthrough();

const RegistryFileSchema = z.object({
  path: z.string(),
  content: z.string(),
});

const CharacterSummarySchema = z.object({
  id: CharacterIdSchema,
  adjective: z.string(),
  themeItem: z.string(),
  personaTool: CharacterIdSchema,
});

const ANUIME_WEBSITE_URL = "https://anuime.com";
const ANUIME_MCP_ICONS = [
  {
    src: `${ANUIME_WEBSITE_URL}/logo/app_icon_1024.png`,
    mimeType: "image/png",
    sizes: ["1024x1024"],
  },
  {
    src: `${ANUIME_WEBSITE_URL}/logo/maskable_icon_512.png`,
    mimeType: "image/png",
    sizes: ["512x512"],
  },
  {
    src: `${ANUIME_WEBSITE_URL}/logo/android_chrome_192.png`,
    mimeType: "image/png",
    sizes: ["192x192"],
  },
  {
    src: `${ANUIME_WEBSITE_URL}/logo/favicon_48.png`,
    mimeType: "image/png",
    sizes: ["48x48"],
  },
  {
    src: `${ANUIME_WEBSITE_URL}/logo/favicon_32.png`,
    mimeType: "image/png",
    sizes: ["32x32"],
  },
];

export function createAnuimeMcpServer(): McpServer {
  const server = new McpServer({
    name: "anuime",
    title: "AnUIme",
    version: "2.1.0",
    description: "Character-aware registry, persona, composition, and deterministic review tools.",
    websiteUrl: ANUIME_WEBSITE_URL,
    icons: ANUIME_MCP_ICONS,
  });

  server.registerTool(
    "list_components",
    {
      title: "List AnUIme registry items",
      description:
        "List AnUIme registry items: components (registry:ui), blocks, libraries, themes and the base. Returns every item by default; pass type to narrow it. Each entry has its registry type, so use get_component for its source, cssVars and install command.",
      inputSchema: {
        type: z
          .enum(["all", "component", "block", "lib", "theme", "base"])
          .optional()
          .describe("Which items to list. Default all."),
      },
      outputSchema: {
        count: z.number().int(),
        countsByType: z.record(z.number().int()),
        components: z.array(RegistrySummarySchema),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ type = "all" }) => {
      const registryType = REGISTRY_TYPE_FILTERS[type];
      const all = listRegistryItems();
      const components = all
        .filter((item) => !registryType || item.type === registryType)
        .map(toRegistrySummary);
      const countsByType: Record<string, number> = {};
      for (const item of all) countsByType[item.type] = (countsByType[item.type] ?? 0) + 1;
      return toolResult({ count: components.length, countsByType, components });
    },
  );

  server.registerTool(
    "get_component",
    {
      title: "Get an AnUIme registry item",
      description:
        "Return registry metadata, dependencies, exact install command, authored source files, and for themes their cssVars (theme, light and dark token values) and css.",
      inputSchema: {
        name: z.string().min(1).describe("Registry item name, for example anuime-checkbox."),
      },
      outputSchema: {
        name: z.string(),
        type: z.string(),
        title: z.string(),
        description: z.string(),
        kind: z.string(),
        localRegistryDependencies: z.array(z.string()),
        installCommand: z.string(),
        files: z.array(RegistryFileSchema),
        cssVars: CssVarsSchema.optional(),
        css: z.record(z.unknown()).optional(),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ name }) => {
      const item = resolveRegistryItem(name);
      // kind follows the registry type, not the folder the source lives in.
      return toolResult({ ...item, kind: KIND_BY_TYPE[item.type] ?? item.kind });
    },
  );

  server.registerTool(
    "get_install_command",
    {
      title: "Get an AnUIme install command",
      description: "Build one shadcn CLI command for one or more existing AnUIme registry items.",
      inputSchema: {
        items: z.array(z.string().min(1)).min(1).max(20),
      },
      outputSchema: {
        items: z.array(z.string()),
        command: z.string(),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ items }) => {
      const names = [...new Set(items.map((item) => resolveRegistryItem(item).name))];
      return toolResult({ items: names, command: getInstallCommand(names) });
    },
  );

  server.registerTool(
    "list_characters",
    {
      title: "List AnUIme characters",
      description: "List the three canonical character systems and their persona tools.",
      inputSchema: {},
      outputSchema: {
        count: z.literal(3),
        characters: z.array(CharacterSummarySchema).length(3),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    () => toolResult({ count: 3 as const, characters: listCharacters() }),
  );

  server.registerTool(
    "get_character",
    {
      title: "Get an AnUIme character",
      description: "Return the schema-validated, versioned persona pack for a character.",
      inputSchema: { character: CharacterIdSchema },
      outputSchema: PersonaPackSchema.shape,
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ character }) => toolResult(getPersonaPack(character)),
  );

  for (const character of CharacterIdSchema.options) {
    server.registerTool(
      character,
      {
        title: `${capitalize(character)} persona`,
        description: `Return the compact ${capitalize(character)} v2 persona pack.`,
        inputSchema: {},
        outputSchema: PersonaPackSchema.shape,
        annotations: { readOnlyHint: true, idempotentHint: true },
      },
      () => toolResult(getPersonaPack(character)),
    );
  }

  server.registerTool(
    "cast",
    {
      title: "Compose AnUIme characters",
      description:
        "Assign routes, files, or sections to character owners. Paths are normalised (a trailing slash is ignored); the same scope given two owners is rejected and nested scopes with different owners are flagged in warnings. Returns the assignment table, per-scope guidance, lawful composition rules, and the persona packs of the assigned characters only.",
      inputSchema: {
        assignments: CastAssignmentsSchema.describe(
          'Path-to-character ownership, for example {"/dashboard":"kira","/marketing":"mochi"}.',
        ),
        intent: z.string().max(500).optional(),
      },
      outputSchema: CastResultSchema.shape,
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ assignments, intent }) => toolResult(castCharacters(assignments, intent)),
  );

  server.registerTool(
    "anuime_review",
    {
      title: "Review AnUIme code",
      description:
        'Deterministically lint submitted JSX/CSS against one character\'s v2 geometry, token, tier, and motion laws. Review loaders, reveals, success and empty states with context "expressive", and generic waiting indicators with context "waiting"; everything else is a workhorse. Custom properties must be tokens the character\'s theme defines.',
      inputSchema: {
        character: CharacterIdSchema,
        scopeCharacter: CharacterIdSchema.optional().describe(
          "Declared cast assignment owner for this code scope. Enables cross-character motif contamination checks.",
        ),
        code: z
          .string()
          .max(200_000)
          .refine((value) => looksLikeCode(value), "code must contain JSX or CSS to review"),
        context: z
          .enum(["workhorse", "expressive", "waiting"])
          .default("workhorse")
          .describe(
            "workhorse (default): everyday components. expressive: loaders, reveals, success and empty states, where character animation is allowed. waiting: spinners, skeletons and loading buttons, which may animate but follow every other workhorse rule.",
          ),
      },
      outputSchema: ReviewResultSchema.shape,
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ character, scopeCharacter, code, context }) =>
      toolResult(reviewCode(character, code, context, scopeCharacter)),
  );

  registerMascotTools(server);
  registerSiteTools(server);

  return server;
}

// Prose has none of these: a tag, a declaration or block, an attribute, or a utility class.
function looksLikeCode(value: string): boolean {
  return /<[A-Za-z/]|[{};=]|className|(?<![\w-])(?:rounded|bg|text|border|duration|ease|animate|skew|rotate|shadow|ring|flex|grid|size|gap|[pmwh][xytrbl]?)-[\w[]/u.test(
    value,
  );
}

// Accept " anuime-badge ", "ANUIME-BUTTON" and "button"; suggest close names otherwise.
function resolveRegistryItem(input: string): RegistryItem {
  const normalized = input.trim().toLowerCase();
  const exact = getRegistryItem(normalized) ?? getRegistryItem(`anuime-${normalized}`);
  if (exact) return exact;

  const names = listRegistryItems().map((item) => item.name);
  const bare = normalized.replace(/^anuime-/u, "");
  const suggestions = names
    .filter((name) => name.includes(bare) || bare.includes(name.replace(/^anuime-/u, "")))
    .slice(0, 5);
  const hint = suggestions.length > 0 ? ` Did you mean: ${suggestions.join(", ")}?` : "";
  throw new Error(`Unknown AnUIme registry item: ${input}.${hint}`);
}

function toRegistrySummary(item: RegistryItem) {
  return {
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    installCommand: item.installCommand,
  };
}

function toolResult<T extends object>(value: T) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
    structuredContent: value,
  };
}

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}
