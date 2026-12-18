import { createFileRoute, redirect } from "@tanstack/react-router";

// Downloads moved to Purchases; API keys have their own page.
export const Route = createFileRoute("/account/library")({
  beforeLoad: () => {
    throw redirect({ to: "/account/purchases", statusCode: 301 });
  },
});
