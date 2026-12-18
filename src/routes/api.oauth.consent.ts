import { createFileRoute } from "@tanstack/react-router";

import { consent } from "../account/oauth.server";

export const Route = createFileRoute("/api/oauth/consent")({
  server: { handlers: { POST: ({ request }) => consent(request) } },
});
