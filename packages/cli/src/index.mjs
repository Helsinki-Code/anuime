/* eslint-disable no-await-in-loop -- installs run in order and prompt one file at a time */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

export const DEFAULT_REGISTRY = "https://anuime.com/r";
export const CONFIG_FILE = "anuime.json";
export const THEMES = ["kira", "mochi", "atlas"];

const ANUIME_ITEM_URL = /^https?:\/\/(?:www\.)?anuime\.com\/r\/([\w.-]+)\.json$/u;
const CSS_CANDIDATES = [
  "src/app/globals.css",
  "app/globals.css",
  "src/styles/globals.css",
  "styles/globals.css",
  "src/index.css",
  "src/styles.css",
  "src/global.css",
  "src/App.css",
  "app/app.css",
];
const TSCONFIG_CANDIDATES = ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"];
const COLOR_VALUE = /^(?:#|rgb|hsl|hwb|lab|lch|oklab|oklch|color|var\()/iu;

const version = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;

const HELP = `
  anuime v${version}: add AnUIme character components to your React project

  Usage
    npx anuime init [--theme kira|mochi|atlas]   set up anuime.json and a character theme
    npx anuime add <name...>                     add components (e.g. card, button, kira)
    npx anuime list [--type ui|block|lib|theme]  list everything in the registry
    npx anuime view <name>                       show what a component installs

  Options
    -y, --yes          accept defaults, never prompt
    -o, --overwrite    replace files that already exist
        --cwd <dir>    run in another project folder
        --registry <url|dir>  use another registry (default ${DEFAULT_REGISTRY})
        --no-install   skip installing npm packages
        --dry-run      show what would change without writing
    -h, --help         show this help
    -v, --version      show the version

  Examples
    npx anuime init --theme mochi
    npx anuime add card button
    npx anuime add kira-developer-console
`;

// ---------------------------------------------------------------------------
// Arguments

export function parseArgs(argv) {
  const options = {
    command: undefined,
    names: [],
    yes: false,
    overwrite: false,
    install: true,
    dryRun: false,
    help: false,
    version: false,
    cwd: process.cwd(),
    registry: undefined,
    theme: undefined,
    type: undefined,
  };
  const takeValue = (flag, index) => {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("-")) {
      throw new Error(`${flag} needs a value.`);
    }
    return value;
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [flag, inlineValue] = arg.startsWith("--") ? arg.split(/=(.*)/su) : [arg, undefined];
    const value = () => {
      if (inlineValue !== undefined) return inlineValue;
      const next = takeValue(flag, index);
      index += 1;
      return next;
    };

    switch (flag) {
      case "-y":
      case "--yes":
        options.yes = true;
        break;
      case "-o":
      case "--overwrite":
        options.overwrite = true;
        break;
      case "--no-install":
        options.install = false;
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "-h":
      case "--help":
        options.help = true;
        break;
      case "-v":
      case "--version":
        options.version = true;
        break;
      case "-c":
      case "--cwd":
        options.cwd = resolve(value());
        break;
      case "--registry":
        options.registry = value();
        break;
      case "-t":
      case "--theme":
        options.theme = value();
        break;
      case "--type":
        options.type = value();
        break;
      default:
        if (arg.startsWith("-")) throw new Error(`Unknown option ${arg}. Run npx anuime --help.`);
        if (options.command === undefined) options.command = arg;
        else options.names.push(arg);
    }
  }

  return options;
}

// ---------------------------------------------------------------------------
// Logging

const color = (code) => (text) =>
  process.stdout.isTTY && !process.env.NO_COLOR ? `\u001B[${code}m${text}\u001B[0m` : text;
const dim = color(2);
const green = color(32);
const yellow = color(33);
const cyan = color(36);
const bold = color(1);

function createLogger(silent) {
  const write = (line) => {
    if (!silent) console.log(line);
  };
  return {
    info: (line) => write(`  ${line}`),
    step: (line) => write(`  ${cyan("›")} ${line}`),
    done: (line) => write(`  ${green("✔")} ${line}`),
    warn: (line) => write(`  ${yellow("!")} ${line}`),
    blank: () => write(""),
  };
}

