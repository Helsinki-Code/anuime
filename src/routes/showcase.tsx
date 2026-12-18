import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/showcase")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · showcase" }] }),
});
function Page() {
  return <Shop page="showcase" />;
}
