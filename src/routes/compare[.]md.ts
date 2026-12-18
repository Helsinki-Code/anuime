import { createFileRoute } from "@tanstack/react-router";

import { getArticleIndexMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/compare.md")({
  server: {
    handlers: {
      GET: () => getArticleIndexMarkdownResponse("compare"),
    },
  },
});