// ---------------------------------------------------------------------------
// Registry

export function createRegistry(base = DEFAULT_REGISTRY) {
  const root = base.replace(/\/+$/u, "");
  const cache = new Map();
  let indexPromise;

  const isRemote = /^https?:\/\//u.test(root);

  function load(location) {
    if (!cache.has(location)) {
      cache.set(location, read(location));
    }
    return cache.get(location);
  }

  async function read(location) {
    if (/^https?:\/\//u.test(location)) {
      let response;
      try {
        response = await fetch(location, {
          headers: { accept: "application/json", "user-agent": `anuime-cli/${version}` },
        });
      } catch (error) {
        throw new Error(
          `Could not reach ${location} (${error instanceof Error ? (error.cause?.code ?? error.message) : error}). Check your connection.`,
          { cause: error },
        );
      }
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`${location} answered ${response.status}.`);
      return response.json();
    }
    const path = location.startsWith("file:") ? fileURLToPath(location) : location;
    if (!existsSync(path)) return null;
    return JSON.parse(await readFile(path, "utf8"));
  }

  function locate(name) {
    return isRemote
      ? `${root}/${name}.json`
      : join(root.startsWith("file:") ? fileURLToPath(root) : root, `${name}.json`);
  }

  return {
    root,
    index() {
      indexPromise ??= load(locate("registry")).catch(() => null);
      return indexPromise;
    },
    item(name) {
      return load(locate(name));
    },
    /** Turn a registryDependencies entry into { name } for AnUIme items or { external } otherwise. */
    dependency(entry) {
      const match = ANUIME_ITEM_URL.exec(entry);
      if (match) return { name: match[1] };
      if (entry.startsWith(`${root}/`) && entry.endsWith(".json")) {
        return { name: entry.slice(root.length + 1, -".json".length) };
      }
      if (entry.startsWith("@anuime/")) return { name: entry.slice("@anuime/".length) };
      return { external: entry };
    },
  };
}

export async function resolveItemName(registry, input) {
  const raw = input
    .replace(/^@anuime\//u, "")
    .replace(/\.json$/u, "")
    .toLowerCase();
  const candidates = [raw, `anuime-${raw}`, `anuime-theme-${raw}`];
  const index = await registry.index();

  if (index?.items) {
    const names = new Set(index.items.map((item) => item.name));
    const found = candidates.find((candidate) => names.has(candidate));
    if (found) return found;
    const suggestions = [...names].filter((name) => name.includes(raw)).slice(0, 6);
    throw new Error(
      `No AnUIme item called "${input}".${
        suggestions.length > 0 ? ` Did you mean: ${suggestions.map(shortName).join(", ")}?` : ""
      } Run npx anuime list to see everything.`,
    );
  }

  for (const candidate of candidates) {
    if (await registry.item(candidate)) return candidate;
  }
  throw new Error(`No AnUIme item called "${input}" at ${registry.root}.`);
}

/** Load the requested items and everything they depend on, dependencies first. */
export async function resolveTree(registry, names) {
  const ordered = [];
  const seen = new Set();
  const external = new Set();

  async function visit(name, trail) {
    if (seen.has(name)) return;
    seen.add(name);
    const item = await registry.item(name);
    if (!item) {
      throw new Error(
        `Registry item "${name}" was not found${trail ? ` (needed by ${trail})` : ""} at ${registry.root}.`,
      );
    }
    for (const entry of item.registryDependencies ?? []) {
      const dependency = registry.dependency(entry);
      if (dependency.name) await visit(dependency.name, name);
      else external.add(dependency.external);
    }
    ordered.push(item);
  }

  for (const name of names) await visit(name, undefined);
  return { items: ordered, external: [...external] };
}

// ---------------------------------------------------------------------------
// Project detection

function stripJsonComments(text) {
  let output = "";
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (inString) {
      output += char;
      if (char === "\\") {
        output += next ?? "";
        index += 1;
      } else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
      output += char;
    } else if (char === "/" && next === "/") {
      while (index < text.length && text[index] !== "\n") index += 1;
      output += "\n";
    } else if (char === "/" && next === "*") {
      index += 2;
      while (index < text.length && !(text[index] === "*" && text[index + 1] === "/")) index += 1;
      index += 1;
    } else output += char;
  }
  return output.replace(/,(\s*[}\]])/gu, "$1");
}

