import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

import previewSourceHash from "./generated-preview-source-hash.json";
import {
  createSceneComponent,
  createStarterScene,
  sceneCatalog,
  supportsCharacter,
} from "./scene-catalog";
import { exportSceneSource } from "./scene-export";
import { createScene, createSection } from "./scenes";

const root = process.cwd();

/** A two-page project with a spanned grid child, as Studio produces with pages and resize handles. */
function multiPageScene() {
  const scene = createStarterScene("kira", "pages");
  const wide = createSceneComponent("button", "wide");
  wide.span = { mobile: 1, tablet: 2, desktop: 3 };
  scene.sections.push({
    id: "grid",
    kind: "section",
    label: "Grid",
    layout: { kind: "grid", gap: "small", columns: { mobile: 1, tablet: 2, desktop: 4 } },
    children: [wide, createSceneComponent("button", "narrow")],
  });
  scene.pages = [
    {
      id: "about",
      name: "About us",
      slug: "about-us",
      sections: [createSection("about-main", [createSceneComponent("typography", "about-copy")])],
    },
  ];
  return scene;
}

describe("multi-page and spanned export", () => {
  it("renders a page switcher, every page, and clamped spans", () => {
    const result = exportSceneSource(multiPageScene());
    expect(result.source).toContain("const [page, setPage] = useState(initialPage);");
    expect(result.source).toContain('{page === "about-us" && (');
    expect(result.source).toContain('"About us"');
    expect(result.source).toContain('"--scene-desktop-span":3');
    expect(result.source).toContain('"--scene-tablet-span":2');
    expect(result.css).toContain("--scene-desktop-span");
  });
  it("keeps single-page exports free of page state", () => {
    const result = exportSceneSource(createStarterScene("mochi", "one"));
    expect(result.source).not.toContain("setPage");
    expect(result.source).not.toContain("data-span-item");
  });
});

describe("scene React source export", () => {
  it("keeps export templates synchronized with the actual preview source", () => {
    const source = readFileSync("src/components/studio/component-preview.tsx", "utf8");
    expect(createHash("sha256").update(source.replaceAll("\r\n", "\n")).digest("hex")).toBe(
      previewSourceHash.sha256,
    );
  });
  it("includes nested actions, editable values, and dependencies for complete starters", () => {
    for (const world of ["kira", "mochi", "atlas"] as const) {
      const result = exportSceneSource(createStarterScene(world, "sample"));
      expect(result.source).toContain("handleAction");
      expect(result.registryItems).toEqual(
        expect.arrayContaining([
          "anuime-card",
          "anuime-button",
          "anuime-input",
          "anuime-typography",
          `anuime-theme-${world}`,
        ]),
      );
      expect(result.source).not.toContain("../../../registry");
      expect(result.css).toContain("@container");
    }
  });
  it("escapes imported text as data rather than JSX or executable expressions", () => {
    const scene = createStarterScene("kira", "escape");
    const node = scene.sections[0].children[0];
    if (node.kind === "component") node.props.title = '</h2><script>alert("x")</script>{evil()}';
    const result = exportSceneSource(scene);
    expect(result.source).toContain(JSON.stringify('</h2><script>alert("x")</script>{evil()}'));
  });
  it("type checks exports for every existing component and the three starter scenes", () => {
    const sources = new Map<string, string>();
    const ids = Object.keys(sceneCatalog);
    expect(ids.length).toBeGreaterThanOrEqual(175);
    for (const id of ids) {
      const world = (["kira", "mochi", "atlas"] as const).find((c) => supportsCharacter(id, c));
      if (!world) throw Error(id);
      const scene = createScene(world, `test-${id}`);
      scene.sections = [createSection("main", [createSceneComponent(id, "node")])];
      sources.set(
        resolve(root, `.scene-export-verification/${id}.tsx`),
        exportSceneSource(scene).source,
      );
    }
    for (const world of ["kira", "mochi", "atlas"] as const)
      sources.set(
        resolve(root, `.scene-export-verification/starter-${world}.tsx`),
        exportSceneSource(createStarterScene(world, "test")).source,
      );
    sources.set(
      resolve(root, ".scene-export-verification/multi-page.tsx"),
      exportSceneSource(multiPageScene()).source,
    );
    const cssDeclaration = resolve(root, ".scene-export-verification/styles.d.ts");
    sources.set(cssDeclaration, 'declare module "*.css" {}');
    const config = ts.parseConfigFileTextToJson(
      "tsconfig.json",
      readFileSync("tsconfig.json", "utf8"),
    );
    const options = ts.parseJsonConfigFileContent(config.config, ts.sys, root).options;
    const paths = { ...options.paths };
    for (const id of ids) {
      const name = sceneCatalog[id].registryName;
      const folder = ["components", "blocks", "lib/advanced"].find((dir) =>
        existsSync(resolve(root, "registry/items", dir, name, name + ".tsx")),
      );
      if (!folder) throw Error(name);
      paths[`@/components/${folder === "blocks" ? "blocks" : "ui"}/${name}`] = [
        resolve(root, "registry/items", folder, name, name + ".tsx"),
      ];
    }
    const host = ts.createCompilerHost({ ...options, paths });
    const read = host.readFile.bind(host);
    const exists = host.fileExists.bind(host);
    const getSource = host.getSourceFile.bind(host);
    host.readFile = (file) => sources.get(resolve(file)) ?? read(file);
    host.fileExists = (file) => sources.has(resolve(file)) || exists(file);
    host.getSourceFile = (file, language, onError, shouldCreate) =>
      sources.has(resolve(file))
        ? ts.createSourceFile(file, sources.get(resolve(file)) ?? "", language, true)
        : getSource(file, language, onError, shouldCreate);
    const program = ts.createProgram([...sources.keys()], { ...options, paths }, host);
    const errors = ts
      .getPreEmitDiagnostics(program)
      .filter((item) => item.category === ts.DiagnosticCategory.Error);
    expect(
      errors.map(
        (item) =>
          `${item.file?.fileName}: ${ts.flattenDiagnosticMessageText(item.messageText, " ")}`,
      ),
    ).toEqual([]);
  }, 180_000);
});
