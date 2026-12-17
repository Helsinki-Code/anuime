import { Component, lazy, Suspense, useCallback, useState, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { worlds, worldCssVariables } from "@/lib/anuime/worlds";
import type { WorldId, WorldTheme, CharacterCue } from "@/lib/anuime/worlds";

import { useExperience } from "./experience-provider";

const WorldCanvas = lazy(() => import("./world-canvas"));

class GraphicsBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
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
}: {
  worldId: WorldId;
  theme?: WorldTheme;
  children: ReactNode;
  className?: string;
  model?: boolean;
  cue?: CharacterCue;
  pulse?: number;
}) {
  const world = worlds[worldId];
  const stage = useRef<HTMLElement>(null);
  const [visible, show] = useState(false);
  const [loaded, ready] = useState("");
  const onReady = useCallback(() => ready(worldId), [worldId]);
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) =>
      show(entries.some((entry) => entry.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { resolved, reportSlowGraphics } = useExperience();
  const [graphicsFailed, setGraphicsFailed] = useState(false);
  const onFailure = useCallback(() => setGraphicsFailed(true), []);
  return (
    <section
      ref={stage}
      data-moving={resolved.animate && visible}
      className={`world-stage ${className}`}
      data-world={worldId}
      data-world-theme={theme}
      style={worldCssVariables(world, theme) as CSSProperties}
    >
      <div className="world-stage-scenery" aria-hidden="true">
        <div className="world-stage-horizon" />
        {visible && resolved.render3d && !graphicsFailed && (
          <GraphicsBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <WorldCanvas
                cue={cue}
                pulse={pulse}
                model={model && resolved.characterVisible}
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
        {resolved.characterVisible &&
          !(model && visible && resolved.render3d && !graphicsFailed && loaded === worldId) && (
            <img
              key={worldId}
              className="world-stage-character"
              src={world.assets.fallback.src}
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
