import { readdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";

import ts from "typescript";
const target = "src/lib/anuime/";
const base = JSON.parse(readFileSync(target + "generated-preview-sources.json", "utf8"));
const manifest = {};
for (const folder of ["components", "lib/advanced", "blocks"]) {
  const root = "registry/items/" + folder;
  for (const name of readdirSync(root)) {
    const file = root + "/" + name + "/_preview.tsx";
    const id = name.replace(/^anuime-/, "");
    if (!existsSync(file) || base[id]) continue;
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8").replaceAll("\r\n", "\n"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const imports = [],
      registry = [],
      extra = [];
    let body,
      usesRecipe = false;
    const category = folder === "blocks" ? "blocks" : "ui";
    for (const node of source.statements) {
      if (ts.isImportDeclaration(node)) {
        if (node.importClause?.isTypeOnly) continue;
        const bindings = node.importClause?.namedBindings;
        if (!bindings || !ts.isNamedImports(bindings)) throw Error(file);
        let mod = node.moduleSpecifier.text;
        if (mod.startsWith("./")) {
          const dependency = mod.slice(2);
          registry.push(dependency);
          mod = "@/components/" + (dependency === name ? category : "ui") + "/" + dependency;
        }
        imports.push({ module: mod, names: bindings.elements.map((x) => x.getText(source)) });
      } else if (ts.isFunctionDeclaration(node) && node.name?.text === "Preview") {
        usesRecipe = Boolean(node.parameters.length);
        body = node.body.getText(source).slice(1, -1);
      } else if (!ts.isExpressionStatement(node)) extra.push(node.getText(source));
    }
    if (!body || !registry.includes(name)) throw Error(file);
    const match = id.match(/^(kira|mochi|atlas)-/);
    manifest[id] = {
      name,
      category,
      fixed: match?.[1] ?? "",
      body: [...extra, usesRecipe ? "const character=recipe.structureSystem;" : "", body]
        .join("\n")
        .trim(),
      imports,
      registry,
      packages: [],
      usesRecipe,
      usesState: false,
    };
  }
}
console.log("New adapters", Object.keys(manifest).length);
writeFileSync(target + "studio-adapters.json", JSON.stringify(manifest, null, 2) + "\n");
