import { createFileRoute } from "@tanstack/react-router";

import { preflight, register } from "../account/oauth.server";

export const Route = createFileRoute("/oauth/register")({
  server: { handlers: { POST: ({ request }) => register(request), OPTIONS: preflight } },
});
