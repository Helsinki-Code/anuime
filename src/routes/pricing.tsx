import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/pricing")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · pricing" }] }),
});
function Page() {
  return <Shop page="pricing" />;
}
