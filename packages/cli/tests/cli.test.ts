import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { add, applyCss, init, parseArgs, rewriteImports, targetPath } from "../src/index.mjs";

const silent = { info() {}, step() {}, done() {}, warn() {}, blank() {} };

function item(name: string, extra: { type: string } & Record<string, unknown>) {
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name,
    title: name,
    ...extra,
  };
}

let root = "";
let registry = "";
let project = "";

function writeRegistry() {
  const items = [
    item("anuime-recipe", {
      type: "registry:lib",
      files: [
        {
          path: "lib/anuime-recipe.ts",
          type: "registry:lib",
          target: "@lib/anuime-recipe.ts",
          content: "export const recipe = 1;\n",
        },
      ],
    }),
    item("anuime-card", {
      type: "registry:ui",
      registryDependencies: ["https://anuime.com/r/anuime-recipe.json"],
      files: [
        {
          path: "ui/anuime-card.tsx",
          type: "registry:ui",
          target: "@ui/anuime-card.tsx",
          content:
            'import { recipe } from "@/lib/anuime-recipe";\nexport const Card = () => recipe;\n',
        },
      ],
    }),
    item("kira-console", {
      type: "registry:block",
      dependencies: ["zod@^4.3.6"],
      registryDependencies: [
        "https://anuime.com/r/anuime-theme-kira.json",
        "https://anuime.com/r/anuime-card.json",
      ],
      files: [
        {
          path: "components/kira-console.tsx",
          type: "registry:block",
          target: "@components/kira-console.tsx",
          content:
            'import { Card } from "@/components/ui/anuime-card";\nimport { Center } from "@/components/blocks/kira-center";\nexport const Console = () => [Card, Center];\n',
        },
      ],
    }),
    ...["kira", "mochi"].map((theme) =>
      item(`anuime-theme-${theme}`, {
        type: "registry:theme",
        registryDependencies: ["button"],
        cssVars: {
          theme: { "font-sans": `"${theme}", sans-serif`, radius: "0.5rem", "anuime-gap": "4px" },
          light: { background: theme === "kira" ? "#ffffff" : "#faf6f1" },
          dark: { background: "#000000" },
        },
      }),
    ),
  ];
  mkdirSync(registry, { recursive: true });
  for (const each of items)
    writeFileSync(join(registry, `${each.name}.json`), JSON.stringify(each));
  writeFileSync(
    join(registry, "registry.json"),
    JSON.stringify({ name: "anuime", items: items.map(({ name, type }) => ({ name, type })) }),
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "anuime-cli-"));
  registry = join(root, "registry");
  project = join(root, "app");
  writeRegistry();
  mkdirSync(join(project, "src/app"), { recursive: true });
  writeFileSync(
    join(project, "package.json"),
    JSON.stringify({ name: "app", dependencies: { react: "19.0.0" } }),
  );
  writeFileSync(join(project, "src/app/globals.css"), '@import "tailwindcss";\n');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const read = (path: string) => readFileSync(join(project, path), "utf8");
const options = (names: string[], extra: Record<string, unknown> = {}) => ({
  ...parseArgs([
    "add",
    ...names,
    "--yes",
    "--no-install",
    "--cwd",
    project,
    "--registry",
    registry,
  ]),
  ...extra,
});

describe("anuime CLI", () => {
  it("parses commands and flags", () => {
    const parsed = parseArgs(["add", "card", "button", "-y", "--theme=mochi", "--no-install"]);
    expect(parsed).toMatchObject({
      command: "add",
      names: ["card", "button"],
      yes: true,
      theme: "mochi",
      install: false,
    });
  });

  it("adds a component by short name with its dependencies and relative imports", async () => {
    const result = await add(options(["card"]), silent);

    expect(result.written).toEqual([
      "src/lib/anuime-recipe.ts",
      "src/components/ui/anuime-card.tsx",
    ]);
    expect(read("src/components/ui/anuime-card.tsx")).toContain(
      'import { recipe } from "../../lib/anuime-recipe";',
    );
    expect(JSON.parse(read("anuime.json"))).toMatchObject({ css: "src/app/globals.css" });
  });

  it("uses the tsconfig alias when the project has one", async () => {
    writeFileSync(
      join(project, "tsconfig.json"),
      `{
        // Next.js style
        "compilerOptions": { "paths": { "@/*": ["./src/*"] }, },
      }`,
    );
    await add(options(["kira-console"]), silent);

    const block = read("src/components/kira-console.tsx");
    expect(block).toContain('from "@/components/ui/anuime-card"');
    expect(block).toContain('from "@/components/kira-center"');
  });

  it("init writes the chosen theme tokens and a later theme replaces them", async () => {
    await init({ ...options([]), command: "init", theme: "kira" }, silent);
    let css = read("src/app/globals.css");
    expect(css).toContain("--background: #ffffff;");
    expect(css).toContain("--color-background: var(--background);");
    expect(css).toContain('--font-sans: "kira", sans-serif;');
    expect(css).toContain("--anuime-gap: 4px;");

    await add(options(["mochi"]), silent);
    css = read("src/app/globals.css");
    expect(css).not.toContain("#ffffff");
    expect(css).toContain("--background: #faf6f1;");
    expect(css.match(/anuime:anuime-theme-[a-z]+:start/gu)).toHaveLength(1);
    expect(JSON.parse(read("anuime.json")).theme).toBe("mochi");
  });

  it("keeps the chosen theme when a block brings another character's theme", async () => {
    await init({ ...options([]), command: "init", theme: "mochi" }, silent);
    await add(options(["kira-console"]), silent);
    expect(read("src/app/globals.css")).toContain("#faf6f1");
  });

  it("keeps edited files unless --overwrite is passed", async () => {
    await add(options(["card"]), silent);
    writeFileSync(join(project, "src/components/ui/anuime-card.tsx"), "// mine\n");

    const kept = await add(options(["card"]), silent);
    expect(kept.skipped).toEqual(["src/components/ui/anuime-card.tsx"]);
    expect(read("src/components/ui/anuime-card.tsx")).toBe("// mine\n");

    await add(options(["card"], { overwrite: true }), silent);
    expect(read("src/components/ui/anuime-card.tsx")).toContain("export const Card");
  });

  it("suggests names for typos", async () => {
    await expect(add(options(["cardd"]), silent)).rejects.toThrow(/No AnUIme item called "cardd"/u);
    await expect(add(options(["car"]), silent)).rejects.toThrow(/Did you mean: card/u);
  });

  it("writes relative imports without an alias and refuses paths outside the project", () => {
    const projectInfo = {
      cwd: project,
      alias: undefined,
      dirs: { components: join(project, "src/components") },
    };
    expect(() =>
      targetPath(projectInfo, { path: "x.ts", type: "registry:file", target: "../../etc/x.ts" }),
    ).toThrow(/outside the project/u);
    expect(
      rewriteImports('import x from "@/components/a";', join(project, "src/b.tsx"), projectInfo),
    ).toBe('import x from "./components/a";');
  });

  it("applyCss is idempotent", () => {
    const theme = item("anuime-theme-kira", {
      type: "registry:theme",
      cssVars: { light: { background: "#fff" } },
    });
    const once = applyCss('@import "tailwindcss";\n', [theme]);
    expect(applyCss(once, [theme])).toBe(once);
  });
});
