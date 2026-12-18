import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/login")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · login" }] }),
});
function Page() {
  return <Shop page="login" />;
}
