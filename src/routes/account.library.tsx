import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/account/library")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · library" }] }),
});
function Page() {
  return <Shop page="library" />;
}
