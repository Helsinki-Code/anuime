import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/account/")({
  component: Page,
  head: () => ({
    meta: [{ title: "AnUIme · account" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
function Page() {
  return <Shop page="account" />;
}
