import { toPng } from "html-to-image";
import type { ComponentType } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { CharacterThemeSurface, ExpressiveMomentRow } from "@/components/anuime-v2/system-preview";
import { SiteLogo } from "@/components/docs/site-logo";
import { LiveControls } from "@/components/live-controls";
import { AnuimeButton as Button } from "@/components/ui/anuime-button";
import { AnuimeInput as Input } from "@/components/ui/anuime-input";
import { AnuimeSelect as Select } from "@/components/ui/anuime-select";
import { ExperienceControls } from "@/components/worlds/experience-provider";
import { WorldStage } from "@/components/worlds/world-stage";
import { characterCutout } from "@/lib/anuime/concept-art";
import { createAnuimeRecipe } from "@/lib/anuime/recipe";
import {
  studioSceneCatalog,
  createSceneComponent,
  createStarterScene,
  supportsCharacter,
} from "@/lib/anuime/scene-catalog";
import {
  editScene,
  recordScene,
  redoScene,
  shouldHandleSceneUndo,
  undoScene,
} from "@/lib/anuime/scene-editor";
import type { SceneEdit, SceneHistory } from "@/lib/anuime/scene-editor";
import { exportSceneSource } from "@/lib/anuime/scene-export";
import {
  addPage,
  commitPage,
  homePageId,
  listPages,
  movePage,
  removePage,
  renamePage,
  viewPage,
} from "@/lib/anuime/scene-pages";
import {
  deleteLocalProject,
  listLocalProjects,
  readLocalProject,
  saveLocalProject,
} from "@/lib/anuime/scene-projects";
import type { LocalSceneProject } from "@/lib/anuime/scene-projects";
import {
  createSection,
  importScene,
  sceneFromLegacy,
  sceneLimits,
  validateScene,
} from "@/lib/anuime/scenes";
import type { SceneDocumentV1, SceneNode } from "@/lib/anuime/scenes";
import type { StudioDocument } from "@/lib/anuime/studio";
import { worldIds, worlds, isWorldId } from "@/lib/anuime/worlds";

import { CharacterDirector } from "./character-director";
import { ScenePreview } from "./scene-preview";

