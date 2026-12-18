import { createFileRoute } from "@tanstack/react-router";

import { shop } from "@/shop/shop.server";
export const Route = createFileRoute("/api/premium/pro")({
  server: { handlers: { GET: ({ request }) => shop(request, "registry") } },
});
