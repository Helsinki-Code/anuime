import { Component, lazy, Suspense, useCallback, useState, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { defaultCharacterSlot, type ScreenRect } from "@/lib/anuime/character-framing";
import { worlds, worldCssVariables, getCharacterAsset } from "@/lib/anuime/worlds";
import type { WorldId, WorldTheme, CharacterCue } from "@/lib/anuime/worlds";

import { useExperience } from "./experience-provider";
import type { StageLayout } from "./world-canvas";

const WorldCanvas = lazy(() => import("./world-canvas"));

/** Below this stage width the mobile composition and the lighter model are used. */
export const compactStageWidth = 760;

class GraphicsBoundary extends Component<
  { children: ReactNode; onFailure: (reason: string) => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onFailure(error instanceof Error ? error.message : "graphics-error");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function sameLayout(a: StageLayout | null, b: StageLayout) {
  if (!a) return false;
  return (
    a.compact === b.compact &&
    a.canvas.width === b.canvas.width &&
    a.canvas.height === b.canvas.height &&
    a.slot.left === b.slot.left &&
    a.slot.top === b.slot.top &&
    a.slot.width === b.slot.width &&
    a.slot.height === b.slot.height
  );
}

/**
 * Measure the stage and its `[data-character-slot]` element. The slot is the space the page
 * leaves for the character once navigation, controls, subtitles and safe areas are placed.
 */
function useStageLayout(stage: React.RefObject<HTMLElement | null>, layoutKey?: string) {
  const [layout, setLayout] = useState<StageLayout | null>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const width = Math.round(bounds.width);
      const height = Math.round(bounds.height);
      if (width < 2 || height < 2) return;
      const canvas = { width, height };
      const slotElement = element.querySelector<HTMLElement>("[data-character-slot]");
      let slot: ScreenRect = defaultCharacterSlot(canvas);
      if (slotElement) {
        const rect = slotElement.getBoundingClientRect();
        if (rect.width > 1 && rect.height > 1) {
          slot = {
            left: Math.round(rect.left - bounds.left),
            top: Math.round(rect.top - bounds.top),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
        }
      }
      const next = { canvas, slot, compact: width < compactStageWidth };
      setLayout((previous) => (sameLayout(previous, next) ? previous : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const slotElement = element.querySelector<HTMLElement>("[data-character-slot]");
    if (slotElement) observer.observe(slotElement);
    return () => observer.disconnect();
  }, [stage, layoutKey]);
  return layout;
}

/** One stage owns one lazy canvas; all task content remains ordinary HTML. */
export function WorldStage({
  worldId,
  theme = "dark",
  children,
  className = "",
  model = false,
  cue = "greeting",
  pulse = 0,
  layoutKey,
  art,
}: {
  worldId: WorldId;
  theme?: WorldTheme;
  children: ReactNode;
  className?: string;
  model?: boolean;
  cue?: CharacterCue;
  pulse?: number;
  /** Change this when the page moves its character slot without resizing it (Studio Director). */
  layoutKey?: string;
  /** Painted scene to show instead of the world's default illustration (home hero). */
  art?: string;
}) {
  const world = worlds[worldId];
  const stage = useRef<HTMLElement>(null);
  const [visible, show] = useState(false);
  const [loaded, ready] = useState("");
  const layout = useStageLayout(stage, layoutKey);
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) =>
      show(entries.some((entry) => entry.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { resolved, preferences, reportSlowGraphics } = useExperience();
  const [graphicsFailed, setGraphicsFailed] = useState<string | null>(null);
  const onFailure = useCallback((reason: string) => {
    if (typeof console !== "undefined") console.warn(`[anuime] 3D stage fallback: ${reason}`);
    setGraphicsFailed(reason);
  }, []);

  // Pick exactly one model variant from the measured stage and explicit preferences, so a
  // desktop visit never downloads the mobile model first (and vice versa). Slow frame rates
  // lower the render resolution instead of swapping in a second model download.
  const variantQuality =
    layout?.compact ||
    preferences.quality === "low" ||
    preferences.mode === "balanced" ||
    resolved.saveData
      ? "low"
      : "high";
  const modelSrc = getCharacterAsset(world, variantQuality)?.src ?? null;
  const wantsModel = model && resolved.characterVisible && Boolean(modelSrc);
  const onReady = useCallback(() => ready(`${worldId}:${modelSrc}`), [worldId, modelSrc]);
  const modelShowing = wantsModel && loaded === `${worldId}:${modelSrc}`;
  const canRender = visible && resolved.render3d && !graphicsFailed && layout !== null;

  const fallbackStyle: CSSProperties | undefined = layout
    ? {
        left: layout.slot.left,
        top: layout.slot.top,
        width: layout.slot.width,
        height: layout.slot.height,
        right: "auto",
        bottom: "auto",
      }
    : undefined;

  return (
    <section
      ref={stage}
      data-moving={resolved.animate && visible}
      data-model-state={
        !wantsModel ? "off" : graphicsFailed ? "fallback" : modelShowing ? "ready" : "loading"
      }
      className={`world-stage ${className}`}
      data-world={worldId}
      data-world-theme={theme}
      style={
        {
          // The stage keeps its own light or dark mode, so it uses the scene's colours.
          ...worldCssVariables(world, theme, { colors: "scene" }),
          ...(layout
            ? {
                "--slot-left": `${layout.slot.left}px`,
                "--slot-bottom": `${layout.slot.top + layout.slot.height}px`,
              }
            : {}),
        } as CSSProperties
      }
    >
      <div className="world-stage-scenery" aria-hidden="true">
        <div className="world-stage-horizon" />
        {canRender && (
          <GraphicsBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <WorldCanvas
                cue={cue}
                pulse={pulse}
                modelSrc={wantsModel && canRender ? modelSrc : null}
                layout={layout}
                onReady={onReady}
                worldId={worldId}
                theme={theme}
                animate={resolved.animate}
                quality={resolved.quality}
                onFailure={onFailure}
                onSlow={reportSlowGraphics}
              />
            </Suspense>
          </GraphicsBoundary>
        )}
        {resolved.characterVisible && !(canRender && modelShowing) && (
          <img
            key={worldId}
            className="world-stage-character"
            data-slotted={layout ? "true" : undefined}
            data-art={art ? "scene" : undefined}
            style={fallbackStyle}
            src={art ?? world.assets.fallback.src}
            alt=""
            width="1024"
            height="1536"
          />
        )}
        <div className="world-stage-scrim" />
      </div>
      <div className="world-stage-content">{children}</div>
      {graphicsFailed && (
        <p className="world-stage-notice" role="status">
          Graphics are unavailable. Illustrated mode is active; all controls still work.
        </p>
      )}
    </section>
  );
}
