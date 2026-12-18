import {
  createLinkedMarkdownResponse,
  createMarkdownNotFoundResponse,
} from "../content/responses.server";
import { getCanonicalSiteUrl } from "../site-config";
import { getArticle, getArticlesByKind } from "./catalog";
import { type Article, articleKinds, isArticleKind } from "./core";

/** Markdown twin of an article, for AI agents and `Accept: text/markdown` clients. */
export function getArticleMarkdownResponse(kind: string, slug: string): Response {
  const article = getArticle(kind, slug);

  if (!article) {
    return createMarkdownNotFoundResponse();
  }

  return createLinkedMarkdownResponse(`${renderArticleMarkdown(article)}\n`, article.routePath);
}

/** Full Markdown for one article with site-relative links made absolute. */
export function renderArticleMarkdown(article: Article): string {
  const body = article.bodySource.replace(
    /(!?\[[^\]]*\]\()(\/[^)\s]*)/gu,
    (_match, prefix: string, path: string) => `${prefix}${getCanonicalSiteUrl(path)}`,
  );
  const faq = article.faq.length
    ? [
        "## Frequently asked questions",
        ...article.faq.map((entry) => `### ${entry.question}\n\n${entry.answer}`),
      ].join("\n\n")
    : "";
  return [
    `# ${article.title}`,
    `> ${article.description}`,
    `Published ${article.published} · Updated ${article.updated} · ${article.author}`,
    body,
    faq,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function getArticleIndexMarkdownResponse(kind: string): Response {
  if (!isArticleKind(kind)) {
    return createMarkdownNotFoundResponse();
  }

  const config = articleKinds[kind];
  const lines = getArticlesByKind(kind).map(
    (article) =>
      `- [${article.title}](${getCanonicalSiteUrl(article.routePath)}): ${article.description}`,
  );

  return createLinkedMarkdownResponse(
    `# ${config.title}\n\n${config.description}\n\n${lines.join("\n")}\n`,
    config.basePath,
  );
}
