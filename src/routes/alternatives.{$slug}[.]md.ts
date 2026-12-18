import { createFileRoute } from "@tanstack/react-router";

import { getArticleMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/alternatives/{$slug}.md")({
  server: {
    handlers: {
      GET: ({ params }) => getArticleMarkdownResponse("alternatives", params.slug),
    },
  },
});
