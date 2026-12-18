import { createFileRoute } from "@tanstack/react-router";

import { AuthCallbackPage } from "@/components/account/sign-in";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
  head: () => ({
    meta: [{ title: "Signing in · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
