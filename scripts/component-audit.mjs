/**
 * AnUIme 2.5 component quality audit (plan section 8).
 *
 * Assesses every registry implementation against the ten review criteria and writes
 * src/lib/anuime/component-quality.json, which the /quality dashboard renders.
 * Automated checks are heuristics over the shipped source; `reviews` below records the
 * human verdicts that override them. Run with --check in CI to fail when the file is stale.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const output = "src/lib/anuime/component-quality.json";
const adapters = JSON.parse(readFileSync("src/lib/anuime/studio-adapters.json", "utf8"));
const studioSource = readFileSync("src/lib/anuime/studio.ts", "utf8");
const studioIds = new Set(
  [
    ...(studioSource.match(/registryComponentIds = \[([\s\S]*?)\]/)?.[1] ?? "").matchAll(
      /"([\w-]+)"/g,
    ),
  ].map((m) => m[1]),
);

export const criteria = [
  ["functional", "Functional behaviour"],
  ["character", "Character-specific appearance"],
  ["accessibility", "Accessibility and keyboard"],
  ["responsive", "Responsive layout"],
  ["states", "Loading, empty, disabled, success and error states"],
  ["themes", "Dark and light themes"],
  ["reducedMotion", "Reduced motion"],
  ["install", "Installation and dependencies"],
  ["studio", "Studio compatibility"],
  ["export", "Exported source correctness"],
];

/**
 * Human review verdicts. A status here wins over the computed one; notes explain why.
 * The specials, signature components and powers stay Experimental until a design review signs it off.
 */
const own = JSON.parse(readFileSync("design-spec/character-items.json", "utf8"));
const owners = new Map(
  Object.values(own).flatMap((group) =>
    Object.entries(group).flatMap(([character, names]) => names.map((name) => [name, character])),
  ),
);
const reviews = Object.fromEntries(
  [...owners.keys()].map((name) => [
    name,
    { status: "Experimental", note: "New; awaiting design review." },
  ]),
);

const roots = [
  ["components", "Component"],
  ["lib/advanced", "Advanced"],
  ["blocks", "Block"],
];
const allItems = new Set(
  roots
    .flatMap(([folder]) => readdirSync("registry/items/" + folder))
    .concat(readdirSync("registry/items/themes"), readdirSync("registry/items/lib")),
);

function assess(folder, name) {
  const dir = `registry/items/${folder}/${name}/`;
  const sourceFile = readdirSync(dir).find((f) => /\.tsx?$/.test(f) && !f.startsWith("_"));
  const source = sourceFile ? readFileSync(dir + sourceFile, "utf8") : "";
  const mdx = existsSync(dir + "_registry.mdx") ? readFileSync(dir + "_registry.mdx", "utf8") : "";
  const id = name.replace(/^anuime-/, "");
  const owner = owners.get(name) ?? id.match(/^(kira|mochi|atlas)-/)?.[1];
  const fixed = owner && owner !== "all" ? owner : null;
  const animated = /animate-|animation|@keyframes|transition/.test(source);
  const deps = [...mdx.matchAll(/^\s+-\s+([\w-]+)\s*$/gm)].map((m) => m[1]);
  const relative = [...source.matchAll(/from "\.\/([\w-]+)"/g)].map((m) => m[1]);
  const interactive = /on(Click|Change|KeyDown|Submit)=|<button|<input|<select|<textarea|<a\s/.test(
    source,
  );
  const control = /<input|<select|<textarea|<button|type="submit"/.test(source);
  const checks = {
    functional: existsSync(dir + "_preview.tsx") && /export (function|const)/.test(source),
    character: Boolean(fixed) || /character|recipe|data-anuime|anuime-system/.test(source),
    // Interactive parts must be native controls or carry roles/labels; presentational items pass.
    accessibility:
      !interactive ||
      (/aria-|role=|<button|<label|htmlFor|@base-ui|radix|<a\s/.test(source) &&
        !/<(div|span)[^>]*onClick=(?![^>]*role=)/.test(source)),
    // Fixed widths of 320px or more without a responsive override break small screens.
    responsive: !/(?<![:\w-])(min-)?w-\[(3[2-9]\d|[4-9]\d\d|\d{4})px\]/.test(source),
    // Controls must expose at least one non-default state (disabled, loading, error, ...).
    states:
      !control ||
      /\b(disabled|loading|error|aria-busy|aria-invalid|data-disabled|data-state)\b/.test(source),
    themes: !/#[0-9a-fA-F]{6}\b/.test(source.replace(/\/\*[\s\S]*?\*\//g, "")),
    // The shared anuime-parts styles stop every movement for the parts built on them.
    reducedMotion:
      !animated ||
      /prefers-reduced-motion|lib\/anuime-(?:(?:form-|overlay-|special-)?parts|power)"|motion-safe|motion-reduce|useReducedMotion|reducedMotion/.test(
        source,
      ),
    install: Boolean(mdx) && deps.every((d) => allItems.has(d)),
    studio: Object.hasOwn(adapters, id) || studioIds.has(id),
    export: relative.every((d) => allItems.has(d) || d === sourceFile?.replace(/\.tsx?$/, "")),
  };
  const failing = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([key]) => key);
  const computed =
    failing.length === 0 ? "Ready" : failing.length <= 2 ? "Needs polish" : "Rebuild";
  const review = reviews[name];
  return {
    name,
    id,
    kind: roots.find(([f]) => f === folder)[1],
    characters: fixed ? [fixed] : ["kira", "mochi", "atlas"],
    checks,
    failing,
    status: review?.status ?? computed,
    note: review?.note ?? (failing.length ? `Automated checks flag: ${failing.join(", ")}.` : ""),
  };
}

const items = roots.flatMap(([folder]) =>
  readdirSync("registry/items/" + folder)
    .filter((name) => existsSync(`registry/items/${folder}/${name}/_registry.mdx`))
    .toSorted()
    .map((name) => assess(folder, name)),
);
const summary = Object.fromEntries(
  ["Ready", "Needs polish", "Rebuild", "Experimental"].map((s) => [
    s,
    items.filter((i) => i.status === s).length,
  ]),
);
const result = {
  criteria: criteria.map(([key, label]) => ({ key, label })),
  summary,
  items,
  implementations: items.reduce((n, i) => n + i.characters.length, 0),
};
const text = JSON.stringify(result, null, 2) + "\n";
if (process.argv.includes("--check")) {
  const current = existsSync(output) ? readFileSync(output, "utf8") : "";
  if (JSON.stringify(JSON.parse(current || "{}")) !== JSON.stringify(result)) {
    console.error("component-quality.json is stale. Run: node scripts/component-audit.mjs");
    process.exit(1);
  }
  console.log("Component audit is current.");
} else {
  writeFileSync(output, text);
  console.log(items.length, "items,", result.implementations, "implementations", summary);
}
