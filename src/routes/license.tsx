import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/license")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · license" }] }),
});
function Page() {
  return <Shop page="license" />;
}
