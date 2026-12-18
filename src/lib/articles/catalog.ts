import { allArticles } from "content-collections";

import {
  articleKinds,
  isArticleKind,
  sortArticles,
  type Article,
  type ArticleKind,
  type ArticleMetadata,
} from "./core";

export type ArticleSummary = Pick<
  ArticleMetadata,
  | "slug"
  | "kind"
  | "routePath"
  | "title"
  | "description"
  | "published"
  | "updated"
  | "image"
  | "imageAlt"
  | "readingMinutes"
  | "character"
>;

export const articles: readonly Article[] = sortArticles(allArticles as Article[]);

const articlesByRoute = new Map(articles.map((article) => [article.routePath, article]));

export function getArticle(kind: string, slug: string): Article | undefined {
  if (!isArticleKind(kind)) {
    return undefined;
  }

  return articlesByRoute.get(`${articleKinds[kind].basePath}/${slug}`);
}

export function getArticleByPath(path: string): Article | undefined {
  return articlesByRoute.get(path);
}

export function getArticlesByKind(kind: ArticleKind): Article[] {
  return articles.filter((article) => article.kind === kind);
}

export function toArticleSummary(article: ArticleMetadata): ArticleSummary {
  return {
    slug: article.slug,
    kind: article.kind,
    routePath: article.routePath,
    title: article.title,
    description: article.description,
    published: article.published,
    updated: article.updated,
    image: article.image,
    imageAlt: article.imageAlt,
    readingMinutes: article.readingMinutes,
    ...(article.character ? { character: article.character } : {}),
  };
}

/** Related reading: explicit `related` paths first, then same-kind and same-character pieces. */
export function getRelatedArticles(article: ArticleMetadata, limit = 3): ArticleSummary[] {
  const explicit = article.related
    .map((path) => articlesByRoute.get(path))
    .filter((entry): entry is Article => Boolean(entry));
  const others = articles.filter(
    (entry) =>
      entry.routePath !== article.routePath &&
      !explicit.includes(entry) &&
      (entry.kind === article.kind || entry.character === article.character),
  );
  const rest = articles.filter(
    (entry) =>
      entry.routePath !== article.routePath && !explicit.includes(entry) && !others.includes(entry),
  );

  return [...explicit, ...others, ...rest].slice(0, limit).map(toArticleSummary);
}
