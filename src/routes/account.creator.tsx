import { createFileRoute } from "@tanstack/react-router";

import { CreatorDashboardPage } from "@/components/creators/dashboard";

export const Route = createFileRoute("/account/creator")({
  component: CreatorDashboardPage,
  head: () => ({
    meta: [{ title: "Creator · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
