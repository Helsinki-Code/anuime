import type * as React from "react";

import { slugifyHeading } from "../../lib/articles/core";

/** In-article images are authored at 1600x900; the featured image is 1200x630. */
const contentImageWidth = 1600;
const contentImageHeight = 900;

function getTextContent(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(getTextContent).join("");
  }

  if (node && typeof node === "object" && "props" in node) {
    return getTextContent((node.props as { children?: React.ReactNode }).children);
  }

  return "";
}

export function ArticleFigure({ src, alt, title }: React.ComponentProps<"img">) {
  return (
    <span className="not-prose my-8 block">
      <img
        src={src}
        alt={alt ?? ""}
        width={contentImageWidth}
        height={contentImageHeight}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full rounded-2xl border bg-muted/30 shadow-sm"
      />
      {title ? (
        <span className="mt-3 block text-center text-sm leading-6 text-muted-foreground">
          {title}
        </span>
      ) : null}
    </span>
  );
}

export function ArticleHeading2({ children, ...props }: React.ComponentProps<"h2">) {
  const id = slugifyHeading(getTextContent(children));

  return (
    <h2 {...props} id={id} className="scroll-mt-24">
      {children}
    </h2>
  );
}

export function ArticleHeading3({ children, ...props }: React.ComponentProps<"h3">) {
  const id = slugifyHeading(getTextContent(children));

  return (
    <h3 {...props} id={id} className="scroll-mt-24">
      {children}
    </h3>
  );
}
