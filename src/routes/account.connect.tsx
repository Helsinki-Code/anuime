import { createFileRoute } from "@tanstack/react-router";

import { ConnectPage } from "@/components/account/pages";

export const Route = createFileRoute("/account/connect")({
  component: ConnectPage,
  head: () => ({
    meta: [{ title: "Connect the MCP · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
