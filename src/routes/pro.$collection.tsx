import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";
export const Route = createFileRoute("/pro/$collection")({
  component: Page,
  head: () => ({ meta: [{ title: "AnUIme · pro" }] }),
});
function Page() {
  return <Shop page="pro" slug={Route.useParams().collection} />;
}
