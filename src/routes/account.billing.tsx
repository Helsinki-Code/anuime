import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/account/billing")({
  component: Page,
  head: () => ({
    meta: [{ title: "AnUIme · billing" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
function Page() {
  return <Shop page="billing" />;
}
