import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/templates/")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · templates" }] }),
});
function Page() {
  return <Shop page="templates" />;
}