const newId = () => crypto.randomUUID();
function downloadSourceFile(scene: SceneDocumentV1, kind: "source" | "css" | "instructions") {
  const result = exportSceneSource(scene);
  const content =
    kind === "source"
      ? result.source
      : kind === "css"
        ? result.css
        : `${result.instructions}\n\n${result.installCommand}\n\nnpm install ${result.packages.join(" ")}\n`;
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = kind === "source" ? "Scene.tsx" : kind === "css" ? "scene.css" : "INSTALL.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadJson(scene: SceneDocumentV1) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(scene, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${scene.name.replace(/[^a-zA-Z0-9_-]/g, "-") || "scene"}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function downloadSceneImage(element: HTMLElement, scene: SceneDocumentV1) {
  if (document.fonts) await document.fonts.ready;
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: scene.lighting === "dark" ? "#0b0b14" : "#eaeef6",
  });
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${scene.name.replace(/[^a-zA-Z0-9_-]/g, "-") || "scene"}.png`;
  link.click();
}
function flatten(
  nodes: SceneNode[],
  parentId: string | null = null,
  slot?: string,
  depth = 0,
): {
  node: SceneNode;
  parentId: string | null;
  slot?: string;
  index: number;
  depth: number;
  count: number;
}[] {
  return nodes.flatMap((node, index) => [
    { node, parentId, slot, index, depth, count: nodes.length },
    ...(node.kind === "component"
      ? Object.entries(node.slots).flatMap(([key, children]) =>
          flatten(children, node.id, key, depth + 1),
        )
      : flatten(node.children, node.id, undefined, depth + 1)),
  ]);
}

export function SceneStudio({
  initial,
  initialScene,
  initialProjectId,
  legacyLink,
  onOpenLab,
  director: Director,
}: {
  initial: StudioDocument;
  initialScene?: SceneDocumentV1;
  /** Open this saved project once storage is ready (from /studio/projects). */
  initialProjectId?: string;
  legacyLink: boolean;
  onOpenLab: () => void;
  director?: ComponentType<{
    document: StudioDocument;
    apply: (recipe: StudioDocument["recipe"]) => void;
  }>;
}) {
  const [history, setHistory] = useState<SceneHistory>(() => {
    if (initialScene) return { past: [], present: initialScene, future: [] };
    const migrated = sceneFromLegacy(
      { recipe: initial.recipe, component: initial.componentId, state: initial.previewState },
      studioSceneCatalog,
      "unsaved-scene",
    );
    return {
      past: [],
      present:
        legacyLink && migrated.document
          ? migrated.document
          : createStarterScene(initial.recipe.colorSystem, "unsaved-scene"),
      future: [],
    };
  });

  const [welcome, start] = useState(!legacyLink && !initialScene);
  const [mode, changeMode] = useState("Design");
  const [viewport, setViewport] = useState(initial.viewport);
  const [zoom, magnify] = useState(1);
  const [replay, play] = useState(0);
  const [available, measure] = useState(0);
  const center = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = center.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) =>
      measure(Math.max(160, entry.contentRect.width - 36)),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [welcome]);
  const deviceWidth = { mobile: 390, tablet: 768, desktop: 1100 }[viewport];
  const fit = available ? Math.min(1, available / deviceWidth) : 1;
  const [filter, search] = useState("");
  const [ai, setAi] = useState(false);
  const [starter, chooseStarter] = useState(false);
  useEffect(() => {
    if (location.hash.startsWith("#scene=")) {
      try {
        const value = location.hash.slice(7);
        if (value.length > 24000) throw Error();
        const result = importScene(decodeURIComponent(value), studioSceneCatalog);
        if (!result.document) throw Error();
        const copy = { ...result.document, id: newId() };
        setHistory({ past: [], present: copy, future: [] });
        setSelected(copy.sections[0]?.id ?? null);
        start(false);
        setNotice("Opened a shared copy. Edit to save locally.");
      } catch {
        setNotice("The shared link is invalid. Your projects are safe.");
      }
    }
  }, []);
  /** The whole project, every page included. Saving, sharing and export use this. */
  const project = history.present;
  const [page, setPage] = useState(homePageId);
  const pages = listPages(project);
  const activePage = pages.some((p) => p.id === page) ? page : homePageId;
  /** The page being edited, presented as a standalone document for the editor. */
  const scene = useMemo(() => viewPage(project, activePage), [project, activePage]);
  const [selected, setSelected] = useState<string | null>(scene.sections[0]?.id ?? null);
  const [panel, setPanel] = useState("build");
  const [component, setComponent] = useState("button");
  const [notice, setNotice] = useState(
    legacyLink
      ? "Your existing recipe and component state have been preserved."
      : "Choose a world, edit a component, then try its interaction.",
  );
  const [projects, setProjects] = useState<LocalSceneProject[]>([]);
  const [recoveryDrafts, setRecoveryDrafts] = useState<Record<string, SceneDocumentV1>>({});
  const [saveState, setSaveState] = useState("Not saved yet");
  const [dirty, setDirty] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const revisions = useRef(new Map<string, number>());
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const previewRef = useRef<HTMLDivElement>(null);
  const currentId = useRef(scene.id);
  const rows = flatten(scene.sections);
  const selectedRow = rows.find((row) => row.node.id === selected);
  const node = selectedRow?.node;
  const parentNode = selectedRow?.parentId
    ? rows.find((row) => row.node.id === selectedRow.parentId)?.node
    : undefined;
  const parentGrid =
    parentNode &&
    parentNode.kind !== "component" &&
    parentNode.layout.kind === "grid" &&
    !selectedRow?.slot
      ? parentNode.layout.columns
      : undefined;
  const validation = validateScene(scene, studioSceneCatalog);

  const refreshProjects = useCallback(async () => {
    try {
      const result = await listLocalProjects(studioSceneCatalog);
      setProjects(result.projects);
      if (result.corruptIds.length)
        setNotice(
          `${result.corruptIds.length} saved projects could not be read. Their stored data has been preserved.`,
        );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Project storage is unavailable. Export JSON to preserve your work.",
      );
    }
  }, []);
  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);
  useEffect(() => {
    currentId.current = scene.id;
  }, [scene.id]);

  const commitProject = useCallback((next: SceneDocumentV1) => {
    const value = next.id === "unsaved-scene" ? { ...next, id: newId() } : next;
    setHistory((previous) => recordScene(previous, value));
    setDirty(true);
  }, []);
  /** Edits arrive for the visible page; map them back into the project before recording. */
  const commit = useCallback(
    (next: SceneDocumentV1) => commitProject(commitPage(next, activePage)),
    [commitProject, activePage],
  );
  const apply = (edit: SceneEdit) => {
    const result = editScene(scene, edit, studioSceneCatalog);
    if (result.changed) {
      commit(result.document);
      setNotice("Scene updated.");
    } else setNotice(result.errors.map((error) => error.message).join(" "));
  };
  const undo = useCallback(() => {
    setHistory(undoScene);
    setDirty(true);
  }, []);
  const redo = useCallback(() => {
    setHistory(redoScene);
    setDirty(true);
  }, []);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "z" ||
        !shouldHandleSceneUndo(event.target)
      )
        return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  useEffect(() => {
    if (!dirty || project.id === "unsaved-scene") return;
    setSaveState("Unsaved changes");
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        if (currentId.current === project.id) setSaveState("Saving…");
        const saved = await saveLocalProject(
          project,
          studioSceneCatalog,
          revisions.current.get(project.id) ?? 0,
        );
        revisions.current.set(saved.id, saved.revision);
        setRecoveryDrafts((previous) => {
          const next = { ...previous };
          delete next[saved.id];
          return next;
        });
        if (currentId.current === saved.id) setSaveState("Saved on this device");
        await refreshProjects();
      } catch (error) {
        setRecoveryDrafts((previous) => ({ ...previous, [project.id]: project }));
        if (currentId.current === project.id) {
          setSaveState("Not saved");
          setNotice(
            error instanceof Error ? error.message : "Save failed. Export your scene JSON.",
          );
        }
      }
    });
  }, [project, dirty, refreshProjects]);

  const openScene = (next: SceneDocumentV1, saved = false) => {
    start(false);
    changeMode("Design");
    setPanel("build");
    setHistory({ past: [], present: next, future: [] });
    setPage(homePageId);
    setSelected(next.sections[0]?.id ?? null);
    setDirty(!saved);
    setSaveState(saved ? "Saved on this device" : "Unsaved changes");
  };
  const loadProject = async (id: string) => {
    try {
      await saveQueue.current;
      const stored = await readLocalProject(id, studioSceneCatalog);
      revisions.current.set(id, stored.revision);
      openScene(stored.scene, true);
      setNotice(`Opened ${stored.name}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not open project.");
    }
  };
  const openedInitial = useRef(false);
  useEffect(() => {
    if (!initialProjectId || openedInitial.current) return;
    openedInitial.current = true;
    void loadProject(initialProjectId);
    // loadProject is stable for this purpose; run once per requested project.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProjectId]);
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > sceneLimits.bytes) {
      setNotice("Choose a scene JSON file smaller than 1 MB.");
      return;
    }
    try {
      const result = importScene(await file.text(), studioSceneCatalog);
      if (!result.document) {
        setNotice(result.errors.map((error) => error.message).join(" "));
        return;
      }
      openScene({ ...result.document, id: newId() });
      setNotice("Imported as a new local project.");
    } catch {
      setNotice("The file could not be read. Your current scene is unchanged.");
    }
  };
  const removeProject = async (stored: LocalSceneProject) => {
    try {
      await saveQueue.current;
      await deleteLocalProject(
        stored.id,
        studioSceneCatalog,
        revisions.current.get(stored.id) ?? stored.revision,
      );
      await refreshProjects();
      if (history.present.id === stored.id) {
        openScene({ ...history.present, id: "unsaved-scene" }, true);
        setSaveState("Not saved yet");
      }
      setNotice(`Deleted ${stored.name} from local storage.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete project.");
    }
  };
  const target = node && node.kind !== "component" ? node : scene.sections[0];
  return (
    <main className="scene-studio anuime-system anuime-system-kira" data-view={mode}>
      {welcome ? (
        <div className="studio-start">
          <header>
            <a href="/" aria-label="AnUIme home">
              <SiteLogo className="h-8 w-32" />
            </a>
            <span>Studio</span>
            <Button variant="secondary" onClick={onOpenLab}>
              Component lab
            </Button>
          </header>
          <section>
            <small>THE WORKSPACE / 01</small>
            <h1>What will you build?</h1>
            <div className="start-actions">
              <LiveControls>
                <Button
                  onClick={() => {
                    const blank = createStarterScene("kira", newId());
                    openScene({ ...blank, name: "Untitled", sections: [createSection(newId())] });
                  }}
                >
                  Start from scratch
                </Button>
                <Button variant="secondary" onClick={onOpenLab}>
                  Explore components
                </Button>
                <Button
                  variant="secondary"
                  aria-pressed={starter}
                  onClick={() => chooseStarter(!starter)}
                >
                  Customize a template
                </Button>
                {Director && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setAi(true);
                      start(false);
                      setPanel("inspect");
                    }}
                  >
                    Generate with AI
                  </Button>
                )}
              </LiveControls>
            </div>
            <h2>{starter ? "Choose a starting layout" : "Character starters"}</h2>
            <div className="starter-grid">
              {worldIds.map((id) => (
                <Button
                  key={id}
                  character={id}
                  className="starter-art"
                  data-world={id}
                  onClick={() => openScene(createStarterScene(id, newId()))}
                >
                  <img alt="" src={characterCutout(id)} />
                  <span>
                    {worlds[id].character}
                    <small>{worlds[id].flagship.name} ↗</small>
                  </span>
                </Button>
              ))}
            </div>
            {starter && <a href="/gallery">View all example layouts →</a>}
            <h2>Recent projects</h2>
            {!projects.length && <p>Projects you save on this device appear here.</p>}
            {projects.map((p) => (
              <Button key={p.id} variant="secondary" onClick={() => void loadProject(p.id)}>
                {p.name}
              </Button>
            ))}
            <p role="status">{notice}</p>
          </section>
        </div>
      ) : (
        <>
          <header className="scene-studio-bar">
            <div>
              <Button
                variant="secondary"
                onClick={() => {
                  start(true);
                  setAi(false);
                }}
              >
                ← Projects
              </Button>
              <label className="sr-only" htmlFor="scene-name">
                Project name
              </label>
              <input
                id="scene-name"
                value={scene.name}
                maxLength={120}
                onChange={(event) => commit({ ...scene, name: event.target.value })}
              />
            </div>
            <span role="status">{saveState}</span>
            {["Design", "Preview", "Code", "Motion", "Character", "Assets"].map((view) => (
              <Button
                key={view}
                aria-pressed={mode === view}
                variant="secondary"
                onClick={() => changeMode(view)}
              >
                {view}
              </Button>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                void (async () => {
                  try {
                    const link =
                      location.origin +
                      "/studio#scene=" +
                      encodeURIComponent(JSON.stringify(project));
                    if (link.length > 24000) {
                      setNotice("Use JSON export for projects this large.");
                      return;
                    }
                    await navigator.clipboard.writeText(link);
                    setNotice("Link copied. Anyone with it can read a copy of your scene.");
                  } catch {
                    setNotice("Copy failed. Use the JSON export.");
                  }
                })()
              }
            >
              Share
            </Button>
            <Button
              onClick={() => {
                setPanel("export");
                changeMode("Export");
              }}
            >
              Export
            </Button>
            <Button variant="secondary" onClick={undo} disabled={!history.past.length}>
              Undo
            </Button>
            <Button variant="secondary" onClick={redo} disabled={!history.future.length}>
              Redo
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                openScene({
                  ...structuredClone(project),
                  id: newId(),
                  name: `${project.name.slice(0, 110)} copy`,
                });
                setNotice("Created a separate project copy.");
              }}
            >
              Save a copy
            </Button>
            <Button variant="secondary" onClick={onOpenLab}>
              Component lab
            </Button>
          </header>
          <div className="scene-mobile-tabs" role="group" aria-label="Editor panels">
            {["build", "inspect", "export"].map((name) => (
              <Button
                variant="secondary"
                key={name}
                aria-pressed={panel === name}
                onClick={() => setPanel(name)}
              >
                {name}
              </Button>
            ))}
          </div>
          <div className="scene-studio-grid" data-panel={panel}>
            <aside className="scene-build-panel">
              <h2>Insert</h2>
              <Input
                label="Find a component"
                type="search"
                value={filter}
                onChange={(e) => {
                  const q = e.target.value;
                  search(q);
                  setComponent(
                    Object.keys(studioSceneCatalog).find(
                      (k) =>
                        supportsCharacter(k, scene.world) &&
                        studioSceneCatalog[k].title.toLowerCase().includes(q.toLowerCase()),
                    ) ?? "",
                  );
                }}
              />
              <Select
                label="Component"
                options={Object.entries(studioSceneCatalog)
                  .filter(
                    ([id, d]) =>
                      supportsCharacter(id, scene.world) &&
                      d.title.toLowerCase().includes(filter.toLowerCase()),
                  )
                  .map(([value, d]) => ({ value, label: d.title }))}
                value={component}
                onChange={(e) => setComponent(e.target.value)}
              />
              {!component && <p>No components found.</p>}
              <Button
                variant="secondary"
                disabled={!target || !component || !supportsCharacter(component, scene.world)}
                onClick={() => {
                  if (target)
                    apply({
                      type: "insert",
                      target: { parentId: target.id },
                      index: target.children.length,
                      node: createSceneComponent(component, newId()),
                    });
                }}
              >
                Add to {target?.label || "section"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const section = createSection(newId());
                  apply({
                    type: "insert",
                    target: { parentId: null },
                    index: scene.sections.length,
                    node: section,
                  });
                  setSelected(section.id);
                }}
              >
                Add section
              </Button>
              <h3>Pages</h3>
              <PagesPanel
                pages={pages}
                active={activePage}
                onOpen={(id) => {
                  setPage(id);
                  setSelected(null);
                }}
                onAdd={(name) => {
                  const added = addPage(project, name, newId);
                  if (!added) {
                    setNotice("A project can have at most 12 pages.");
                    return;
                  }
                  commitProject(added.scene);
                  setPage(added.page.id);
                  setSelected(added.page.sections[0]?.id ?? null);
                  setNotice(`Added ${added.page.name}.`);
                }}
                onRename={(id, name) => commitProject(renamePage(project, id, name))}
                onMove={(id, offset) => commitProject(movePage(project, id, offset))}
                onRemove={(id) => {
                  commitProject(removePage(project, id));
                  setPage(homePageId);
                  setNotice("Page removed. Undo restores it.");
                }}
              />
              <h3>Layers</h3>
              <ol className="scene-outline">
                {rows.map((row) => (
                  <li
                    key={row.node.id}
                    style={{ paddingLeft: row.depth * 10 }}
                    draggable
                    onDragStart={() => setDragged(row.node.id)}
                    onDragEnd={() => setDragged(null)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (dragged && dragged !== row.node.id)
                        apply({
                          type: "move",
                          id: dragged,
                          target: row.parentId
                            ? { parentId: row.parentId, slot: row.slot }
                            : { parentId: null },
                          index: row.index,
                        });
                      setDragged(null);
                    }}
                  >
                    <Button
                      variant="secondary"
                      aria-pressed={selected === row.node.id}
                      onClick={() => {
                        setSelected(row.node.id);
                        setPanel("inspect");
                      }}
                    >
                      {row.node.kind === "component"
                        ? studioSceneCatalog[row.node.component].title
                        : row.node.label || row.node.kind}
                    </Button>
                  </li>
                ))}
              </ol>
              {Object.values(recoveryDrafts).length > 0 && (
                <div role="status">
                  <h3>Unsaved recovery drafts</h3>
                  <p className="text-xs">
                    These edits could not be saved. Download them or reopen a copy before leaving.
                  </p>
                  {Object.values(recoveryDrafts).map((draft) => (
                    <div key={draft.id} className="scene-node-actions">
                      <Button variant="secondary" onClick={() => downloadJson(draft)}>
                        Download {draft.name}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => openScene({ ...draft, id: newId() })}
                      >
                        Open recovery copy
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <h3>Local projects</h3>
              <ul className="scene-project-list">
                {projects.map((saved) => (
                  <li key={saved.id}>
                    <Button variant="secondary" onClick={() => void loadProject(saved.id)}>
                      {saved.name}
                    </Button>
                    <Button
                      variant="secondary"
                      aria-label={`Delete ${saved.name}`}
                      onClick={() => void removeProject(saved)}
                    >
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            </aside>
            <section ref={center} className="scene-center" aria-label="Scene preview">
              <div className="scene-preview-toolbar">
                <div>
                  <Button
                    variant="secondary"
                    aria-label="Zoom out"
                    disabled={zoom <= 0.4}
                    onClick={() => magnify(Math.round((zoom - 0.1) * 10) / 10)}
                  >
                    −
                  </Button>
                  <Button variant="secondary" aria-label="Reset zoom" onClick={() => magnify(1)}>
                    Fit · {Math.round(zoom * fit * 100)}%
                  </Button>
                  <Button
                    variant="secondary"
                    aria-label="Zoom in"
                    disabled={zoom >= 1.5}
                    onClick={() => magnify(Math.round((zoom + 0.1) * 10) / 10)}
                  >
                    +
                  </Button>
                </div>
                <label>
                  Device
                  <select
                    value={viewport}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "mobile" || value === "tablet" || value === "desktop")
                        setViewport(value);
                    }}
                  >
                    <option value="mobile">Mobile</option>
                    <option value="tablet">Tablet</option>
                    <option value="desktop">Desktop</option>
                  </select>
                </label>
              </div>
              {mode === "Motion" ? (
                <CharacterThemeSurface
                  character={scene.world}
                  mode={scene.lighting}
                  className="p-5"
                >
                  <Button character={scene.world} onClick={() => play((v) => v + 1)}>
                    Replay moments
                  </Button>
                  <div
                    key={replay}
                    className="studio-moments"
                    data-motion={scene.recipe.motionLevel}
                  >
                    <ExpressiveMomentRow character={scene.world} />
                  </div>
                </CharacterThemeSurface>
              ) : mode === "Character" ? (
                <CharacterDirector
                  scene={scene}
                  onChange={(direction) => {
                    const { direction: _previous, ...rest } = scene;
                    commit(direction ? { ...rest, direction } : rest);
                  }}
                />
              ) : mode === "Code" ? (
                <CodeView scene={project} />
              ) : mode === "Assets" ? (
                <div className="studio-assets">
                  {worldIds.map((id) => (
                    <article key={id}>
                      <img alt={worlds[id].character} src={worlds[id].assets.fallback.src} />
                      <a download href={worlds[id].assets.fallback.src}>
                        Artwork ↓
                      </a>
                    </article>
                  ))}
                </div>
              ) : null}
              <div
                className="scene-preview-scroll"
                hidden={
                  mode === "Code" || mode === "Assets" || mode === "Motion" || mode === "Character"
                }
              >
                <div
                  className="scene-preview-device"
                  style={{ zoom: zoom * fit, width: deviceWidth }}
                >
                  <div ref={previewRef}>
                    <WorldStage
                      worldId={scene.world}
                      theme={scene.lighting}
                      className="scene-editor-world"
                    >
                      {mode === "Preview" && pages.length > 1 && (
                        <nav className="scene-page-nav" aria-label="Pages">
                          {pages.map((p) => (
                            <a
                              key={p.id}
                              href={`#/${p.slug}`}
                              aria-current={p.id === activePage ? "page" : undefined}
                              onClick={(event) => {
                                event.preventDefault();
                                setPage(p.id);
                              }}
                            >
                              {p.name}
                            </a>
                          ))}
                        </nav>
                      )}
                      <ScenePreview
                        scene={scene}
                        breakpoint={viewport}
                        onResize={
                          mode === "Design"
                            ? (id, breakpoint, span) => {
                                apply({ type: "span", id, breakpoint, span });
                                setNotice(`Width set to ${span} columns on ${breakpoint}.`);
                              }
                            : undefined
                        }
                        selected={mode === "Design" ? selected : null}
                        onSelect={
                          mode === "Design"
                            ? (id) => {
                                setSelected(id);
                                setPanel("inspect");
                              }
                            : undefined
                        }
                      />
                    </WorldStage>
                  </div>
                </div>
              </div>
              <p className="scene-editor-notice" role="status">
                {notice}
              </p>
            </section>
            <aside className="scene-inspect-panel">
              {ai && Director && (
                <Director
                  document={{ ...initial, recipe: scene.recipe }}
                  apply={(recipe) => commit({ ...scene, world: recipe.colorSystem, recipe })}
                />
              )}
              <h2>Character system</h2>
              <Select
                label="Motion"
                value={scene.recipe.motionLevel}
                options={["still", "calm", "expressive"].map((value) => ({ label: value, value }))}
                onChange={(e) => {
                  const level = e.target.value;
                  if (level === "still" || level === "calm" || level === "expressive")
                    commit({ ...scene, recipe: { ...scene.recipe, motionLevel: level } });
                }}
              />
              <label>
                Character
                <select
                  value={scene.world}
                  onChange={(event) => {
                    if (isWorldId(event.target.value))
                      commit({
                        ...scene,
                        world: event.target.value,
                        recipe: { ...createAnuimeRecipe(event.target.value), mode: scene.lighting },
                      });
                  }}
                >
                  {worldIds.map((id) => (
                    <option key={id} value={id}>
                      {worlds[id].character} · {worlds[id].name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Lighting
                <select
                  value={scene.lighting}
                  onChange={(event) => {
                    const lighting = event.target.value;
                    if (lighting === "light" || lighting === "dark")
                      commit({ ...scene, lighting, recipe: { ...scene.recipe, mode: lighting } });
                  }}
                >
                  <option value="dark">Night</option>
                  <option value="light">Day</option>
                </select>
              </label>
              <Button
                variant="secondary"
                onClick={() => openScene(createStarterScene(scene.world, newId()))}
              >
                New {worlds[scene.world].flagship.name} starter
              </Button>
              <h2>Inspector</h2>
              {node ? (
                <>
                  <p>
                    {node.kind === "component"
                      ? studioSceneCatalog[node.component].title
                      : node.label}
                  </p>
                  {node.kind === "component" ? (
                    <>
                      <label>
                        State
                        <select
                          value={node.state}
                          onChange={(event) =>
                            apply({ type: "state", id: node.id, state: event.target.value })
                          }
                        >
                          {studioSceneCatalog[node.component].states.map((state) => (
                            <option key={state}>{state}</option>
                          ))}
                        </select>
                      </label>
                      {Object.entries(studioSceneCatalog[node.component].props).map(
                        ([key, definition]) => {
                          const current = node.props[key];
                          const setProp = (value: string | number) =>
                            apply({
                              type: "props",
                              id: node.id,
                              props: { ...node.props, [key]: value },
                            });
                          if (definition.type === "enum")
                            return (
                              <Select
                                key={key}
                                label={definition.label}
                                options={definition.values.map((value) => ({
                                  value,
                                  label: value,
                                }))}
                                value={typeof current === "string" ? current : ""}
                                onChange={(event) => setProp(event.target.value)}
                              />
                            );
                          if (definition.type === "number")
                            return (
                              <Input
                                key={key}
                                type="number"
                                min={definition.min}
                                max={definition.max}
                                label={definition.label}
                                value={typeof current === "number" ? current : ""}
                                onChange={(event) => {
                                  if (
                                    event.target.validity.valid &&
                                    Number.isFinite(event.target.valueAsNumber)
                                  )
                                    setProp(event.target.valueAsNumber);
                                }}
                              />
                            );
                          return (
                            <Input
                              key={key}
                              label={definition.label}
                              value={typeof current === "string" ? current : ""}
                              maxLength={
                                definition.type === "string" ? definition.maxLength : undefined
                              }
                              onChange={(event) => setProp(event.target.value)}
                            />
                          );
                        },
                      )}
                      {!Object.keys(studioSceneCatalog[node.component].props).length && (
                        <p className="text-xs">
                          This component currently uses its sample-data preview. Editable data
                          adapters are still being added.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <label>
                        Layout
                        <select
                          value={node.layout.kind}
                          onChange={(event) => {
                            const kind = event.target.value;
                            if (kind !== "grid" && kind !== "stack") return;
                            const next = structuredClone(scene);
                            const match = flatten(next.sections).find(
                              (row) => row.node.id === node.id,
                            )?.node;
                            if (match && match.kind !== "component") {
                              match.layout.kind = kind;
                              match.layout.columns = {
                                mobile: 1,
                                tablet: kind === "grid" ? 2 : 1,
                                desktop: kind === "grid" ? 3 : 1,
                              };
                              if (match.kind !== "section") match.kind = kind;
                              commit(next);
                            }
                          }}
                        >
                          <option value="stack">Stack</option>
                          <option value="grid">Responsive grid</option>
                        </select>
                      </label>
                      {node.layout.kind === "grid" && (
                        <fieldset className="scene-breakpoints">
                          <legend>Columns per breakpoint</legend>
                          {(
                            [
                              ["mobile", "Mobile", 4],
                              ["tablet", "Tablet", 8],
                              ["desktop", "Desktop", 12],
                            ] as const
                          ).map(([bp, label, max]) => (
                            <label key={bp}>
                              {label}
                              <input
                                type="number"
                                min={1}
                                max={max}
                                value={node.layout.columns[bp]}
                                onChange={(event) => {
                                  const value = Math.round(Number(event.target.value));
                                  if (!Number.isFinite(value) || value < 1 || value > max) return;
                                  const next = structuredClone(scene);
                                  const match = flatten(next.sections).find(
                                    (row) => row.node.id === node.id,
                                  )?.node;
                                  if (match && match.kind !== "component") {
                                    match.layout.columns = { ...match.layout.columns, [bp]: value };
                                    commit(next);
                                  }
                                }}
                              />
                            </label>
                          ))}
                        </fieldset>
                      )}
                    </>
                  )}
                  {parentGrid && (
                    <fieldset className="scene-breakpoints">
                      <legend>Width on {viewport}</legend>
                      <label>
                        Columns spanned
                        <input
                          type="number"
                          min={1}
                          max={parentGrid[viewport]}
                          value={Math.min(node.span?.[viewport] ?? 1, parentGrid[viewport])}
                          onChange={(event) => {
                            const value = Math.round(Number(event.target.value));
                            if (value >= 1 && value <= parentGrid[viewport])
                              apply({
                                type: "span",
                                id: node.id,
                                breakpoint: viewport,
                                span: value,
                              });
                          }}
                        />
                      </label>
                      {node.span && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            apply({ type: "span", id: node.id, breakpoint: viewport, span: null })
                          }
                        >
                          Reset width
                        </Button>
                      )}
                      <p className="text-xs">
                        Or drag the handle on the canvas. Guides show the grid columns.
                      </p>
                    </fieldset>
                  )}
                  <div className="scene-node-actions">
                    <Button
                      variant="secondary"
                      onClick={() => apply({ type: "duplicate", id: node.id, nextId: newId })}
                    >
                      Duplicate
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        apply({ type: "remove", id: node.id });
                        setSelected(selectedRow?.parentId ?? null);
                      }}
                    >
                      Remove
                    </Button>
                    {selectedRow && (
                      <>
                        <Button
                          variant="secondary"
                          disabled={selectedRow.index === 0}
                          onClick={() =>
                            apply({
                              type: "move",
                              id: node.id,
                              target: selectedRow.parentId
                                ? { parentId: selectedRow.parentId, slot: selectedRow.slot }
                                : { parentId: null },
                              index: selectedRow.index - 1,
                            })
                          }
                        >
                          Move earlier
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={selectedRow.index === selectedRow.count - 1}
                          onClick={() =>
                            apply({
                              type: "move",
                              id: node.id,
                              target: selectedRow.parentId
                                ? { parentId: selectedRow.parentId, slot: selectedRow.slot }
                                : { parentId: null },
                              index: selectedRow.index + 1,
                            })
                          }
                        >
                          Move later
                        </Button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <p>Select a node in the outline.</p>
              )}
              <ExperienceControls />
            </aside>
            <section className="scene-export-panel">
              <h2>Export and validation</h2>
              <div className="scene-node-actions">
                {(["source", "css", "instructions"] as const).map((kind) => (
                  <Button
                    variant="secondary"
                    key={kind}
                    disabled={!validation.valid}
                    onClick={() => {
                      try {
                        downloadSourceFile(project, kind);
                      } catch (error) {
                        setNotice(error instanceof Error ? error.message : "Source export failed.");
                      }
                    }}
                  >
                    Download{" "}
                    {kind === "source"
                      ? "React source"
                      : kind === "css"
                        ? "CSS"
                        : "install instructions"}
                  </Button>
                ))}
              </div>
              <p>
                {validation.valid
                  ? "Scene structure is valid."
                  : validation.errors.map((error) => error.message).join(" ")}
              </p>
              <div className="scene-node-actions">
                <Button
                  variant="secondary"
                  disabled={!validation.valid}
                  onClick={() => downloadJson(project)}
                >
                  Download scene JSON
                </Button>
                <label className="scene-file-button">
                  Import scene JSON
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(event) => void importFile(event)}
                  />
                </label>
                <Button
                  variant="secondary"
                  disabled={!validation.valid || !previewRef.current}
                  onClick={() => {
                    if (!previewRef.current) return;
                    void downloadSceneImage(previewRef.current, scene).catch((error) => {
                      setNotice(
                        error instanceof Error
                          ? `Image export failed: ${error.message}`
                          : "Image export failed. Download the illustrated scene instead.",
                      );
                    });
                  }}
                >
                  Export image
                </Button>
              </div>
              <p className="text-xs">
                JSON preserves the complete composition. React export includes component usage,
                fonts, and styles. The world background and character artwork are not included yet.
              </p>
              <details>
                <summary>Scene JSON</summary>
                <pre>{JSON.stringify(project, null, 2)}</pre>
              </details>
            </section>
          </div>
        </>
      )}{" "}
    </main>
  );
}

