import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/settings")({
  component: SettingsPage,
  head: () => ({
    meta: [{ title: "Settings · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
