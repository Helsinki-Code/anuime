import { createFileRoute } from "@tanstack/react-router";

import { preflight, revoke } from "../account/oauth.server";

export const Route = createFileRoute("/oauth/revoke")({
  server: { handlers: { POST: ({ request }) => revoke(request), OPTIONS: preflight } },
});
