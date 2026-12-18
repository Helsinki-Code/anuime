# anuime

Add [AnUIme](https://anuime.com) character-driven React components to your project.

```sh
npx anuime init --theme kira    # or mochi, atlas
npx anuime add card button
```

The files are copied into your project as plain React + TypeScript source. You own them.

## Commands

| Command | What it does |
| --- | --- |
| `npx anuime init [--theme kira\|mochi\|atlas]` | Writes `anuime.json`, adds the character's tokens to your global CSS, copies the shared recipe helper |
| `npx anuime add <name...>` | Copies components and everything they depend on, then installs any npm packages they need |
| `npx anuime list [--type ui\|block\|lib\|theme]` | Lists everything in the registry |
| `npx anuime view <name>` | Shows what a component would install |

Names drop the `anuime-` prefix: `card` is `anuime-card`, `atlas` or `theme-atlas` is the Atlas theme.
Browse them all at [anuime.com/components](https://anuime.com/components).

Options: `-y/--yes`, `-o/--overwrite`, `--cwd <dir>`, `--no-install`, `--dry-run`, `--registry <url|dir>`.

## Requirements

- React 19 and Tailwind CSS v4 (`@import "tailwindcss";` in your global CSS)
- Node.js 18.17+

Imports follow the alias in your `tsconfig.json` (for example `@/*`). Without one, the CLI writes relative imports.

## Releasing

This package is published by `.github/workflows/publish-cli.yml`. To release a new version, bump
`version` in `packages/cli/package.json` and merge to `main`. The workflow publishes it to npm with
the `NPM_TOKEN` repository secret, then tags the commit `cli-v<version>`. It skips versions that
are already on npm, so other changes under `packages/cli` never republish by accident.

Test locally against a build of the site:

```sh
vp build
node packages/cli/bin/anuime.mjs add card --cwd ../my-app --registry .output/public/r
```
