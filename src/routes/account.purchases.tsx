import { createFileRoute } from "@tanstack/react-router";

import { PurchasesPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/purchases")({
  component: PurchasesPage,
  head: () => ({
    meta: [{ title: "Purchases · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
