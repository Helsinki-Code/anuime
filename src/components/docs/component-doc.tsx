import { IconAppWindow, IconCode, IconFiles, IconTerminal } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { registryNavigationItems } from "../../lib/registry/catalog-navigation";
import { characterItem } from "../../lib/registry/character-items";
import type { RegistryItemDetail } from "../../lib/registry/detail.server";
import { heldSentence } from "../../lib/registry/held-items";
import { relatedItems } from "../../lib/registry/related-items";
import { getRegistryItemRoutePath, getRegistrySectionForType } from "../../lib/registry/sections";
import { ComponentTriptych } from "../pages/component-triptych";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { CodeBlock } from "./code-block";
import { ComponentPlayground } from "./component-playground";
import { ComponentPreview } from "./component-preview";
import { DocsPageHeader } from "./docs-page-header";
import { InstallCommand } from "./install-command";
import { ManualInstallation } from "./manual-install";

type RegistryItemDocProps = {
  item: RegistryItemDetail;
};

export function RegistryItemDoc({ item }: RegistryItemDocProps) {
  const section = getRegistrySectionForType(item.type);
  const pagePath = getRegistryItemRoutePath(item);
  const notes = item.accessibility;
  const related = relatedItems(item, registryNavigationItems);

  return (
    <article className="flex min-w-0 flex-col gap-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/$section" params={{ section: section.id }} />}>
              {section.title}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{item.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <DocsPageHeader
        title={item.title}
        description={item.description}
        pagePath={pagePath}
        registryItemName={item.held ? undefined : item.name}
      />

      {/* A component made for one character has nothing to compare side by side. */}
      {characterItem(item.name) ? null : (
        <ComponentTriptych
          itemName={item.name}
          title={item.title}
          wide={item.type === "registry:block"}
        />
      )}

      {item.held ? (
        <p className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
          <strong className="rounded-full border px-2.5 py-1 text-xs">{item.held}</strong>
          <span className="text-muted-foreground">{heldSentence(item.held)}</span>
        </p>
      ) : null}

      {item.held && item.hasPreview ? (
        <ComponentPreview preview={item.preview ?? null} itemName={item.name} />
      ) : null}

      {!item.held && item.hasPreview ? (
        <Tabs key={`${item.name}:preview`} defaultValue="preview" className="gap-4">
          <TabsList variant="line">
            <TabsTrigger value="preview">
              <IconAppWindow data-icon="inline-start" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code">
              <IconCode data-icon="inline-start" />
              Code
            </TabsTrigger>
          </TabsList>
          <TabsContent value="preview">
            <ComponentPreview preview={item.preview ?? null} itemName={item.name} />
          </TabsContent>
          <TabsContent value="code">
            {item.previewSourceFile.source ? (
              <CodeBlock
                code={item.previewSourceFile.source}
                highlightedHtml={item.previewSourceFile.highlightedHtml}
              />
            ) : (
              <p className="text-sm text-muted-foreground">No preview source is available.</p>
            )}
          </TabsContent>
        </Tabs>
      ) : null}

      {characterItem(item.name) ? null : <ComponentPlayground itemName={item.name} />}

      {item.held ? null : (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Installation</h2>
          <Tabs key={`${item.name}:installation`} defaultValue="cli" className="gap-4">
            <TabsList variant="line">
              <TabsTrigger value="cli">
                <IconTerminal data-icon="inline-start" />
                CLI
              </TabsTrigger>
              <TabsTrigger value="manual">
                <IconFiles data-icon="inline-start" />
                Manual
              </TabsTrigger>
            </TabsList>
            <TabsContent value="cli">
              <InstallCommand item={{ name: item.name }} />
            </TabsContent>
            <TabsContent value="manual">
              <ManualInstallation
                item={{
                  dependencies: item.dependencies,
                  devDependencies: item.devDependencies,
                  sourceFiles: item.sourceFiles,
                }}
              />
            </TabsContent>
          </Tabs>
        </section>
      )}

      {item.usage ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Usage</h2>
          {item.usage}
        </section>
      ) : null}

      {item.sourceFiles.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Source</h2>
          {item.sourceFiles.map((file) => (
            <details key={file.path} className="rounded-xl border">
              <summary className="cursor-pointer px-4 py-3 font-mono text-sm">{file.path}</summary>
              <CodeBlock code={file.source} highlightedHtml={file.highlightedHtml} />
            </details>
          ))}
        </section>
      ) : null}

      {notes.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Accessibility</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-muted-foreground">
            {notes.map((note) => (
              <li key={note.id}>{note.text}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Related components</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((other) => (
              <li key={other.name}>
                <a
                  href={getRegistryItemRoutePath(other)}
                  className="block rounded-xl border px-4 py-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="font-medium">{other.title}</span>
                  <span className="block font-mono text-xs text-muted-foreground">
                    {other.name}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
