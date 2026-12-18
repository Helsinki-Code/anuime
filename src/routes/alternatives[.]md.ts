import { createFileRoute } from "@tanstack/react-router";

import { getArticleIndexMarkdownResponse } from "../lib/articles/markdown.server";

export const Route = createFileRoute("/alternatives.md")({
  server: {
    handlers: {
      GET: () => getArticleIndexMarkdownResponse("alternatives"),
    },
  },
});
