import { createFileRoute } from "@tanstack/react-router";

import { getArticleMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/compare/{$slug}.md")({
  server: {
    handlers: {
      GET: ({ params }) => getArticleMarkdownResponse("compare", params.slug),
    },
  },
});
