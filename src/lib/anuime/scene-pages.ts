import type { SceneDocumentV1, SceneLayoutNode, ScenePage } from "./scenes";
import { sceneLimits } from "./scenes";

/** The document's own sections are the home page; additional pages live in `pages`. */
export const homePageId = "home";

export interface ScenePageSummary {
  id: string;
  name: string;
  slug: string;
}

export function listPages(scene: SceneDocumentV1): ScenePageSummary[] {
  return [
    { id: homePageId, name: "Home", slug: "" },
    ...(scene.pages ?? []).map(({ id, name, slug }) => ({ id, name, slug })),
  ];
}

export function pageSections(scene: SceneDocumentV1, pageId: string): SceneLayoutNode[] {
  if (pageId === homePageId) return scene.sections;
  return scene.pages?.find((page) => page.id === pageId)?.sections ?? scene.sections;
}

/**
 * Presents one page as a standalone document, so the existing editor, preview and validation
 * operate on it unchanged. Other pages are kept so IDs stay unique across the project.
 */
export function viewPage(scene: SceneDocumentV1, pageId: string): SceneDocumentV1 {
  if (pageId === homePageId || !scene.pages?.some((page) => page.id === pageId)) return scene;
  return {
    ...scene,
    sections: pageSections(scene, pageId),
    pages: scene.pages.map((page) =>
      page.id === pageId ? { ...page, sections: scene.sections } : page,
    ),
  };
}

/** Inverse of viewPage: the page swap is symmetric, so applying it again restores the layout. */
export function commitPage(view: SceneDocumentV1, pageId: string): SceneDocumentV1 {
  return viewPage(view, pageId);
}

export function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "page"
  );
}

function uniqueSlug(scene: SceneDocumentV1, name: string, ignore?: string) {
  const taken = new Set((scene.pages ?? []).filter((p) => p.id !== ignore).map((p) => p.slug));
  const base = slugify(name);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base.slice(0, 36)}-${n}`;
  return slug;
}

export function addPage(
  scene: SceneDocumentV1,
  name: string,
  nextId: () => string,
): { scene: SceneDocumentV1; page: ScenePage } | null {
  const pages = scene.pages ?? [];
  if (pages.length >= sceneLimits.pages) return null;
  const label = name.trim().slice(0, 60) || `Page ${pages.length + 2}`;
  const page: ScenePage = {
    id: nextId(),
    name: label,
    slug: uniqueSlug(scene, label),
    sections: [
      {
        id: nextId(),
        kind: "section",
        label: label,
        layout: { kind: "stack", gap: "medium", columns: { mobile: 1, tablet: 1, desktop: 1 } },
        children: [],
      },
    ],
  };
  return { scene: { ...scene, pages: [...pages, page] }, page };
}

export function renamePage(scene: SceneDocumentV1, pageId: string, name: string): SceneDocumentV1 {
  const label = name.trim().slice(0, 60);
  if (!label || pageId === homePageId) return scene;
  return {
    ...scene,
    pages: scene.pages?.map((page) =>
      page.id === pageId ? { ...page, name: label, slug: uniqueSlug(scene, label, pageId) } : page,
    ),
  };
}

export function removePage(scene: SceneDocumentV1, pageId: string): SceneDocumentV1 {
  if (pageId === homePageId || !scene.pages) return scene;
  const pages = scene.pages.filter((page) => page.id !== pageId);
  if (pages.length) return { ...scene, pages };
  const { pages: _removed, ...rest } = scene;
  void _removed;
  return rest;
}

export function movePage(scene: SceneDocumentV1, pageId: string, offset: -1 | 1): SceneDocumentV1 {
  const pages = [...(scene.pages ?? [])];
  const index = pages.findIndex((page) => page.id === pageId);
  const target = index + offset;
  if (index < 0 || target < 0 || target >= pages.length) return scene;
  [pages[index], pages[target]] = [pages[target], pages[index]];
  return { ...scene, pages };
}
