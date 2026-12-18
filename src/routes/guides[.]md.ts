import { createFileRoute } from "@tanstack/react-router";

import { getArticleIndexMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/guides.md")({
  server: {
    handlers: {
      GET: () => getArticleIndexMarkdownResponse("guides"),
    },
  },
});
