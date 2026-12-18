import { createFileRoute } from "@tanstack/react-router";

import { OverviewPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/")({
  component: OverviewPage,
  head: () => ({
    meta: [{ title: "Account · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
