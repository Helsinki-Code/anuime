import { createFileRoute } from "@tanstack/react-router";

import { MascotsPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/mascots")({
  component: MascotsPage,
  head: () => ({
    meta: [{ title: "Mascots · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
