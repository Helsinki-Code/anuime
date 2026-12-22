import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { worlds, worldCssVariables } from "@/lib/anuime/worlds";
import type { WorldId, WorldTheme } from "@/lib/anuime/worlds";

import { useExperience } from "./experience-provider";

interface SlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Slot used when a page provides no `[data-character-slot]` element: the right part of a
 * wide stage, or the upper band of a narrow one, below the stage's own top controls.
 */
function defaultSlot(stage: { width: number; height: number }): SlotRect {
  if (stage.width < 760) {
    const top = Math.min(140, stage.height * 0.18);
    return { left: 16, top, width: stage.width - 32, height: stage.height * 0.48 };
  }
  const left = stage.width * 0.56;
  return {
    left,
    top: stage.height * 0.06,
    width: stage.width - left - stage.width * 0.04,
    height: stage.height * 0.88,
  };
}

/**
 * Measure the stage's `[data-character-slot]` element. The slot is the space the page leaves
 * for the character once navigation, controls, subtitles and safe areas are placed.
 */
function useCharacterSlot(stage: React.RefObject<HTMLElement | null>, layoutKey?: string) {
  const [slot, setSlot] = useState<SlotRect | null>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      // Studio previews zoom the stage. Rectangles include that zoom, but styles do not.
      const scale = element.offsetWidth ? bounds.width / element.offsetWidth : 1;
      const width = Math.round(bounds.width / scale);
      const height = Math.round(bounds.height / scale);
      if (width < 2 || height < 2) return;
      let next = defaultSlot({ width, height });
      const rect = element.querySelector("[data-character-slot]")?.getBoundingClientRect();
      if (rect && rect.width > 1 && rect.height > 1)
        next = {
          left: Math.round((rect.left - bounds.left) / scale),
          top: Math.round((rect.top - bounds.top) / scale),
          width: Math.round(rect.width / scale),
          height: Math.round(rect.height / scale),
        };
      setSlot((previous) =>
        previous &&
        previous.left === next.left &&
        previous.top === next.top &&
        previous.width === next.width &&
        previous.height === next.height
          ? previous
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const slotElement = element.querySelector("[data-character-slot]");
    if (slotElement) observer.observe(slotElement);
    return () => observer.disconnect();
  }, [stage, layoutKey]);
  return slot;
}

/** A character's world: the scenery and drawing sit behind ordinary HTML content. */
export function WorldStage({
  worldId,
  theme = "dark",
  children,
  className = "",
  layoutKey,
  art,
}: {
  worldId: WorldId;
  theme?: WorldTheme;
  children: ReactNode;
  className?: string;
  /** Change this when the page moves its character slot without resizing it (Studio Director). */
  layoutKey?: string;
  /** Drawing to show instead of the world's default one (home hero). */
  art?: { src: string; width: number; height: number };
}) {
  const world = worlds[worldId];
  const stage = useRef<HTMLElement>(null);
  const [visible, show] = useState(false);
  const slot = useCharacterSlot(stage, layoutKey);
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) =>
      show(entries.some((entry) => entry.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { resolved } = useExperience();

  return (
    <section
      ref={stage}
      data-moving={resolved.animate && visible}
      className={`world-stage ${className}`}
      data-world={worldId}
      data-world-theme={theme}
      style={
        {
          // The stage keeps its own light or dark mode, so it uses the scene's colours.
          ...worldCssVariables(world, theme, { colors: "scene" }),
          ...(slot
            ? {
                "--slot-left": `${slot.left}px`,
                "--slot-bottom": `${slot.top + slot.height}px`,
              }
            : {}),
        } as CSSProperties
      }
    >
      <div className="world-stage-scenery" aria-hidden="true">
        <div className="world-stage-horizon" />
        {resolved.characterVisible && (
          <img
            key={worldId}
            className="world-stage-character"
            data-slotted={slot ? "true" : undefined}
            data-art={art ? "whole" : undefined}
            style={slot ? { ...slot, right: "auto", bottom: "auto" } : undefined}
            src={art?.src ?? world.assets.fallback.src}
            alt=""
            width={art?.width ?? 1024}
            height={art?.height ?? 1536}
          />
        )}
        <div className="world-stage-scrim" />
      </div>
      <div className="world-stage-content">{children}</div>
    </section>
  );
}
