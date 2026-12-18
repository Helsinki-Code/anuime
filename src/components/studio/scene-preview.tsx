import { createContext, useContext, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { lazy, Suspense, type ComponentType } from "react";

import { CharacterThemeSurface } from "@/components/anuime-v2/system-preview";
import type { CharacterId } from "@/lib/anuime/characters";
import { supportsCharacter } from "@/lib/anuime/scene-catalog";
import type {
  ResponsiveLayout,
  SceneBreakpoint,
  SceneDocumentV1,
  SceneNode,
} from "@/lib/anuime/scenes";
import { isRegistryComponentId } from "@/lib/anuime/studio";

import { AnuimeAlert } from "../../../registry/items/components/anuime-alert/anuime-alert";
import { AnuimeButton } from "../../../registry/items/components/anuime-button/anuime-button";
import { AnuimeCard } from "../../../registry/items/components/anuime-card/anuime-card";
import { AnuimeInput } from "../../../registry/items/components/anuime-input/anuime-input";
import { AnuimeProgress } from "../../../registry/items/components/anuime-progress/anuime-progress";
import {
  AnuimeHeading,
  AnuimeText,
} from "../../../registry/items/components/anuime-typography/anuime-typography";
import { ComponentPreview } from "./component-preview";

const previews = import.meta.glob<{ Preview: ComponentType<{ character: CharacterId }> }>([
  "../../../registry/items/components/anuime-{kira,mochi,atlas}-*/_preview.tsx",
  "../../../registry/items/lib/advanced/*/_preview.tsx",
  "../../../registry/items/blocks/*/_preview.tsx",
]);
const library = Object.fromEntries(
  Object.entries(previews).map(([path, load]) => {
    const key = path
      .split("/")
      .at(-2)
      ?.replace(/^anuime-/, "");
    return [key, lazy(async () => ({ default: (await load()).Preview }))];
  }),
);

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}
type Editing = {
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** Breakpoint being edited; resize handles change the span at this breakpoint. */
  breakpoint?: SceneBreakpoint;
  onResize?: (id: string, breakpoint: SceneBreakpoint, span: number) => void;
};
const Editor = createContext<Editing>({});
type Columns = ResponsiveLayout["columns"];
const breakpoints: SceneBreakpoint[] = ["mobile", "tablet", "desktop"];

/** Spans are clamped to the parent's columns, so a narrower breakpoint never overflows. */
export function spanStyle(node: SceneNode, parent: Columns | undefined): CSSProperties | undefined {
  if (!node.span || !parent) return undefined;
  const span = node.span;
  return Object.fromEntries(
    breakpoints.map((bp) => [`--scene-${bp}-span`, Math.max(1, Math.min(span[bp], parent[bp]))]),
  ) as CSSProperties;
}

function ResizeHandle({
  node,
  parent,
  breakpoint,
  onResize,
}: {
  node: SceneNode;
  parent: Columns;
  breakpoint: SceneBreakpoint;
  onResize: (id: string, breakpoint: SceneBreakpoint, span: number) => void;
}) {
  const columns = parent[breakpoint];
  const current = Math.min(node.span?.[breakpoint] ?? 1, columns);
  const [guide, setGuide] = useState<{ lines: number[]; span: number } | null>(null);
  const drag = useRef<{ startX: number; left: number; width: number; gap: number } | null>(null);
  const measure = (handle: HTMLElement) => {
    const item = handle.closest<HTMLElement>("[data-span-item]");
    const grid = item?.parentElement;
    if (!item || !grid) return null;
    const gridBox = grid.getBoundingClientRect();
    const gap = Number.parseFloat(getComputedStyle(grid).columnGap) || 0;
    const width = (gridBox.width - gap * (columns - 1)) / columns;
    return { grid: gridBox, item: item.getBoundingClientRect(), gap, width };
  };
  const spanAt = (clientX: number) => {
    const state = drag.current;
    if (!state) return current;
    const extent = clientX - state.left + state.gap;
    return Math.max(1, Math.min(columns, Math.round(extent / (state.width + state.gap))));
  };
  const begin = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    const box = measure(event.currentTarget);
    if (!box) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, left: box.item.left, width: box.width, gap: box.gap };
    const offset = box.item.left - box.grid.left;
    setGuide({
      // Column edges relative to the item, so guides align with the grid behind it.
      lines: Array.from(
        { length: columns + 1 },
        (_, i) => (i === 0 ? 0 : i * (box.width + box.gap) - box.gap) - offset,
      ),
      span: current,
    });
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const span = spanAt(event.clientX);
    setGuide((g) => (g ? { ...g, span } : g));
  };
  const end = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const span = spanAt(event.clientX);
    drag.current = null;
    setGuide(null);
    if (span !== current) onResize(node.id, breakpoint, span);
  };
  const key = (event: KeyboardEvent<HTMLButtonElement>) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const span = Math.max(1, Math.min(columns, current + delta));
    if (span !== current) onResize(node.id, breakpoint, span);
  };
  return (
    <>
      {guide && (
        <span className="scene-guides" aria-hidden="true">
          {guide.lines.map((x, i) => (
            <span
              key={i}
              className="scene-guide"
              style={{ left: x }}
              data-active={i === guide.span}
            />
          ))}
          <span className="scene-guide-label">
            {guide.span} / {columns} columns
          </span>
        </span>
      )}
      <button
        type="button"
        className="scene-resize-handle"
        aria-label={`Resize width, ${current} of ${columns} columns on ${breakpoint}. Use the arrow keys.`}
        title="Drag to resize"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => {
          drag.current = null;
          setGuide(null);
        }}
        onKeyDown={key}
      />
    </>
  );
}