function readJsonLoose(path) {
  try {
    return JSON.parse(stripJsonComments(readFileSync(path, "utf8")));
  } catch {
    return undefined;
  }
}

/** Find the project's import alias, e.g. "@/*" -> ./src/*. */
export function detectImportAlias(cwd) {
  for (const file of TSCONFIG_CANDIDATES) {
    const path = join(cwd, file);
    if (!existsSync(path)) continue;
    const options = readJsonLoose(path)?.compilerOptions ?? {};
    const baseUrl = resolve(cwd, options.baseUrl ?? ".");
    for (const [key, targets] of Object.entries(options.paths ?? {})) {
      const target = Array.isArray(targets) ? targets[0] : undefined;
      if (!key.endsWith("/*") || typeof target !== "string" || !target.endsWith("/*")) continue;
      return { prefix: key.slice(0, -1), root: resolve(baseUrl, target.slice(0, -2)) };
    }
  }
  return undefined;
}

export function detectCssFile(cwd) {
  return CSS_CANDIDATES.find((candidate) => existsSync(join(cwd, candidate)));
}

export function detectPackageManager(cwd) {
  const userAgent = process.env.npm_config_user_agent ?? "";
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, "pnpm-lock.yaml"))) return "pnpm";
    if (existsSync(join(dir, "yarn.lock"))) return "yarn";
    if (existsSync(join(dir, "bun.lock")) || existsSync(join(dir, "bun.lockb"))) return "bun";
    if (existsSync(join(dir, "package-lock.json"))) return "npm";
    if (dirname(dir) === dir) break;
  }
  if (userAgent.startsWith("pnpm")) return "pnpm";
  if (userAgent.startsWith("yarn")) return "yarn";
  if (userAgent.startsWith("bun")) return "bun";
  return "npm";
}

function defaultAliases(cwd, alias) {
  const shadcn = readJsonLoose(join(cwd, "components.json"))?.aliases;
  if (shadcn?.components && shadcn.ui && shadcn.lib) {
    return { components: shadcn.components, ui: shadcn.ui, lib: shadcn.lib, hooks: shadcn.hooks };
  }
  if (alias) {
    const p = alias.prefix;
    return {
      components: `${p}components`,
      ui: `${p}components/ui`,
      lib: `${p}lib`,
      hooks: `${p}hooks`,
    };
  }
  const base = existsSync(join(cwd, "src")) ? "src/" : "";
  return {
    components: `${base}components`,
    ui: `${base}components/ui`,
    lib: `${base}lib`,
    hooks: `${base}hooks`,
  };
}

