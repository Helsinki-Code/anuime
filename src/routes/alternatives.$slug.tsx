import { createFileRoute, notFound } from "@tanstack/react-router";

import { ArticlePage } from "@/components/articles/article-page";

import { articleKinds } from "../lib/articles/core";
import { getArticleDetail } from "../lib/articles/detail.functions";
import {
  getArticleJsonLd,
  getBreadcrumbJsonLd,
  getFaqJsonLd,
  getMarkdownAlternatePath,
  getSeoHead,
} from "../lib/seo";

const kind = "alternatives";

export const Route = createFileRoute("/alternatives/$slug")({
  loader: async ({ params }) => {
    const { article } = await getArticleDetail({ data: { kind, slug: params.slug } });

    if (!article) {
      throw notFound();
    }

    return article;
  },
  head: ({ loaderData: article }) => {
    if (!article) {
      return { meta: [{ title: "Article not found | AnUIme" }] };
    }

    return getSeoHead({
      title: article.seoTitle,
      description: article.description,
      path: article.routePath,
      markdownPath: getMarkdownAlternatePath(article.routePath),
      ogType: "article",
      image: article.image,
      imageAlt: article.imageAlt,
      publishedTime: article.published,
      modifiedTime: article.updated,
      jsonLd: [
        getArticleJsonLd({
          title: article.title,
          description: article.description,
          path: article.routePath,
          image: article.image,
          datePublished: article.published,
          dateModified: article.updated,
          authorName: article.author,
          section: articleKinds[kind].label,
        }),
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: articleKinds[kind].label, path: articleKinds[kind].basePath },
          { name: article.title, path: article.routePath },
        ]),
        ...(article.faq.length ? [getFaqJsonLd(article.faq)] : []),
      ],
    });
  },
  component: ArticleRoute,
});

function ArticleRoute() {
  const article = Route.useLoaderData();

  return <ArticlePage article={article} />;
}