function PagesPanel({
  pages,
  active,
  onOpen,
  onAdd,
  onRename,
  onMove,
  onRemove,
}: {
  pages: { id: string; name: string; slug: string }[];
  active: string;
  onOpen: (id: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const current = pages.find((p) => p.id === active);
  return (
    <div className="scene-pages">
      <ol>
        {pages.map((p, index) => (
          <li key={p.id}>
            <Button variant="secondary" aria-pressed={p.id === active} onClick={() => onOpen(p.id)}>
              {p.name}
              <small>/{p.slug}</small>
            </Button>
            {index > 0 && (
              <span className="scene-node-actions">
                <Button
                  variant="secondary"
                  aria-label={`Move ${p.name} up`}
                  disabled={index === 1}
                  onClick={() => onMove(p.id, -1)}
                >
                  ↑
                </Button>
                <Button
                  variant="secondary"
                  aria-label={`Move ${p.name} down`}
                  disabled={index === pages.length - 1}
                  onClick={() => onMove(p.id, 1)}
                >
                  ↓
                </Button>
                <Button
                  variant="secondary"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => onRemove(p.id)}
                >
                  Remove
                </Button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {current && current.id !== homePageId && (
        <label>
          Page name
          <input
            key={current.id}
            defaultValue={current.name}
            maxLength={60}
            onBlur={(event) => onRename(current.id, event.target.value)}
          />
        </label>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(name);
          setName("");
        }}
      >
        <label>
          New page
          <input
            value={name}
            maxLength={60}
            placeholder="Pricing"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <Button variant="secondary" type="submit" disabled={pages.length >= 12}>
          Add page
        </Button>
      </form>
    </div>
  );
}

function CodeView({ scene }: { scene: SceneDocumentV1 }) {
  let source: string;
  try {
    source = exportSceneSource(scene).source;
  } catch (e) {
    return <p role="alert">{e instanceof Error ? e.message : "Could not generate code."}</p>;
  }
  return <pre className="scene-code">{source}</pre>;
}
