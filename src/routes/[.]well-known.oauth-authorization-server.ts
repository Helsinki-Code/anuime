import { createFileRoute } from "@tanstack/react-router";

import { authorizationServer, preflight } from "../account/oauth.server";

export const Route = createFileRoute("/.well-known/oauth-authorization-server")({
  server: { handlers: { GET: ({ request }) => authorizationServer(request), OPTIONS: preflight } },
});
