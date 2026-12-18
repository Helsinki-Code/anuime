import { parse as parseYaml } from "yaml";

/**
 * Long-form articles (guides, comparisons, alternatives) live in `content/articles/*.md`.
 * This module is dependency-light so the Vite config, content collections and runtime
 * can all share it.
 */
export const articleKinds = {
  guides: {
    label: "Guides",
    basePath: "/guides",
    title: "Guides: Anime UI, Design Systems and React",
    description:
      "In-depth guides to anime-style interface design, character-driven design systems, shadcn registries and building React UI with AI coding agents.",
  },
  compare: {
    label: "Comparisons",
    basePath: "/compare",
    title: "AnUIme Comparisons: How It Stacks Up",
    description:
      "Honest, dated comparisons between AnUIme and other React component libraries such as shadcn/ui, Magic UI and Aceternity UI, with tables and when to choose each.",
  },
  alternatives: {
    label: "Alternatives",
    basePath: "/alternatives",
    title: "React Component Library Alternatives, Compared",
    description:
      "Researched lists of alternatives to popular React UI libraries, from animated component kits to full design systems, with pricing, licences and trade-offs.",
  },
} as const;

export type ArticleKind = keyof typeof articleKinds;
export type ArticleCharacter = "kira" | "mochi" | "atlas";

export type ArticleFaq = {
  question: string;
  answer: string;
};

export type ArticleHeading = {
  id: string;
  text: string;
};

export type ArticleMetadata = {
  sourcePath: string;
  slug: string;
  kind: ArticleKind;
  routePath: string;
  title: string;
  seoTitle: string;
  description: string;
  keyword: string;
  published: string;
  updated: string;
  author: string;
  image: string;
  imageAlt: string;
  character?: ArticleCharacter;
  faq: ArticleFaq[];
  related: string[];
  headings: ArticleHeading[];
  wordCount: number;
  readingMinutes: number;
};

export type Article = ArticleMetadata & {
  bodySource: string;
};

const frontmatterPattern = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/u;

export function isArticleKind(value: string): value is ArticleKind {
  return Object.hasOwn(articleKinds, value);
}

export function getArticleSlugFromSourcePath(sourcePath: string): string | null {
  const match = /(?:^|\/)content\/articles\/([^/]+)\.md$/u.exec(sourcePath.replace(/\\/gu, "/"));
  const slug = match?.[1];

  if (!slug || slug.startsWith("_")) {
    return null;
  }

  return slug;
}

export function splitArticleSource(source: string): { frontmatter: string; body: string } {
  const match = frontmatterPattern.exec(source);

  if (!match) {
    return { frontmatter: "", body: source.trim() };
  }

  return { frontmatter: match[1] ?? "", body: source.slice(match[0].length).trim() };
}

export function parseArticleSource(sourcePath: string, source: string): Article | null {
  const slug = getArticleSlugFromSourcePath(sourcePath);

  if (!slug) {
    return null;
  }

  const { frontmatter, body } = splitArticleSource(source);
  const data = parseYaml(frontmatter) as unknown;

  if (!isRecord(data)) {
    throw new Error(`Article ${sourcePath} must start with YAML frontmatter.`);
  }

  if (data.draft === true) {
    return null;
  }

  const field = (name: string): string => {
    const value = data[name];

    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Article ${sourcePath} needs a "${name}" string in its frontmatter.`);
    }

    return value.trim();
  };
  const optionalField = (name: string): string | undefined => {
    const value = data[name];

    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  };
  const dateField = (name: string): string => {
    const raw = data[name];
    const value =
      raw instanceof Date ? raw.toISOString().slice(0, 10) : typeof raw === "string" ? raw : "";

    if (!isoDatePattern.test(value)) {
      throw new Error(`Article ${sourcePath} needs "${name}" as YYYY-MM-DD.`);
    }

    return value;
  };

  const kind = field("kind");

  if (!isArticleKind(kind)) {
    throw new Error(`Article ${sourcePath} has unknown kind "${kind}".`);
  }

  const character = optionalField("character");

  if (character && !["kira", "mochi", "atlas"].includes(character)) {
    throw new Error(`Article ${sourcePath} has unknown character "${character}".`);
  }

  const title = field("title");
  const words = countWords(body);
  const published = dateField("published");

  return {
    sourcePath,
    slug,
    kind,
    routePath: `${articleKinds[kind].basePath}/${slug}`,
    title,
    seoTitle: optionalField("seoTitle") ?? title,
    description: field("description"),
    keyword: field("keyword"),
    published,
    updated: data.updated === undefined ? published : dateField("updated"),
    author: optionalField("author") ?? "AnUIme Studio",
    image: field("image"),
    imageAlt: field("imageAlt"),
    ...(character ? { character: character as ArticleCharacter } : {}),
    faq: parseFaq(sourcePath, data.faq),
    related: parseStringArray(sourcePath, data.related, "related"),
    headings: getArticleHeadings(body),
    wordCount: words,
    readingMinutes: Math.max(1, Math.round(words / 230)),
    bodySource: body,
  };
}

export function getArticleHeadings(body: string): ArticleHeading[] {
  const headings: ArticleHeading[] = [];
  const seen = new Map<string, number>();
  let inFence = false;

  for (const line of body.split(/\r?\n/u)) {
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }

    const match = !inFence ? /^##\s+(.+?)\s*$/u.exec(line) : null;

    if (match?.[1]) {
      const text = stripInlineMarkdown(match[1]);
      const base = slugifyHeading(text);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      headings.push({ id: count ? `${base}-${count}` : base, text });
    }
  }

  return headings;
}

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/gu, "")
      .replace(/[^a-z0-9\s-]/gu, "")
      .trim()
      .replace(/\s+/gu, "-")
      .replace(/-+/gu, "-") || "section"
  );
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/gu, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .replace(/[`*_]/gu, "")
    .trim();
}

export function countWords(body: string): number {
  const prose = body
    .replace(/```[\s\S]*?```/gu, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/gu, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .replace(/[|#>*_`-]/gu, " ");

  return prose.split(/\s+/u).filter(Boolean).length;
}

export function sortArticles<T extends Pick<ArticleMetadata, "published" | "title">>(
  articles: readonly T[],
): T[] {
  return articles.toSorted(
    (a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title),
  );
}

function parseFaq(sourcePath: string, value: unknown): ArticleFaq[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new Error(`Article ${sourcePath} "faq" must be a list.`);
  }

  return value.map((entry, index) => {
    if (
      !isRecord(entry) ||
      typeof entry.question !== "string" ||
      typeof entry.answer !== "string"
    ) {
      throw new Error(`Article ${sourcePath} faq[${index}] needs question and answer strings.`);
    }

    return { question: entry.question.trim(), answer: entry.answer.trim() };
  });
}

function parseStringArray(sourcePath: string, value: unknown, name: string): string[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string")) {
    throw new Error(`Article ${sourcePath} "${name}" must be a list of strings.`);
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
