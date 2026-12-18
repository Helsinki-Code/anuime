import { createFileRoute } from "@tanstack/react-router";

import { BillingPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/billing")({
  component: BillingPage,
  head: () => ({
    meta: [
      { title: "Credits and billing · AnUIme" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});