function SceneNodeView(props: {
  node: SceneNode;
  scene: SceneDocumentV1;
  onAction: (label: string) => void;
  parent?: Columns;
}) {
  const { selected, onSelect, breakpoint, onResize } = useContext(Editor);
  const { node, parent } = props;
  const style = spanStyle(node, parent);
  const resizable =
    Boolean(onResize && breakpoint && parent) && parent![breakpoint ?? "desktop"] > 1;
  if (!onSelect || (node.kind !== "component" && !(resizable && selected === node.id)))
    return node.kind === "component" && style ? (
      <div data-span-item style={style}>
        <SceneNodeContent {...props} />
      </div>
    ) : (
      <SceneNodeContent {...props} spanned={style} />
    );
  return (
    <div
      className="canvas-node"
      data-span-item
      style={style}
      data-selected={selected === node.id}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onFocus={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      <SceneNodeContent {...props} />
      {resizable && selected === node.id && (
        <ResizeHandle node={node} parent={parent!} breakpoint={breakpoint!} onResize={onResize!} />
      )}
    </div>
  );
}
function SceneNodeContent({
  node,
  scene,
  onAction,
  spanned,
}: {
  node: SceneNode;
  scene: SceneDocumentV1;
  onAction: (label: string) => void;
  parent?: Columns;
  spanned?: CSSProperties;
}) {
  if (node.kind !== "component") {
    const style = {
      ...spanned,
      "--scene-mobile-columns": node.layout.columns.mobile,
      "--scene-tablet-columns": node.layout.columns.tablet,
      "--scene-desktop-columns": node.layout.columns.desktop,
      gap: { none: 0, small: 8, medium: 16, large: 28 }[node.layout.gap],
    } as CSSProperties;
    return (
      <section
        className="scene-layout"
        aria-label={node.label || "Scene section"}
        style={style}
        data-span-item={spanned ? "" : undefined}
      >
        {node.children.map((child) => (
          <SceneNodeView
            key={child.id}
            node={child}
            scene={scene}
            onAction={onAction}
            parent={node.layout.columns}
          />
        ))}
      </section>
    );
  }
  const recipe = scene.recipe;
  const children = (slot: string) =>
    (node.slots[slot] ?? []).map((child) => (
      <SceneNodeView key={child.id} node={child} scene={scene} onAction={onAction} />
    ));
  switch (node.component) {
    case "button":
      return (
        <AnuimeButton
          recipe={recipe}
          variant={node.state === "secondary" ? "secondary" : "primary"}
          disabled={node.state === "disabled" || node.state === "loading"}
          onClick={() => onAction(text(node.props.label))}
        >
          {node.state === "loading" ? "Working…" : text(node.props.label)}
        </AnuimeButton>
      );
    case "input":
      return (
        <AnuimeInput
          recipe={recipe}
          label={text(node.props.label)}
          placeholder={text(node.props.placeholder)}
          hint={text(node.props.hint)}
          disabled={node.state === "disabled"}
          error={node.state === "error" ? "Check this value and try again." : undefined}
        />
      );
    case "card":
      return (
        <AnuimeCard
          recipe={recipe}
          title={text(node.props.title)}
          description={text(node.props.description)}
          eyebrow={text(node.props.eyebrow)}
          action={<div className="flex flex-wrap gap-2">{children("action")}</div>}
        />
      );
    case "typography":
      return (
        <div>
          <AnuimeHeading recipe={recipe}>{text(node.props.title)}</AnuimeHeading>
          <AnuimeText recipe={recipe}>{text(node.props.text)}</AnuimeText>
        </div>
      );
    case "progress":
      return (
        <AnuimeProgress
          recipe={recipe}
          label={text(node.props.label)}
          value={typeof node.props.value === "number" ? node.props.value : undefined}
        />
      );
    case "alert":
      return (
        <AnuimeAlert
          recipe={recipe}
          title={text(node.props.title)}
          description={text(node.props.description)}
          tone={
            node.props.tone === "error" ||
            node.props.tone === "warning" ||
            node.props.tone === "success"
              ? node.props.tone
              : "info"
          }
        />
      );
    default:
      const Sample = library[node.component];
      if (!supportsCharacter(node.component, scene.world))
        return <p>Switch back to {node.component.split("-")[0]} to view this item.</p>;
      return isRegistryComponentId(node.component) ? (
        <ComponentPreview
          document={{
            recipe,
            componentId: node.component,
            previewState: node.state,
            viewport: "desktop",
            zoom: 1,
          }}
        />
      ) : Sample ? (
        <Suspense fallback={<p>Loading component…</p>}>
          <Sample character={scene.world} />
        </Suspense>
      ) : (
        <p>Unsupported component</p>
      );
  }
}
export function ScenePreview({
  scene,
  selected,
  onSelect,
  breakpoint,
  onResize,
}: { scene: SceneDocumentV1 } & Editing) {
  const [message, setMessage] = useState("");
  return (
    <Editor.Provider value={{ selected, onSelect, breakpoint, onResize }}>
      <CharacterThemeSurface
        character={scene.recipe.colorSystem}
        mode={scene.lighting}
        className="scene-preview-surface"
      >
        {scene.sections.map((section) => (
          <SceneNodeView
            key={section.id}
            node={section}
            scene={scene}
            onAction={(label) => setMessage(`${label} completed in the preview.`)}
          />
        ))}
        {scene.sections.length === 0 && <p>Add a section to start building.</p>}
        <p role="status" className="mt-4 text-sm">
          {message}
        </p>
      </CharacterThemeSurface>
    </Editor.Provider>
  );
}
