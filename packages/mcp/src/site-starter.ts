// The starter project the build agent edits. One template for every site:
// Vite + React 19 + Tailwind CSS v4 with AnUIme's own components, added by
// the `anuime` CLI for the plan's character. The agent never invents a stack;
// it writes pages and sections into this project.

import type { CharacterId } from "./schema.js";
import type { SitePlan } from "./site-plan.js";

export const STARTER_DIR = "site";
/** Marks a page the agent has not written yet. */
export const STARTER_MARKER = "anuime:starter-page";

export type StarterFile = { path: string; content: string };

/** A DNS-safe name for the site: lower-case letters, digits and single dashes. */
export function siteSlug(name: string, fallback: string): string {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 40)
    .replace(/-+$/u, "");
  return slug.length >= 3 ? slug : `site-${fallback.slice(0, 8)}`;
}

/** Route "/" -> "Home", "/our-team" -> "OurTeam": the page component and file name. */
export function pageComponentName(route: string): string {
  if (route === "/") return "Home";
  const words = route.split(/[/_-]+/u).filter(Boolean);
  const name = words.map((word) => word[0]!.toUpperCase() + word.slice(1)).join("");
  return /^[A-Z]/u.test(name) ? name : `Page${name}`;
}

/** AnUIme items every site gets: the theme, the recipe helper and the plan's blocks. */
export function starterItems(plan: Pick<SitePlan, "pages">): string[] {
  const blocks = new Set<string>();
  for (const page of plan.pages) for (const found of page.sections) blocks.add(found.block);
  return [...blocks].map((block) => block.replace(/^anuime-/u, "")).toSorted();
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function starterFiles(plan: SitePlan, slug: string): StarterFile[] {
  const routes = plan.pages.map((page) => ({
    route: page.route,
    title: page.title,
    component: pageComponentName(page.route),
  }));
  const files: StarterFile[] = [
    {
      path: "package.json",
      content: json({
        name: slug,
        private: true,
        version: "1.0.0",
        type: "module",
        scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
        dependencies: { react: "^19.3.0", "react-dom": "^19.3.0" },
        devDependencies: {
          "@tailwindcss/vite": "^4.3.0",
          "@types/react": "^19.3.0",
          "@types/react-dom": "^19.3.0",
          "@vitejs/plugin-react": "^6.3.0",
          tailwindcss: "^4.3.0",
          typescript: "^7.1.0",
          vite: "^8.4.0",
        },
      }),
    },
    {
      path: "vite.config.ts",
      content: `import { fileURLToPath, URL } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
`,
    },
    {
      path: "tsconfig.json",
      content: json({
        compilerOptions: {
          target: "ES2022",
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "bundler",
          jsx: "react-jsx",
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          baseUrl: ".",
          paths: { "@/*": ["./src/*"] },
        },
        include: ["src"],
      }),
    },
    {
      path: "index.html",
      content: `<!doctype html>
<html lang="en" data-character="${plan.character}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(plan.siteName || "Website")}</title>
    <meta name="description" content="${escapeHtml(plan.business)}" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    },
    { path: "src/styles.css", content: `@import "tailwindcss";\n` },
    {
      path: "src/main.tsx",
      content: `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
    },
    {
      path: "src/router.tsx",
      content: `// A tiny client router: same-site links change the page without a reload.
import { useEffect, useState, type AnchorHTMLAttributes } from "react";

export function usePath(): string {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  return path.length > 1 ? path.replace(/\\/$/, "") : "/";
}

export function navigate(to: string) {
  window.history.pushState({}, "", to);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0 });
}

export function Link({ href = "/", onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const external = /^[a-z]+:/i.test(href) || href.startsWith("#");
        if (event.defaultPrevented || external || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        navigate(href);
      }}
      {...props}
    />
  );
}
`,
    },
    {
      path: "src/routes.tsx",
      content: `// Every page of the site. The build agent keeps this list in step with src/pages.
import type { ComponentType } from "react";

${routes.map((route) => `import { ${route.component} } from "./pages/${route.component}";`).join("\n")}

export type SiteRoute = { path: string; title: string; Page: ComponentType };

export const routes: SiteRoute[] = [
${routes.map((route) => `  { path: ${JSON.stringify(route.route)}, title: ${JSON.stringify(route.title)}, Page: ${route.component} },`).join("\n")}
];
`,
    },
    {
      path: "src/app.tsx",
      content: `import { useEffect } from "react";

import { routes } from "./routes";
import { usePath } from "./router";
import { SiteFooter, SiteHeader } from "./site/chrome";
import { NotFound } from "./site/not-found";

export const SITE_NAME = ${JSON.stringify(plan.siteName || "Website")};

export function App() {
  const path = usePath();
  const route = routes.find((candidate) => candidate.path === path);
  useEffect(() => {
    document.title = route && route.path !== "/" ? \`\${route.title} | \${SITE_NAME}\` : SITE_NAME;
  }, [route]);
  const Page = route?.Page ?? NotFound;
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main>
        <Page />
      </main>
      <SiteFooter />
    </div>
  );
}
`,
    },
    {
      path: "src/site/chrome.tsx",
      content: `// Header and footer shared by every page. The build agent replaces these.
import { Link } from "../router";

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between p-6">
      <Link href="/" className="font-bold">
        ${escapeJsx(plan.siteName || "Website")}
      </Link>
    </header>
  );
}

export function SiteFooter() {
  return <footer className="mx-auto max-w-7xl p-6 text-sm text-muted-foreground" />;
}
`,
    },
    {
      path: "src/site/not-found.tsx",
      content: `import { Link } from "../router";

export function NotFound() {
  return (
    <section className="mx-auto grid max-w-3xl gap-4 p-10 text-center">
      <h1 className="text-3xl font-bold">This page is not here.</h1>
      <Link href="/" className="underline">
        Back to the home page
      </Link>
    </section>
  );
}
`,
    },
    {
      path: "src/site/mascot-images.ts",
      content: `// Mascot images made by AnUIme for this site, by slot id. AnUIme fills in the
// URLs when the images are ready; until then src is empty and nothing renders.
export type MascotImage = { src: string; alt: string; width: number; height: number };

export const mascotImages: Record<string, MascotImage> = {};
`,
    },
    {
      path: "src/site/mascot.tsx",
      content: `import { mascotImages } from "./mascot-images";

/** A mascot image by slot id. Renders nothing until AnUIme delivers it. */
export function Mascot({ slot, className = "" }: { slot: string; className?: string }) {
  const image = mascotImages[slot];
  if (!image?.src) return null;
  return (
    <img
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
      className={\`h-auto max-w-full \${className}\`}
    />
  );
}
`,
    },
    ...routes.map((route) => ({
      path: `src/pages/${route.component}.tsx`,
      content: `export function ${route.component}() {
  // ${STARTER_MARKER}: the build agent replaces this page.
  return <section className="mx-auto max-w-7xl p-10">${escapeJsx(route.title)}</section>;
}
`,
    })),
    {
      path: "vercel.json",
      content: json({ rewrites: [{ source: "/(.*)", destination: "/index.html" }] }),
    },
    { path: ".gitignore", content: "node_modules\ndist\n" },
  ];
  return files.map((file) => ({ ...file, path: `${STARTER_DIR}/${file.path}` }));
}

/** The commands that turn the starter into a project with AnUIme's components. */
export function setupCommands(
  character: CharacterId,
  items: readonly string[],
): { cmd: string; args: string[] }[] {
  return [
    { cmd: "npm", args: ["install", "--no-audit", "--no-fund"] },
    { cmd: "npx", args: ["--yes", "anuime@latest", "init", "--theme", character, "--yes"] },
    ...(items.length > 0
      ? [{ cmd: "npx", args: ["--yes", "anuime@latest", "add", ...items, "--yes"] }]
      : []),
  ];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");
}

function escapeJsx(text: string): string {
  return text.replace(/[{}<>]/gu, "");
}