export async function readConfig(cwd) {
  const path = join(cwd, CONFIG_FILE);
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    throw new Error(
      `${CONFIG_FILE} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

export function createDefaultConfig(cwd, overrides = {}) {
  const alias = detectImportAlias(cwd);
  return {
    $schema: "https://anuime.com/schema/anuime.json",
    registry: DEFAULT_REGISTRY,
    theme: overrides.theme ?? "kira",
    css: detectCssFile(cwd) ?? null,
    aliases: defaultAliases(cwd, alias),
  };
}

/** Resolve config aliases to folders on disk. */
export function resolveProject(cwd, config) {
  const alias = detectImportAlias(cwd);
  const toDir = (value, fallback) => {
    const spec = value ?? fallback;
    if (alias && spec.startsWith(alias.prefix))
      return join(alias.root, spec.slice(alias.prefix.length));
    return resolve(cwd, spec);
  };
  const components = toDir(config.aliases?.components, "components");
  const dirs = {
    components,
    ui: toDir(config.aliases?.ui, join(components, "ui")),
    lib: toDir(config.aliases?.lib, "lib"),
    hooks: toDir(config.aliases?.hooks, "hooks"),
  };
  return { cwd, alias, dirs, css: config.css ? resolve(cwd, config.css) : undefined };
}

// ---------------------------------------------------------------------------
// Files

const TARGET_PREFIXES = [
  ["@ui/", "ui"],
  ["@components/", "components"],
  ["@lib/", "lib"],
  ["@hooks/", "hooks"],
];
const TYPE_DIRS = {
  "registry:ui": "ui",
  "registry:component": "components",
  "registry:block": "components",
  "registry:lib": "lib",
  "registry:hook": "hooks",
};

export function targetPath(project, file) {
  const target = file.target ?? "";
  let path;
  for (const [prefix, key] of TARGET_PREFIXES) {
    if (target.startsWith(prefix)) path = join(project.dirs[key], target.slice(prefix.length));
  }
  if (!path && target) path = resolve(project.cwd, target.replace(/^~\//u, ""));
  if (!path) {
    const dir = project.dirs[TYPE_DIRS[file.type] ?? "components"];
    path = join(dir, file.path.split("/").pop());
  }
  const inside = relative(project.cwd, path);
  if (inside.startsWith("..") || isAbsolute(inside)) {
    throw new Error(`Refusing to write ${file.path} outside the project (${path}).`);
  }
  return path;
}

const SOURCE_IMPORTS = [
  ["@/components/ui/", "ui"],
  ["@/components/blocks/", "components"],
  ["@/components/", "components"],
  ["@/lib/", "lib"],
  ["@/hooks/", "hooks"],
];

const toPosix = (path) => path.split(sep).join("/");

/** Point the registry's "@/..." imports at the folders this project uses. */
export function rewriteImports(source, filePath, project) {
  return source.replace(
    /(\bfrom\s*|\bimport\s*\(?\s*)(["'])(@\/[^"']+)\2/gu,
    (whole, lead, quote, specifier) => {
      const match = SOURCE_IMPORTS.find(([prefix]) => specifier.startsWith(prefix));
      if (!match) return whole;
      const absolute = join(project.dirs[match[1]], specifier.slice(match[0].length));
      let next;
      const alias = project.alias;
      if (alias) {
        const fromRoot = relative(alias.root, absolute);
        if (!fromRoot.startsWith("..") && !isAbsolute(fromRoot))
          next = alias.prefix + toPosix(fromRoot);
      }
      if (!next) {
        next = toPosix(relative(dirname(filePath), absolute));
        if (!next.startsWith(".")) next = `./${next}`;
      }
      return `${lead}${quote}${next}${quote}`;
    },
  );
}

// ---------------------------------------------------------------------------
// CSS

function declarations(vars, indent) {
  return Object.entries(vars)
    .map(([key, value]) => `${indent}--${key}: ${String(value)};`)
    .join("\n");
}

function serializeCss(rules, indent = "") {
  return Object.entries(rules)
    .map(([selector, body]) => {
      if (typeof body === "string") return `${indent}${selector}: ${body};`;
      return `${indent}${selector} {\n${serializeCss(body, `${indent}  `)}\n${indent}}`;
    })
    .join("\n");
}

export function cssBlockFor(item) {
  const { theme = {}, light = {}, dark = {} } = item.cssVars ?? {};
  const parts = [];
  const rootVars = Object.fromEntries(
    Object.entries(theme).filter(([key]) => !key.startsWith("font-")),
  );
  const inlineTheme = Object.fromEntries(
    Object.entries(theme).filter(([key]) => key.startsWith("font-")),
  );

  if (Object.keys(rootVars).length + Object.keys(light).length > 0) {
    parts.push(`:root {\n${declarations({ ...rootVars, ...light }, "  ")}\n}`);
  }
  if (Object.keys(dark).length > 0) parts.push(`.dark {\n${declarations(dark, "  ")}\n}`);

  for (const key of new Set([...Object.keys(light), ...Object.keys(dark)])) {
    if (COLOR_VALUE.test(String(light[key] ?? dark[key])))
      inlineTheme[`color-${key}`] = `var(--${key})`;
  }
  if (theme.radius) {
    Object.assign(inlineTheme, {
      "radius-sm": "calc(var(--radius) - 4px)",
      "radius-md": "calc(var(--radius) - 2px)",
      "radius-lg": "var(--radius)",
      "radius-xl": "calc(var(--radius) + 4px)",
    });
  }
  if (Object.keys(inlineTheme).length > 0) {
    parts.push(`@theme inline {\n${declarations(inlineTheme, "  ")}\n}`);
  }
  if (item.css && Object.keys(item.css).length > 0) parts.push(serializeCss(item.css));
  return parts.join("\n\n");
}

const blockPattern = (name) =>
  new RegExp(
    `\\n*/\\* anuime:${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}:start[^]*?/\\* anuime:${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}:end \\*/\\n?`,
    "u",
  );

/** Insert or replace the managed CSS block for each item; a new theme replaces the old one. */
export function applyCss(css, items) {
  let next = css;
  for (const item of items) {
    const body = cssBlockFor(item);
    if (!body) continue;
    if (item.type === "registry:theme") {
      next = next.replace(
        /\n*\/\* anuime:anuime-theme-[\w-]+:start[^]*?\/\* anuime:anuime-theme-[\w-]+:end \*\/\n?/gu,
        "\n",
      );
    }
    const block = `/* anuime:${item.name}:start (managed by npx anuime; edits inside are replaced) */\n${body}\n/* anuime:${item.name}:end */\n`;
    const pattern = blockPattern(item.name);
    next = pattern.test(next)
      ? next.replace(pattern, `\n\n${block}`)
      : `${next.replace(/\s*$/u, "")}\n\n${block}`;
  }
  return next.replace(/^\n+/u, "");
}

// ---------------------------------------------------------------------------
// Prompts and installs

async function ask(question, fallback) {
  if (!process.stdin.isTTY) return fallback;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`  ${cyan("?")} ${question} `)).trim();
    return answer || fallback;
  } finally {
    rl.close();
  }
}

function run(command, args, cwd) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolvePromise()
        : reject(new Error(`${command} ${args.join(" ")} failed (exit ${code}).`)),
    );
  });
}

function packageName(spec) {
  return spec.startsWith("@") ? `@${spec.slice(1).split("@")[0]}` : spec.split("@")[0];
}

async function installPackages(cwd, dependencies, devDependencies, log, options) {
  const pkg = readJsonLoose(join(cwd, "package.json")) ?? {};
  const present = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
  const missing = (specs) => [...new Set(specs)].filter((spec) => !present.has(packageName(spec)));
  const deps = missing(dependencies);
  const devDeps = missing(devDependencies);
  if (deps.length + devDeps.length === 0) return;

  const pm = detectPackageManager(cwd);
  const verb = pm === "npm" ? "install" : "add";
  const devFlag = pm === "npm" ? "--save-dev" : "-D";
  if (!options.install || options.dryRun) {
    if (deps.length > 0) log.warn(`Install yourself: ${pm} ${verb} ${deps.join(" ")}`);
    if (devDeps.length > 0)
      log.warn(`Install yourself: ${pm} ${verb} ${devFlag} ${devDeps.join(" ")}`);
    return;
  }
  if (deps.length > 0) {
    log.step(`Installing ${deps.join(", ")} with ${pm}`);
    await run(pm, [verb, ...deps], cwd);
  }
  if (devDeps.length > 0) {
    log.step(`Installing ${devDeps.join(", ")} with ${pm}`);
    await run(pm, [verb, devFlag, ...devDeps], cwd);
  }
}

// ---------------------------------------------------------------------------
// Commands

async function writeConfig(cwd, config, options) {
  if (!options.dryRun) {
    await writeFile(join(cwd, CONFIG_FILE), `${JSON.stringify(config, null, 2)}\n`);
  }
}

export async function init(options, log = createLogger(false)) {
  const { cwd } = options;
  if (!existsSync(join(cwd, "package.json"))) {
    throw new Error(`No package.json in ${cwd}. Run this inside your React project.`);
  }
  const existing = await readConfig(cwd);
  let theme = options.theme ?? existing?.theme;
  if (!theme) {
    theme = options.yes
      ? "kira"
      : await ask(`Which character theme? ${THEMES.join(" / ")} ${dim("(kira)")}`, "kira");
  }
  theme = theme.toLowerCase();
  if (!THEMES.includes(theme))
    throw new Error(`Unknown theme "${theme}". Pick one of ${THEMES.join(", ")}.`);

  const config = { ...createDefaultConfig(cwd), ...existing, theme };
  if (options.registry) config.registry = options.registry;
  if (!config.css) {
    log.warn('No global CSS file found. Theme colors will be skipped; set "css" in anuime.json.');
  }
  await writeConfig(cwd, config, options);
  log.done(`${existing ? "Updated" : "Created"} ${CONFIG_FILE}`);

  return add(
    { ...options, names: [`anuime-theme-${theme}`, "anuime-recipe"], fromInit: true },
    log,
  );
}

export async function add(options, log = createLogger(false)) {
  const { cwd } = options;
  if (options.names.length === 0)
    throw new Error("Name at least one component, e.g. npx anuime add card");
  if (!existsSync(join(cwd, "package.json"))) {
    throw new Error(`No package.json in ${cwd}. Run this inside your React project.`);
  }

  let config = await readConfig(cwd);
  if (!config) {
    config = createDefaultConfig(cwd, { theme: options.theme });
    if (options.registry) config.registry = options.registry;
    await writeConfig(cwd, config, options);
    log.done(`Created ${CONFIG_FILE} (run npx anuime init to pick a theme)`);
  }

  const registry = createRegistry(options.registry ?? config.registry ?? DEFAULT_REGISTRY);
  const project = resolveProject(cwd, config);
  const names = [];
  for (const input of options.names) names.push(await resolveItemName(registry, input));

  log.step(`Resolving ${names.map(shortName).join(", ")}`);
  const { items, external } = await resolveTree(registry, names);

  const written = [];
  const skipped = [];
  const unchanged = [];
  for (const item of items) {
    for (const file of item.files ?? []) {
      const path = targetPath(project, file);
      const content = rewriteImports(file.content ?? "", path, project);
      const shown = toPosix(relative(cwd, path));
      if (existsSync(path)) {
        const current = await readFile(path, "utf8");
        if (current === content) {
          unchanged.push(shown);
          continue;
        }
        let replace = options.overwrite;
        if (!replace && !options.yes && process.stdin.isTTY) {
          replace = /^y/iu.test(
            await ask(`${shown} already exists. Overwrite? ${dim("(y/N)")}`, "n"),
          );
        }
        if (!replace) {
          skipped.push(shown);
          continue;
        }
      }
      if (!options.dryRun) {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, content);
      }
      written.push(shown);
    }
  }

  const cssItems = items.filter((item) => item.cssVars || item.css);
  if (cssItems.length > 0) {
    if (project.css && existsSync(project.css)) {
      const current = await readFile(project.css, "utf8");
      const hasTheme = /\/\* anuime:anuime-theme-[\w-]+:start/u.test(current);
      // Blocks pull in their own character theme. Keep the theme the project chose unless a
      // theme was asked for by name, or the project has none yet.
      const fallbackTheme = hasTheme
        ? undefined
        : (cssItems.find((item) => item.name === `anuime-theme-${config.theme}`) ??
          cssItems.find((item) => item.type === "registry:theme"));
      const applied = cssItems.filter(
        (item) =>
          item.type !== "registry:theme" || names.includes(item.name) || item === fallbackTheme,
      );
      const next = applyCss(current, applied);
      if (!/@import\s+["']tailwindcss["']/u.test(current)) {
        log.warn(
          `${config.css} has no @import "tailwindcss". AnUIme components need Tailwind CSS v4.`,
        );
      }
      if (next !== current) {
        if (!options.dryRun) await writeFile(project.css, next);
        log.done(
          `Updated ${config.css} with ${applied.map((item) => shortName(item.name)).join(", ")} tokens`,
        );
      }
      const appliedTheme = applied.findLast((item) => item.type === "registry:theme");
      if (appliedTheme && appliedTheme.name !== `anuime-theme-${config.theme}`) {
        config.theme = appliedTheme.name.slice("anuime-theme-".length);
        await writeConfig(cwd, config, options);
      }
    } else {
      log.warn(
        'Skipped theme tokens: no CSS file. Set "css" in anuime.json, then run npx anuime init.',
      );
    }
  }

  await installPackages(
    cwd,
    items.flatMap((item) => item.dependencies ?? []),
    items.flatMap((item) => item.devDependencies ?? []),
    log,
    options,
  );

  for (const path of written) log.done(`${options.dryRun ? "Would write" : "Wrote"} ${path}`);
  if (unchanged.length > 0) log.info(dim(`Up to date: ${unchanged.join(", ")}`));
  for (const path of skipped) log.warn(`Kept your ${path} (use --overwrite to replace it)`);
  if (!options.fromInit) {
    log.blank();
    const first = items.find((item) => item.name === names[0]);
    const section =
      { "registry:ui": "components", "registry:block": "blocks" }[first?.type] ?? "utilities";
    log.info(`${bold("Done.")} ${dim(`Docs: https://anuime.com/${section}/${names[0]}`)}`);
  } else {
    log.blank();
    log.info(`${bold("Ready.")} Add a component: ${cyan("npx anuime add card")}`);
  }
  return { items, written, skipped, unchanged, external };
}

function shortName(name) {
  return name.replace(/^anuime-/u, "");
}

const TYPE_LABELS = {
  "registry:ui": "Components",
  "registry:block": "Blocks",
  "registry:lib": "Utilities",
  "registry:theme": "Themes",
  "registry:base": "Base",
};

export async function list(options, log = createLogger(false)) {
  const config = (await readConfig(options.cwd)) ?? {};
  const registry = createRegistry(options.registry ?? config.registry ?? DEFAULT_REGISTRY);
  const index = await registry.index();
  if (!index?.items) throw new Error(`Could not load the registry index from ${registry.root}.`);
  const wanted = options.type ? `registry:${options.type.replace(/^registry:/u, "")}` : undefined;
  const groups = new Map();
  for (const item of index.items) {
    if (wanted && item.type !== wanted) continue;
    if (item.type === "registry:base") continue;
    const group = groups.get(item.type) ?? [];
    group.push(item);
    groups.set(item.type, group);
  }
  for (const [type, items] of groups) {
    log.blank();
    log.info(bold(`${TYPE_LABELS[type] ?? type} (${items.length})`));
    for (const item of items)
      log.info(`${cyan(shortName(item.name).padEnd(34))} ${dim(item.description ?? "")}`);
  }
  log.blank();
  log.info(dim("Add one with npx anuime add <name>"));
  return index.items;
}

export async function view(options, log = createLogger(false)) {
  if (options.names.length === 0) throw new Error("Name a component, e.g. npx anuime view card");
  const config = (await readConfig(options.cwd)) ?? {};
  const registry = createRegistry(options.registry ?? config.registry ?? DEFAULT_REGISTRY);
  for (const input of options.names) {
    const name = await resolveItemName(registry, input);
    const { items, external } = await resolveTree(registry, [name]);
    const item = items.at(-1);
    log.blank();
    log.info(`${bold(item.title ?? item.name)} ${dim(`(${item.name}, ${item.type})`)}`);
    if (item.description) log.info(item.description);
    log.info(dim("Installs:"));
    for (const each of items) {
      for (const file of each.files ?? []) log.info(`  ${file.target ?? file.path}`);
      if (each.cssVars) log.info(`  CSS tokens from ${each.name}`);
    }
    const deps = items.flatMap((each) => each.dependencies ?? []);
    if (deps.length > 0) log.info(dim(`npm packages: ${[...new Set(deps)].join(", ")}`));
    if (external.length > 0) log.info(dim(`Skipped external: ${external.join(", ")}`));
  }
  log.blank();
}

export async function main(argv) {
  const options = parseArgs(argv);
  if (options.version) {
    console.log(version);
    return 0;
  }
  if (options.help || !options.command) {
    console.log(HELP);
    return 0;
  }
  const log = createLogger(false);
  log.blank();
  switch (options.command) {
    case "init":
      await init(options, log);
      return 0;
    case "add":
    case "a":
      await add(options, log);
      return 0;
    case "list":
    case "ls":
      await list(options, log);
      return 0;
    case "view":
    case "info":
      await view(options, log);
      return 0;
    default:
      throw new Error(`Unknown command "${String(options.command)}". Run npx anuime --help.`);
  }
}

export { createLogger, version };
