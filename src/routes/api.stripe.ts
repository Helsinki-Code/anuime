import { createFileRoute } from "@tanstack/react-router";

import { shop } from "@/shop/shop.server";
export const Route = createFileRoute("/api/stripe")({
  server: { handlers: { POST: ({ request }) => shop(request, "stripe") } },
});
