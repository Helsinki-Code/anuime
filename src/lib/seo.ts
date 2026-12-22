import { getCanonicalSiteUrl, getDocsMarkdownPath, siteConfig } from "./site-config.ts";

type JsonLdValue = string | number | boolean | null | JsonLdObject | readonly JsonLdValue[];

type JsonLdObject = {
  [key: string]: JsonLdValue | undefined;
};

type HeadMeta =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

type HeadLink = {
  rel: string;
  href: string;
  type?: string;
  title?: string;
};

type HeadScript = {
  type: "application/ld+json";
  children: string;
};

type SeoHead = {
  meta: HeadMeta[];
  links: HeadLink[];
  scripts: HeadScript[];
};

type SeoHeadOptions = {
  title: string;
  description: string;
  path: string;
  markdownPath?: string;
  ogType?: "article" | "website";
  jsonLd?: readonly JsonLdObject[];
  /** Site-relative path of a 1200x630 social image. Defaults to the brand card. */
  image?: string;
  imageAlt?: string;
  /** Keep the page out of search indexes (account, login, admin). */
  noindex?: boolean;
  /** ISO dates for article pages. */
  publishedTime?: string;
  modifiedTime?: string;
};

export type BreadcrumbTrailItem = {
  name: string;
  path: string;
};

export type FaqEntry = {
  question: string;
  answer: string;
};

type CollectionItem = {
  title: string;
  description: string;
  path: string;
};

const markdownContentType = "text/markdown";
const machineReadableRoutePattern = /\.(?:json|md|txt)$/u;

export const defaultSocialImagePath = "/logo/og_image.png";
export const organizationId = getCanonicalSiteUrl("/#organization");
export const npmPackageUrl = "https://www.npmjs.com/package/anuime";

export function getPageTitle(title: string): string {
  const trimmedTitle = title.trim();

  if (!trimmedTitle || trimmedTitle === siteConfig.name) {
    return siteConfig.name;
  }

  // Titles that already carry the brand stay as written ("AnUIme vs shadcn/ui").
  if (trimmedTitle.includes(siteConfig.name)) {
    return trimmedTitle;
  }

  return `${trimmedTitle} | ${siteConfig.name}`;
}

export function getSeoHead({
  title,
  description,
  path,
  markdownPath,
  ogType = "website",
  jsonLd = [],
  image = defaultSocialImagePath,
  imageAlt,
  noindex = false,
  publishedTime,
  modifiedTime,
}: SeoHeadOptions): SeoHead {
  const pageTitle = getPageTitle(title);
  const pageDescription = description.trim() || siteConfig.description;
  const canonicalUrl = getCanonicalSiteUrl(path);
  const socialImageUrl = getCanonicalSiteUrl(image);
  const socialImageAlt = imageAlt ?? `${siteConfig.name} logo`;

  return {
    meta: [
      { title: pageTitle },
      { name: "description", content: pageDescription },
      ...(noindex ? [{ name: "robots", content: "noindex, nofollow" }] : []),
      ...(publishedTime ? [{ property: "article:published_time", content: publishedTime }] : []),
      ...(modifiedTime ? [{ property: "article:modified_time", content: modifiedTime }] : []),
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: pageDescription },
      { property: "og:site_name", content: siteConfig.name },
      { property: "og:type", content: ogType },
      { property: "og:url", content: canonicalUrl },
      { property: "og:image", content: socialImageUrl },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: socialImageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: pageTitle },
      { name: "twitter:description", content: pageDescription },
      { name: "twitter:image", content: socialImageUrl },
      { name: "twitter:image:alt", content: socialImageAlt },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl },
      ...(markdownPath
        ? [
            {
              rel: "alternate",
              type: markdownContentType,
              href: getCanonicalSiteUrl(markdownPath),
              title: `${pageTitle} as Markdown`,
            },
          ]
        : []),
    ],
    scripts: getJsonLdScripts(jsonLd),
  };
}

