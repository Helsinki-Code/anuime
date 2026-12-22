import { createFileRoute } from "@tanstack/react-router";

import { CreatorsOffer } from "@/components/creators/offer";
import { getFoundingSpots, getLiveCreatorCharacters } from "@/creators/public.functions";

import { getBreadcrumbJsonLd, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/creators/")({
  loader: async () => {
    const [characters, foundingLeft] = await Promise.all([
      getLiveCreatorCharacters(),
      getFoundingSpots(),
    ]);
    return { characters, foundingLeft };
  },
  head: () =>
    getSeoHead({
      title: "Create and sell your own anime character — AnUIme creators",
      description:
        "Pay $999 once and AnUIme designs, draws and builds your own anime character with a component kit and page. Set your price and keep 80% of every sale.",
      path: "/creators",
      jsonLd: [
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creators", path: "/creators" },
        ]),
      ],
    }),
  component: Page,
});

function Page() {
  const { characters, foundingLeft } = Route.useLoaderData();
  return <CreatorsOffer characters={characters} foundingLeft={foundingLeft} />;
}
