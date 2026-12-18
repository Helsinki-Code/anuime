import {
  ArticleFigure,
  ArticleHeading2,
  ArticleHeading3,
} from "@/components/articles/article-prose";
import {
  renderMdxContentModule,
  type MdxContentModule,
  type RenderedMdxContent,
} from "@/components/docs/mdx-content.server";

import { normalizeGlobFiles } from "../glob";
import {
  getArticle,
  getArticlesByKind,
  getRelatedArticles,
  toArticleSummary,
  type ArticleSummary,
} from "./catalog";
import { articleKinds, isArticleKind, type Article } from "./core";

export type ArticleDetail = Omit<Article, "bodySource" | "sourcePath"> & {
  content: RenderedMdxContent | null;
  relatedArticles: ArticleSummary[];
};

const articleContentModules = import.meta.glob<MdxContentModule>("../../../content/articles/*.md");
const articleContentModulesByPath = normalizeGlobFiles(articleContentModules);

export async function getArticleDetailData({ kind, slug }: { kind: string; slug: string }) {
  const article = getArticle(kind, slug);

  if (!article) {
    return { article: null };
  }

  const { bodySource: _bodySource, sourcePath, ...metadata } = article;

  return {
    article: {
      ...metadata,
      content: await renderMdxContentModule(articleContentModulesByPath[sourcePath], {
        className:
          "prose-base sm:prose-lg prose-headings:text-foreground prose-h2:mt-14 prose-h2:text-3xl prose-h3:mt-10 prose-p:leading-8 prose-li:leading-8 prose-table:text-sm",
        components: {
          img: ArticleFigure,
          h2: ArticleHeading2,
          h3: ArticleHeading3,
        },
      }),
      relatedArticles: getRelatedArticles(article),
    } satisfies ArticleDetail,
  };
}

export function getArticleIndexData({ kind }: { kind: string }) {
  if (!isArticleKind(kind)) {
    return { kind: null, articles: [] };
  }

  return {
    kind: kind,
    ...articleKinds[kind],
    articles: getArticlesByKind(kind).map(toArticleSummary),
  };
}