export function getJsonLdScripts(jsonLd: readonly JsonLdObject[]): HeadScript[] {
  return jsonLd.map((entry) => ({
    type: "application/ld+json",
    children: serializeJsonLd(entry),
  }));
}

export function getMarkdownAlternatePath(path: string): string {
  return getDocsMarkdownPath(path);
}

export function getWebSiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: getCanonicalSiteUrl("/"),
    description: siteConfig.description,
    publisher: getOrganizationJsonLd(),
  };
}

export function getTechArticleJsonLd({
  title,
  description,
  path,
  section,
}: {
  title: string;
  description: string;
  path: string;
  section?: string;
}): JsonLdObject {
  const canonicalUrl = getCanonicalSiteUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: title,
    name: title,
    description: description.trim() || siteConfig.description,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    ...(section ? { articleSection: section } : {}),
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: getCanonicalSiteUrl("/"),
    },
    publisher: getOrganizationJsonLd(),
  };
}

export function getCollectionPageJsonLd({
  title,
  description,
  path,
  items,
}: {
  title: string;
  description: string;
  path: string;
  items: readonly CollectionItem[];
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: description.trim() || siteConfig.description,
    url: getCanonicalSiteUrl(path),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: getCanonicalSiteUrl(item.path),
        item: {
          "@type": "CreativeWork",
          name: item.title,
          description: item.description,
          url: getCanonicalSiteUrl(item.path),
        },
      })),
    },
  };
}

export function getMarkdownHttpLinkHeader(pagePath: string): string {
  return formatHttpLinkHeader([
    {
      rel: "canonical",
      url: getCanonicalSiteUrl(pagePath),
    },
    {
      rel: "alternate",
      type: markdownContentType,
      url: getCanonicalSiteUrl(getMarkdownAlternatePath(pagePath)),
    },
  ]);
}

export function getLinkedHeaders(
  headers: Readonly<Record<string, string>>,
  linkHeader: string,
): Record<string, string> {
  return {
    ...headers,
    Link: linkHeader,
  };
}

export function shouldExcludeFromSitemap(path: string): boolean {
  const pathname = getPathname(path);

  return (
    machineReadableRoutePattern.test(pathname) ||
    isTrailingSlashDuplicate(pathname) ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/pages.json"
  );
}

function isTrailingSlashDuplicate(pathname: string): boolean {
  return pathname !== "/" && pathname.endsWith("/");
}

export const privateRobotsPaths = [
  "/account",
  "/admin",
  "/login",
  "/auth/",
  "/oauth/",
  "/api/",
] as const;

