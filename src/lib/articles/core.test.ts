import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { getArticleSlugFromSourcePath, parseArticleSource, slugifyHeading } from "./core";

const articlesDir = join(process.cwd(), "content/articles");
const publicDir = join(process.cwd(), "public");

function readArticles() {
  return readdirSync(articlesDir)
    .filter((file) => file.endsWith(".md"))
    .map((file) =>
      parseArticleSource(`content/articles/${file}`, readFileSync(join(articlesDir, file), "utf8")),
    )
    .filter((article) => article !== null);
}

describe("article parsing", () => {
  test("derives slugs and skips private files", () => {
    expect(getArticleSlugFromSourcePath("content/articles/anime-ui-design.md")).toBe(
      "anime-ui-design",
    );
    expect(getArticleSlugFromSourcePath("_draft.md")).toBeNull();
  });

  test("builds the route, headings and defaults from frontmatter", () => {
    const article = parseArticleSource(
      "content/articles/sample.md",
      [
        "---",
        "title: Sample guide",
        "kind: guides",
        "description: A sample.",
        "keyword: sample",
        "published: 2026-12-18",
        "image: /articles/og/sample.jpg",
        "imageAlt: Sample",
        "---",
        "",
        "Intro text.",
        "",
        "## First `step`",
      ].join("\n"),
    );

    expect(article?.routePath).toBe("/guides/sample");
    expect(article?.updated).toBe("2026-12-18");
    expect(article?.author).toBe("AnUIme Studio");
    expect(article?.headings).toEqual([{ id: "first-step", text: "First step" }]);
  });

  test("rejects unknown kinds", () => {
    expect(() =>
      parseArticleSource(
        "content/articles/bad.md",
        "---\ntitle: X\nkind: blog\ndescription: X\nkeyword: x\npublished: 2026-12-18\nimage: /x.jpg\nimageAlt: X\n---\n",
      ),
    ).toThrow(/unknown kind/u);
  });

  test("slugifies headings like the rendered ids", () => {
    expect(slugifyHeading("Step 1: write the brief")).toBe("step-1-write-the-brief");
  });
});

describe("published articles", () => {
  const articles = readArticles();

  test("each article is full length with images, FAQ and links", () => {
    expect(articles.length).toBeGreaterThanOrEqual(6);

    const problems = articles.flatMap((article) => {
      const count = (pattern: RegExp) => article.bodySource.match(pattern)?.length ?? 0;
      const checks: [boolean, string][] = [
        [article.wordCount > 1500, "fewer than 1500 words"],
        [article.description.length <= 170, "description over 170 characters"],
        [article.faq.length >= 4, "fewer than 4 FAQ entries"],
        [count(/^!\[/gmu) >= 3, "fewer than 3 in-article images"],
        [count(/\]\(https:\/\//gu) >= 4, "fewer than 4 external links"],
        [count(/\]\(\/(?!articles\/)/gu) >= 8, "fewer than 8 internal links"],
      ];

      return checks.filter(([ok]) => !ok).map(([, message]) => `${article.slug}: ${message}`);
    });

    expect(problems).toEqual([]);
  });

  test("every referenced image exists in public/", () => {
    const missing = articles.flatMap((article) =>
      [
        article.image,
        ...[...article.bodySource.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)/gu)].map((match) => match[1]),
      ]
        .filter((image) => !existsSync(join(publicDir, image)))
        .map((image) => `${article.slug}: ${image}`),
    );

    expect(missing).toEqual([]);
  });

  test("related links point at published articles", () => {
    const routes = new Set(articles.map((article) => article.routePath));
    const broken = articles.flatMap((article) =>
      article.related
        .filter((related) => !routes.has(related))
        .map((related) => `${article.slug} -> ${related}`),
    );

    expect(broken).toEqual([]);
  });
});
