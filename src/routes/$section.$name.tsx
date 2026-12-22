import { createFileRoute, notFound } from "@tanstack/react-router";

import { RegistryItemDoc } from "@/components/docs/component-doc";
import { ContentSkeleton } from "@/components/docs/content-skeleton";
import { DocsLayout } from "@/components/docs/docs-layout";

import { registryNavigationItems } from "../lib/registry/catalog-navigation";
import { getRegistryItemDetail } from "../lib/registry/detail.functions";
import {
  getRegistryItemRoutePath,
  getRegistrySectionForType,
  getRegistrySectionItem,
  isRegistrySectionId,
} from "../lib/registry/sections";
import {
  getBreadcrumbJsonLd,
  getMarkdownAlternatePath,
  getRegistryItemSeo,
  getSeoHead,
  getTechArticleJsonLd,
} from "../lib/seo";
import { getCliAddCommand } from "../lib/site-config";

export const Route = createFileRoute("/$section/$name")({
  loader: async ({ params }) => {
    const sectionItem = getRegistrySectionItem(
      params.section,
      params.name,
      registryNavigationItems,
    );

    if (!sectionItem) {
      throw notFound();
    }

    const detail = await getRegistryItemDetail({
      data: {
        name: params.name,
      },
    });

    if (!detail?.item) {
      throw notFound();
    }

    return detail.item;
  },
  pendingComponent: RegistrySectionItemPendingRoute,
  head: ({ loaderData: item }) => {
    if (!item) {
      return getSeoHead({
        title: "Registry",
        description: "Installable shadcn-compatible registry items.",
        path: "/components",
      });
    }

    const section = getRegistrySectionForType(item.type);
    const path = getRegistryItemRoutePath(item);

    const seo = getRegistryItemSeo({
      title: item.title,
      description: item.description,
      sectionTitle: section.title,
      installCommand: item.held ? undefined : getCliAddCommand(item.name),
    });

    return getSeoHead({
      title: seo.title,
      description: seo.description,
      path,
      markdownPath: getMarkdownAlternatePath(path),
      ogType: "article",
      jsonLd: [
        getTechArticleJsonLd({
          title: seo.title,
          description: seo.description,
          path,
          section: section.title,
        }),
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: section.title, path: section.basePath },
          { name: item.title, path },
        ]),
      ],
    });
  },
  component: RegistrySectionItemRoute,
});

function RegistrySectionItemPendingRoute() {
  const { section } = Route.useParams();

  return (
    <ContentSkeleton
      section={isRegistrySectionId(section) ? section : "components"}
      variant="registry-item"
    />
  );
}

function RegistrySectionItemRoute() {
  const item = Route.useLoaderData();
  const section = getRegistrySectionForType(item.type);

  return (
    <DocsLayout section={section.id} wide={section.id === "components"}>
      <RegistryItemDoc item={item} />
    </DocsLayout>
  );
}
