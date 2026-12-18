import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/admin")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · admin" }] }),
});
function Page() {
  return <Shop page="admin" />;
}