export function getRobotsText(): string {
  return [
    "User-agent: *",
    "Allow: /",
    ...privateRobotsPaths.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${getCanonicalSiteUrl("/sitemap.xml")}`,
  ].join("\n");
}

export function getOrganizationJsonLd(): JsonLdObject {
  return {
    "@type": "Organization",
    "@id": organizationId,
    name: siteConfig.name,
    url: getCanonicalSiteUrl("/"),
    logo: getCanonicalSiteUrl("/logo/app_icon_1024.png"),
    description: siteConfig.description,
    sameAs: [siteConfig.repositoryUrl, npmPackageUrl],
  };
}

export function getSoftwareApplicationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    url: getCanonicalSiteUrl("/"),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any (React 19, Tailwind CSS 4)",
    description:
      "Open-source, shadcn-compatible React component library and design-system studio built around three original characters: Kira, Mochi and Atlas.",
    license: "https://opensource.org/licenses/MIT",
    downloadUrl: npmPackageUrl,
    codeRepository: siteConfig.repositoryUrl,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": organizationId },
  };
}

export function getBreadcrumbJsonLd(trail: readonly BreadcrumbTrailItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: getCanonicalSiteUrl(entry.path),
    })),
  };
}

export function getProductJsonLd({
  name,
  description,
  path,
  price,
  image,
}: {
  name: string;
  description: string;
  path: string;
  price: number;
  image?: string;
}): JsonLdObject {
  const url = getCanonicalSiteUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    url,
    ...(image ? { image: getCanonicalSiteUrl(image) } : {}),
    brand: { "@type": "Brand", name: siteConfig.name },
    offers: {
      "@type": "Offer",
      price: price.toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
      seller: { "@id": organizationId },
    },
  };
}

export function getArticleJsonLd({
  title,
  description,
  path,
  image,
  datePublished,
  dateModified,
  authorName,
  section,
}: {
  title: string;
  description: string;
  path: string;
  image: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  section: string;
}): JsonLdObject {
  const url = getCanonicalSiteUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    url,
    mainEntityOfPage: url,
    image: [getCanonicalSiteUrl(image)],
    datePublished,
    dateModified,
    articleSection: section,
    inLanguage: "en",
    author: { "@type": "Organization", name: authorName, url: getCanonicalSiteUrl("/about") },
    publisher: getOrganizationJsonLd(),
  };
}

export function getFaqJsonLd(entries: readonly FaqEntry[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}

const registryItemTypeNouns: Record<string, string> = {
  Components: "React Component",
  Blocks: "React Block",
  Utilities: "React Utility",
};

/**
 * Search-facing title and description for a registry item page. The visible H1 keeps the
 * catalog title; the head leads with the generic term and says what the item is.
 */
export function getRegistryItemSeo({
  title,
  description,
  sectionTitle,
  installCommand,
}: {
  title: string;
  description: string;
  sectionTitle: string;
  /** Left out for an item whose code isn't free. */
  installCommand: string | undefined;
}): { title: string; description: string } {
  const baseTitle = title.replace(/^AnUIme\s+/u, "").trim() || title;
  const noun = registryItemTypeNouns[sectionTitle] ?? "React Component";
  const seoTitle = `${baseTitle} ${noun}`;
  const sentence = description.trim().replace(/\.?$/u, ".");
  const themes = /kira|mochi|atlas/iu.test(sentence)
    ? " Accessible React + TypeScript source."
    : " React + TypeScript with Kira, Mochi and Atlas themes.";
  const suffix = installCommand ? `${themes} Install: ${installCommand}.` : "";
  const seoDescription = truncateAtWord(`${sentence}${suffix}`, 160);

  return { title: seoTitle, description: seoDescription };
}

function truncateAtWord(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  const clipped = value.slice(0, maxLength - 1);
  const lastSpace = clipped.lastIndexOf(" ");

  return `${clipped.slice(0, lastSpace > 0 ? lastSpace : clipped.length).replace(/[,.;:]$/u, "")}…`;
}

function formatHttpLinkHeader(
  links: readonly {
    rel: string;
    url: string;
    type?: string;
  }[],
): string {
  return links
    .map((link) => {
      const params = [`rel="${quoteHttpHeaderValue(link.rel)}"`];

      if (link.type) {
        params.push(`type="${quoteHttpHeaderValue(link.type)}"`);
      }

      return `<${link.url}>; ${params.join("; ")}`;
    })
    .join(", ");
}

function quoteHttpHeaderValue(value: string): string {
  return value.replace(/["\\]/gu, "\\$&");
}

function serializeJsonLd(jsonLd: JsonLdObject): string {
  return JSON.stringify(jsonLd).replace(/</gu, "\\u003c");
}

function getPathname(path: string): string {
  const pathWithoutQuery = path.split(/[?#]/u)[0] ?? "/";

  if (pathWithoutQuery.startsWith("http://") || pathWithoutQuery.startsWith("https://")) {
    return new URL(pathWithoutQuery).pathname || "/";
  }

  const normalizedPath = pathWithoutQuery.startsWith("/")
    ? pathWithoutQuery
    : `/${pathWithoutQuery}`;

  return normalizedPath || "/";
}
