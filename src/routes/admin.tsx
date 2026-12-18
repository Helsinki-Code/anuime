import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/admin")({
  component: Page,
  head: () => ({
    meta: [{ title: "AnUIme · admin" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
function Page() {
  return <Shop page="admin" />;
}
