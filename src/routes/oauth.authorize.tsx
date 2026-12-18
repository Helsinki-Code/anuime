import { createFileRoute } from "@tanstack/react-router";

import { ConsentPage } from "@/components/account/sign-in";

export const Route = createFileRoute("/oauth/authorize")({
  component: ConsentPage,
  head: () => ({
    meta: [{ title: "Connect an app · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
