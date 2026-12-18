import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/agency")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · agency" }] }),
});
function Page() {
  return <Shop page="agency" />;
}
