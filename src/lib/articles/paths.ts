import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { articleKinds, parseArticleSource } from "./core.ts";

const articlesRoot = fileURLToPath(new URL("../../../content/articles", import.meta.url));

/** Build-time list of article and article-index URLs for prerendering and the sitemap. */
export function getArticleRoutePaths(): string[] {
  if (!existsSync(articlesRoot)) {
    return [];
  }

  const articles = readdirSync(articlesRoot)
    .filter((name) => name.endsWith(".md"))
    .toSorted()
    .flatMap((name) => {
      const source = readFileSync(`${articlesRoot}/${name}`, "utf8");
      const article = parseArticleSource(`content/articles/${name}`, source);

      return article ? [article] : [];
    });
  const kinds = new Set(articles.map((article) => article.kind));

  return [
    ...Array.from(kinds, (kind) => articleKinds[kind].basePath),
    ...articles.map((article) => article.routePath),
  ];
}
