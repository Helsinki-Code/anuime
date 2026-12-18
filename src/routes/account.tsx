import { createFileRoute } from "@tanstack/react-router";

import { AccountLayout } from "@/components/account/shell";

export const Route = createFileRoute("/account")({
  component: AccountLayout,
  head: () => ({
    meta: [{ title: "Account · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
