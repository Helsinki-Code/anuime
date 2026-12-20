import { createFileRoute } from "@tanstack/react-router";

import { creators } from "../creators/creators.server";

export const Route = createFileRoute("/api/creators")({
  server: { handlers: { POST: ({ request }) => creators(request) } },
});
