import { createFileRoute } from "@tanstack/react-router";

import { preflight, token } from "../account/oauth.server";

export const Route = createFileRoute("/oauth/token")({
  server: { handlers: { POST: ({ request }) => token(request), OPTIONS: preflight } },
});
