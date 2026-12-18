import { createFileRoute } from "@tanstack/react-router";

import { account } from "../account/account.server";

export const Route = createFileRoute("/api/account")({
  server: { handlers: { POST: ({ request }) => account(request) } },
});
