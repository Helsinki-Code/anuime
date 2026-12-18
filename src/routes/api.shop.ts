import { createFileRoute } from "@tanstack/react-router";

import { shop } from "@/shop/shop.server";
export const Route = createFileRoute("/api/shop")({
  server: { handlers: { POST: ({ request }) => shop(request, "account") } },
});
