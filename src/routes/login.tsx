import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/components/account/sign-in";

export const Route = createFileRoute("/login")({
  component: SignInPage,
  head: () => ({
    meta: [{ title: "Sign in · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
