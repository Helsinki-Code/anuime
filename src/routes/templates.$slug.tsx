import { createFileRoute, notFound } from "@tanstack/react-router";

import { products } from "@/shop/catalog";
import { Shop } from "@/shop/Shop";

import { getMarketingPageSeo, isTemplateSlug } from "../lib/marketing-pages";
import { getBreadcrumbJsonLd, getProductJsonLd, getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/templates/$slug")({
  loader: ({ params }) => {
    if (!isTemplateSlug(params.slug)) {
      throw notFound();
    }

    return { slug: params.slug };
  },
  component: Page,
  head: ({ params }) => {
    if (!isTemplateSlug(params.slug)) {
      return { meta: [{ title: "Template not found | AnUIme" }] };
    }

    const page = getMarketingPageSeo(`/templates/${params.slug}`);
    const product = products[params.slug];

    return getSeoHead({
      ...page,
      jsonLd: [
        getProductJsonLd({
          name: `${product.name} template (${params.slug})`,
          description: page.description,
          path: page.path,
          price: product.price,
          image: page.image,
        }),
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Templates", path: "/templates" },
          { name: product.name, path: page.path },
        ]),
      ],
    });
  },
});

function Page() {
  return <Shop page="templates" slug={Route.useParams().slug} />;
}
