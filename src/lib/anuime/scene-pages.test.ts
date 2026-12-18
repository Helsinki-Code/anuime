import { describe, expect, it } from "vitest";

import { createSceneComponent, createStarterScene, sceneCatalog } from "./scene-catalog";
import { editScene } from "./scene-editor";
import {
  addPage,
  commitPage,
  homePageId,
  listPages,
  movePage,
  removePage,
  renamePage,
  slugify,
  viewPage,
} from "./scene-pages";
import { sceneLimits, validateScene } from "./scenes";

let n = 0;
const nextId = () => `id-${++n}`;

describe("multi-page projects", () => {
  it("adds pages with unique slugs and keeps v1 files valid", () => {
    const base = createStarterScene("atlas", "project");
    expect(validateScene(base, sceneCatalog).valid).toBe(true);
    const one = addPage(base, "Pricing", nextId)!;
    const two = addPage(one.scene, "Pricing", nextId)!;
    expect(listPages(two.scene).map((p) => p.slug)).toEqual(["", "pricing", "pricing-2"]);
    expect(validateScene(two.scene, sceneCatalog).valid).toBe(true);
  });

  it("edits a page through a view and restores the project layout on commit", () => {
    const base = createStarterScene("kira", "project");
    const { scene, page } = addPage(base, "About", nextId)!;
    const view = viewPage(scene, page.id);
    expect(view.sections[0].id).toBe(page.sections[0].id);
    const edited = editScene(
      view,
      {
        type: "insert",
        target: { parentId: view.sections[0].id },
        index: 0,
        node: createSceneComponent("button", "about-cta"),
      },
      sceneCatalog,
    );
    expect(edited.changed).toBe(true);
    const project = commitPage(edited.document, page.id);
    expect(project.sections).toEqual(base.sections);
    expect(project.pages?.[0].sections[0].children.map((c) => c.id)).toEqual(["about-cta"]);
    expect(viewPage(project, homePageId)).toBe(project);
  });

  it("rejects duplicate node ids across pages and duplicate slugs", () => {
    const base = createStarterScene("mochi", "project");
    const { scene } = addPage(base, "Feed", nextId)!;
    scene.pages![0].sections[0].children.push(
      createSceneComponent("button", base.sections[0].children[0].id),
    );
    expect(validateScene(scene, sceneCatalog).errors.map((e) => e.code)).toContain("duplicate-id");
    const twin = structuredClone(addPage(base, "Feed", nextId)!.scene);
    twin.pages!.push({ ...twin.pages![0], id: "other", sections: [] });
    expect(validateScene(twin, sceneCatalog).errors.map((e) => e.code)).toContain("duplicate-slug");
  });

  it("renames, reorders and removes pages", () => {
    let scene = createStarterScene("kira", "project");
    scene = addPage(scene, "One", nextId)!.scene;
    scene = addPage(scene, "Two", nextId)!.scene;
    const [, one, two] = listPages(scene);
    scene = renamePage(scene, one.id, "First page!");
    expect(listPages(scene)[1].slug).toBe("first-page");
    scene = movePage(scene, two.id, -1);
    expect(listPages(scene).map((p) => p.id)).toEqual([homePageId, two.id, one.id]);
    scene = removePage(removePage(scene, one.id), two.id);
    expect(scene.pages).toBeUndefined();
  });

  it("limits the number of pages", () => {
    let scene = createStarterScene("atlas", "project");
    for (let i = 0; i < sceneLimits.pages; i++) scene = addPage(scene, `P${i}`, nextId)!.scene;
    expect(addPage(scene, "Too many", nextId)).toBeNull();
  });

  it("slugifies names safely", () => {
    expect(slugify("  Ünïcode & Friends  ")).toBe("unicode-friends");
    expect(slugify("!!!")).toBe("page");
  });
});

describe("resize spans", () => {
  it("sets, bounds and clears spans per breakpoint", () => {
    const scene = createStarterScene("kira", "span");
    const id = scene.sections[0].children[0].id;
    const set = editScene(
      scene,
      { type: "span", id, breakpoint: "desktop", span: 6 },
      sceneCatalog,
    );
    expect(set.document.sections[0].children[0].span).toEqual({ mobile: 1, tablet: 1, desktop: 6 });
    const tooWide = editScene(
      set.document,
      { type: "span", id, breakpoint: "mobile", span: 5 },
      sceneCatalog,
    );
    expect(tooWide.changed).toBe(false);
    const cleared = editScene(
      set.document,
      { type: "span", id, breakpoint: "desktop", span: null },
      sceneCatalog,
    );
    expect(cleared.document.sections[0].children[0].span).toBeUndefined();
  });
});
