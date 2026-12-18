import { createFileRoute } from "@tanstack/react-router";

import { TeamPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/team")({
  component: TeamPage,
  head: () => ({
    meta: [{ title: "Team · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
