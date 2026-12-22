import contentCollections from "@content-collections/vite";
import createMdx from "@mdx-js/rollup";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import rsc from "@vitejs/plugin-rsc";
import { nitro } from "nitro/vite";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { defineConfig } from "vite-plus";

import { getPrerenderPages } from "./src/lib/prerender-pages.ts";
import { pausedPageRules, retiredPathRules } from "./src/lib/retired-paths.ts";
import { shouldExcludeFromSitemap } from "./src/lib/seo.ts";
import { siteConfig } from "./src/lib/site-config.ts";

/** Copy sharp and its linux-x64 binary (and libvips) into the server output. */
async function traceSharp(nitro: { options: { rootDir: string; output: { serverDir: string } } }) {
  const { traceNodeModules } = await import("nf3");
  const { resolveModulePath } = await import("exsolve");
  const from = nitro.options.rootDir;
  const conditions = ["node", "import", "default"];
  const entry = resolveModulePath("sharp", { from, conditions });
  const native = ["@img/sharp-linux-x64", "@img/sharp-libvips-linux-x64"].flatMap(
    (name) => resolveModulePath(`${name}/package`, { from, try: true }) ?? [],
  );
  await traceNodeModules([entry, ...native], {
    rootDir: from,
    outDir: nitro.options.output.serverDir,
    conditions,
    fullTraceInclude: ["sharp", "@img/sharp-linux-x64", "@img/sharp-libvips-linux-x64"],
  });
}

