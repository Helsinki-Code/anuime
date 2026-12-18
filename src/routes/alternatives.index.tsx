import { createFileRoute, notFound } from "@tanstack/react-router";

import { ArticleIndexPage } from "@/components/articles/article-page";

import { getArticleIndex } from "../lib/articles/detail.functions";
import { getCollectionPageJsonLd, getMarkdownAlternatePath, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/alternatives/")({
  loader: async () => {
    const index = await getArticleIndex({ data: { kind: "alternatives" } });

    if (!index.kind) {
      throw notFound();
    }

    return index;
  },
  head: ({ loaderData: index }) => {
    if (!index?.kind) {
      return { meta: [{ title: "Not found | AnUIme" }] };
    }

    return getSeoHead({
      title: index.title,
      description: index.description,
      path: index.basePath,
      markdownPath: getMarkdownAlternatePath(index.basePath),
      jsonLd: [
        getCollectionPageJsonLd({
          title: index.title,
          description: index.description,
          path: index.basePath,
          items: index.articles.map((article) => ({
            title: article.title,
            description: article.description,
            path: article.routePath,
          })),
        }),
      ],
    });
  },
  component: ArticleIndexRoute,
});

function ArticleIndexRoute() {
  const index = Route.useLoaderData();

  return (
    <ArticleIndexPage
      title={index.title}
      description={index.description}
      articles={index.articles}
    />
  );
}
