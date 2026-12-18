import { createFileRoute } from "@tanstack/react-router";

import { Shop } from "@/shop/Shop";

import { getMarketingPageLabel, getMarketingPageSeo } from "../lib/marketing-pages";
import { getBreadcrumbJsonLd, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/showcase")({
  component: Page,
  head: () => {
    const page = getMarketingPageSeo("/showcase");

    return getSeoHead({
      ...page,
      jsonLd: [
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: getMarketingPageLabel(page.path), path: page.path },
        ]),
      ],
    });
  },
});
function Page() {
  return <Shop page="showcase" />;
}
