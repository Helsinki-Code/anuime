import { createFileRoute, notFound } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";

import {
  getMarketingPageLabel,
  getMarketingPageSeo,
  isProCollection,
} from "../lib/marketing-pages";
import { getBreadcrumbJsonLd, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/pro/$collection")({
  loader: ({ params }) => {
    if (!isProCollection(params.collection)) {
      throw notFound();
    }

    return { collection: params.collection };
  },
  component: Page,
  head: ({ params }) => {
    if (!isProCollection(params.collection)) {
      return { meta: [{ title: "Collection not found | AnUIme" }] };
    }

    const page = getMarketingPageSeo(`/pro/${params.collection}`);

    return getSeoHead({
      ...page,
      jsonLd: [
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Pro", path: "/pro" },
          { name: getMarketingPageLabel(page.path), path: page.path },
        ]),
      ],
    });
  },
});

function Page() {
  return <Shop page="pro" slug={Route.useParams().collection} />;
}
