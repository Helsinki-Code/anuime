export interface RegistryFile {
  path: string;
  type: string;
  target?: string;
  content?: string;
}

export interface RegistryItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  files?: RegistryFile[];
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  cssVars?: Record<string, Record<string, string>>;
  css?: Record<string, unknown>;
}

export interface Options {
  command?: string;
  names: string[];
  yes: boolean;
  overwrite: boolean;
  install: boolean;
  dryRun: boolean;
  help: boolean;
  version: boolean;
  cwd: string;
  registry?: string;
  theme?: string;
  type?: string;
}

export interface Logger {
  info(line: string): void;
  step(line: string): void;
  done(line: string): void;
  warn(line: string): void;
  blank(): void;
}

export interface Project {
  cwd: string;
  alias?: { prefix: string; root: string };
  dirs: Partial<Record<"components" | "ui" | "lib" | "hooks", string>>;
  css?: string;
}

export interface AddResult {
  items: RegistryItem[];
  written: string[];
  skipped: string[];
  unchanged: string[];
  external: string[];
}

export const DEFAULT_REGISTRY: string;
export const CONFIG_FILE: string;
export const THEMES: string[];
export const version: string;
export function parseArgs(argv: string[]): Options;
export function main(argv: string[]): Promise<number>;
export function init(options: Options, log?: Logger): Promise<AddResult>;
export function add(options: Options & { fromInit?: boolean }, log?: Logger): Promise<AddResult>;
export function list(options: Options, log?: Logger): Promise<RegistryItem[]>;
export function view(options: Options, log?: Logger): Promise<void>;
export function applyCss(css: string, items: RegistryItem[]): string;
export function cssBlockFor(item: RegistryItem): string;
export function rewriteImports(source: string, filePath: string, project: Project): string;
export function targetPath(project: Project, file: RegistryFile): string;
export function detectImportAlias(cwd: string): { prefix: string; root: string } | undefined;
export function detectCssFile(cwd: string): string | undefined;
export function detectPackageManager(cwd: string): "npm" | "pnpm" | "yarn" | "bun";
