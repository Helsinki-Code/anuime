import { createFileRoute } from "@tanstack/react-router";

import { preflight, protectedResource } from "../account/oauth.server";

export const Route = createFileRoute("/.well-known/oauth-protected-resource")({
  server: { handlers: { GET: ({ request }) => protectedResource(request), OPTIONS: preflight } },
});
