import { createFileRoute } from "@tanstack/react-router";

import { getArticleMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/guides/{$slug}.md")({
  server: {
    handlers: {
      GET: ({ params }) => getArticleMarkdownResponse("guides", params.slug),
    },
  },
});