const config = defineConfig({
  // sharp loads a native binary (@img/sharp-<platform>) at runtime, so it must stay an
  // external import in the server bundle. Bundled, it fails on Vercel with
  // 'Could not load the "sharp" module using the linux-x64 runtime'.
  ssr: { external: ["sharp"] },
  run: {
    tasks: {
      "registry:new": {
        // TODO: fix TTY weirdness -- for now, run `./scripts/new.ts` from the command line directly.
        command: "bun --bun ./scripts/new.ts",
      },
      "registry:doctor": {
        command: "bun --bun ./scripts/doctor.ts",
      },
    },
  },
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    sortImports: {},
    sortTailwindcss: {
      stylesheet: "src/styles.css",
      functions: ["clsx", "cn", "cva", "tw"],
      preserveDuplicates: false,
      preserveWhitespace: false,
    },
    sortPackageJson: true,
    overrides: [
      {
        files: ["**/*.json", "**/*.jsonc"],
        options: {
          trailingComma: "none",
        },
      },
    ],
    ignorePatterns: [
      "**/.nitro/**",
      "**/.eve/**",
      "**/.output/**",
      "**/.tanstack/**",
      "**/dist/**",
      "**/node_modules/**",
      "registry/items/**/_registry.mdx",
      "src/routeTree.gen.ts",
      "AGENTS.md",
      "README.md",
    ],
  },
  lint: {
    plugins: ["oxc", "eslint", "typescript", "react", "import", "unicorn", "vitest", "jsx-a11y"],
    options: { typeAware: true, typeCheck: true },
    env: {
      builtin: true,
    },
    categories: {
      correctness: "error",
      suspicious: "warn",
      perf: "warn",
    },
    rules: {
      "no-dupe-else-if": "error",
      "no-empty": "error",
      "no-restricted-globals": "error",
      "react/exhaustive-deps": "error",
      "react/rules-of-hooks": "error",
      "typescript/array-type": "error",
      "typescript/consistent-type-exports": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/no-namespace": "error",
      "typescript/prefer-for-of": "error",
      "typescript/require-await": "error",
      "unicorn/no-new-buffer": "error",
      "jsx-a11y/anchor-has-content": "off",
      "react/react-in-jsx-scope": "off",
    },
    overrides: [
      {
        files: ["**/*.test.ts", "**/*.test.tsx"],
        rules: {
          "typescript/no-unused-vars": "off",
        },
      },
    ],
    ignorePatterns: [
      "**/.nitro/**",
      "**/.eve/**",
      "**/.output/**",
      "**/.tanstack/**",
      "**/dist/**",
      "**/node_modules/**",
      // Consumer fixtures install their own dependencies and are built by their own CI job.
      "fixtures/**",
      "src/routeTree.gen.ts",
    ],
  },
  test: {
    setupFiles: ["./src/test/setup.ts"],
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "packages/mcp/tests/**/*.test.ts",
      "packages/cli/tests/**/*.test.ts",
    ],
    globals: true,
  },
  clearScreen: false,
  build: {
    rolldownOptions: {
      onLog(level, log, handler) {
        const isIdenticalRscAsset =
          log.code === "FILE_NAME_CONFLICT" &&
          /assets\/(?:styles-|geist(?:-mono)?-)[^ ]+ overwrites/u.test(log.message);
        if (!isIdenticalRscAsset) handler(level, log);
      },
      output: {
        codeSplitting: {
          groups: [
            // The RSC browser decoder imports React DOM during module initialization.
            // Keep it out of the app entry chunk, using Rolldown's native
            // replacement for Rollup manualChunks.
            {
              name: "react-dom",
              test: /node_modules[\\/]react-dom[\\/]/u,
            },
          ],
        },
      },
    },
  },
  server: {
    watch: {
      ignored: [
        "**/.nitro/**",
        "**/.eve/**",
        "**/.output/**",
        "**/.tanstack/**",
        "**/dist/**",
        "**/node_modules/**",
      ],
    },
  },
  resolve: {
    tsconfigPaths: true,
    alias: [
      // shadcn/schema is compiled against Zod v3 and still calls deepPartial().
      // Keep bare zod imports on the v3 entry even when another dependency
      // hoists Zod v4 to the workspace root. see: https://github.com/shadcn-ui/ui/pull/9311
      { find: /^zod$/, replacement: "zod/v3" },
      // tslib's CJS UMD sets __esModule: true without providing a default
      // export, which breaks Vite 8 / Rolldown's consistent CJS interop.
      // Alias to the native ESM build to avoid the interop entirely.
      { find: /^tslib$/, replacement: "tslib/tslib.es6.js" },
    ],
  },
  plugins: [
    devtools(),
    contentCollections({
      // Vitest consumes the already generated collection modules. Starting the
      // collection watcher inside a test worker duplicates hundreds of file
      // handles and can exceed macOS's launchd maxfiles limit.
      isEnabled: (viteUserConfig) => viteUserConfig.mode !== "test",
    }),
    createMdx({
      include: [
        "**/registry/docs/*.{md,mdx}",
        "**/registry/items/**/_registry.mdx",
        "**/content/articles/*.md",
      ],
      remarkPlugins: [remarkFrontmatter, remarkGfm],
    }),
    tailwindcss(),
    ...(process.env.VITEST === "true"
      ? []
      : [
          tanstackStart({
            rsc: {
              enabled: true,
            },
            pages: getPrerenderPages(),
            prerender: {
              enabled: true,
              autoStaticPathsDiscovery: false,
              crawlLinks: false,
              onSuccess: ({ page }) => {
                if (!shouldExcludeFromSitemap(page.path)) {
                  return undefined;
                }

                return {
                  sitemap: {
                    ...page.sitemap,
                    exclude: true,
                  },
                };
              },
            },
            sitemap: {
              enabled: true,
              host: siteConfig.homepage,
            },
          }),
          rsc(),
        ]),
    viteReact(),
    babel({
      presets: [reactCompilerPreset()],
    }),
    ...(process.env.VITEST === "true"
      ? []
      : [
          nitro({
            // sharp loads a native binary from @img/sharp-<platform> at runtime, so it
            // stays an external import and is copied into the server output with its
            // binary. Nitro's own tracing skips it: its export conditions do not match
            // sharp's `import`/`require` exports, so sharp would be bundled and fail on
            // Vercel with 'Could not load the "sharp" module'.
            rolldownConfig: { external: ["sharp"] },
            // Old picture addresses lead to the pictures that replaced them.
            routeRules: { ...retiredPathRules, ...pausedPageRules },
            // A module, not `hooks: { compiled }`: a config hook replaces the deploy
            // preset's own `compiled` hook (Vercel's writes .vercel/output/config.json).
            modules: [
              {
                name: "trace-sharp",
                setup: (instance) => {
                  instance.hooks.hook("compiled", traceSharp);
                },
              },
            ],
          }),
        ]),
  ],
});

export default config;
