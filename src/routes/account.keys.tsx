import { createFileRoute } from "@tanstack/react-router";

import { KeysPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/keys")({
  component: KeysPage,
  head: () => ({
    meta: [{ title: "API keys · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
