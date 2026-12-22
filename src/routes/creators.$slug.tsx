import { createFileRoute, notFound } from "@tanstack/react-router";

import { CreatorCharacterPage } from "@/components/creators/character-page";
import { getCreatorCharacter } from "@/creators/public.functions";

import { getBreadcrumbJsonLd, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/creators/$slug")({
  loader: async ({ params }) => {
    const character = await getCreatorCharacter({ data: { slug: params.slug } });
    if (!character) throw notFound();
    return character;
  },
  head: ({ loaderData: character }) => {
    if (!character) return { meta: [{ title: "Character not found | AnUIme" }] };
    return getSeoHead({
      title: `${character.name} by ${character.creator} — AnUIme creator character`,
      description:
        character.page.tagline ||
        `${character.name}, an original anime character by ${character.creator}, with a component kit and a set of powers.`,
      path: `/creators/${character.slug}`,
      ...(character.page.hero?.startsWith("/")
        ? { image: character.page.hero, imageAlt: character.name }
        : {}),
      jsonLd: [
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creators", path: "/creators" },
          { name: character.name, path: `/creators/${character.slug}` },
        ]),
      ],
    });
  },
  component: Page,
});

function Page() {
  return <CreatorCharacterPage character={Route.useLoaderData()} />;
}
