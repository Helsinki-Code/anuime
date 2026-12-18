import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/account/")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · account" }] }),
});
function Page() {
  return <Shop page="account" />;
}
