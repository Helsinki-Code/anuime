import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/custom")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · custom" }] }),
});
function Page() {
  return <Shop page="custom" />;
}
