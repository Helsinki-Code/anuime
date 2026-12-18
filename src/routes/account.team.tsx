import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/account/team")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · team" }] }),
});
function Page() {
  return <Shop page="team" />;
}
