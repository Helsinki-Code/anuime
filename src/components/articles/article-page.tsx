import { IconArrowRight, IconClock, IconTerminal2 } from "@tabler/icons-react";
import type * as React from "react";

import type { ArticleSummary } from "../../lib/articles/catalog";
import { articleKinds, type ArticleFaq, type ArticleHeading } from "../../lib/articles/core";
import { getDocsMarkdownPath } from "../../lib/site-config";

type ArticlePageProps = {
  article: {
    kind: keyof typeof articleKinds;
    routePath: string;
    title: string;
    description: string;
    published: string;
    updated: string;
    author: string;
    image: string;
    imageAlt: string;
    readingMinutes: number;
    headings: ArticleHeading[];
    faq: ArticleFaq[];
    content: React.ReactNode;
    relatedArticles: ArticleSummary[];
  };
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export function formatArticleDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`));
}

export function ArticlePage({ article }: ArticlePageProps) {
  const kind = articleKinds[article.kind];

  return (
    <main className="pb-8">
      <header className="anuime-grid border-b">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-12 sm:pt-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <a href="/" className="hover:text-foreground">
                  Home
                </a>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <a href={kind.basePath} className="hover:text-foreground">
                  {kind.label}
                </a>
              </li>
            </ol>
          </nav>
          <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {article.title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            {article.description}
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span>
              By{" "}
              <a href="/about" className="font-medium text-foreground hover:underline">
                {article.author}
              </a>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Updated <time dateTime={article.updated}>{formatArticleDate(article.updated)}</time>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <IconClock className="size-4" aria-hidden="true" /> {article.readingMinutes} min read
            </span>
          </p>
          <img
            src={article.image}
            alt={article.imageAlt}
            width={1200}
            height={630}
            fetchPriority="high"
            className="mt-10 block h-auto w-full rounded-3xl border shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--foreground)_45%,transparent)]"
          />
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:px-8">
        <div className="min-w-0">
          {article.content}

          {article.faq.length > 0 ? (
            <section aria-labelledby="faq" className="mt-16 border-t pt-12">
              <h2 id="faq" className="text-3xl font-semibold tracking-tight">
                Frequently asked questions
              </h2>
              <div className="mt-6 divide-y rounded-2xl border">
                {article.faq.map((entry) => (
                  <details key={entry.question} className="group p-5 open:bg-muted/30">
                    <summary className="cursor-pointer list-none font-semibold marker:hidden">
                      <span className="flex items-start justify-between gap-4">
                        {entry.question}
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground group-open:rotate-45"
                        >
                          +
                        </span>
                      </span>
                    </summary>
                    <p className="mt-3 leading-7 text-muted-foreground">{entry.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-16 rounded-3xl border bg-muted/30 p-6 sm:p-8">
            <p className="flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
              <IconTerminal2 className="size-4" aria-hidden="true" /> Try AnUIme
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Install a character in one command
            </h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
              Pick a world, then add components as source files you own. Coding agents can use the
              same registry through the AnUIme MCP server at <code>https://anuime.com/mcp</code>.
            </p>
            <pre className="mt-5 overflow-x-auto rounded-xl bg-foreground p-4 font-mono text-sm text-background">
              <code>{"npx anuime init --theme kira\nnpx anuime add button checkbox"}</code>
            </pre>
            <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
              <a className="inline-flex items-center gap-1.5 hover:underline" href="/components">
                Browse components <IconArrowRight className="size-4" />
              </a>
              <a
                className="inline-flex items-center gap-1.5 hover:underline"
                href="/docs/installation"
              >
                Installation guide <IconArrowRight className="size-4" />
              </a>
              <a className="inline-flex items-center gap-1.5 hover:underline" href="/templates">
                See templates <IconArrowRight className="size-4" />
              </a>
            </div>
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            {article.headings.length > 0 ? (
              <nav aria-label="On this page">
                <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  On this page
                </p>
                <ol className="mt-4 space-y-2.5 border-l text-sm">
                  {article.headings.map((heading) => (
                    <li key={heading.id}>
                      <a
                        href={`#${heading.id}`}
                        className="-ml-px block border-l border-transparent pl-4 leading-5 text-muted-foreground hover:border-foreground hover:text-foreground"
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                  {article.faq.length > 0 ? (
                    <li>
                      <a
                        href="#faq"
                        className="-ml-px block border-l border-transparent pl-4 leading-5 text-muted-foreground hover:border-foreground hover:text-foreground"
                      >
                        FAQ
                      </a>
                    </li>
                  ) : null}
                </ol>
              </nav>
            ) : null}
            <a
              href={getDocsMarkdownPath(article.routePath)}
              className="mt-8 block text-sm text-muted-foreground hover:text-foreground"
            >
              Read as Markdown
            </a>
          </div>
        </aside>
      </div>

      {article.relatedArticles.length > 0 ? (
        <section aria-labelledby="related" className="mx-auto max-w-6xl px-5 lg:px-8">
          <h2 id="related" className="text-2xl font-semibold tracking-tight">
            Keep reading
          </h2>
          <ArticleCardGrid articles={article.relatedArticles} className="mt-6" />
        </section>
      ) : null}
    </main>
  );
}

export function ArticleCardGrid({
  articles,
  className = "",
}: {
  articles: readonly ArticleSummary[];
  className?: string;
}) {
  return (
    <ul className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {articles.map((entry) => (
        <li key={entry.routePath}>
          <a
            href={entry.routePath}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-background transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <img
              src={entry.image}
              alt=""
              width={1200}
              height={630}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full border-b"
            />
            <span className="flex flex-1 flex-col p-5">
              <span className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
                {articleKinds[entry.kind].label} · {entry.readingMinutes} min
              </span>
              <span className="mt-2 text-lg leading-snug font-semibold group-hover:underline">
                {entry.title}
              </span>
              <span className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                {entry.description}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ArticleIndexPage({
  title,
  description,
  articles,
}: {
  title: string;
  description: string;
  articles: readonly ArticleSummary[];
}) {
  return (
    <main>
      <section className="anuime-grid border-b">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20 lg:px-8">
          <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">{description}</p>
          <p className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
            {Object.values(articleKinds).map((kind) => (
              <a key={kind.basePath} href={kind.basePath} className="hover:underline">
                {kind.label}
              </a>
            ))}
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <ArticleCardGrid articles={articles} />
      </section>
    </main>
  );
}
