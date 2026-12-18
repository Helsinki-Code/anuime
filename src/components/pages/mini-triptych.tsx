"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import type { CharacterId } from "../../lib/anuime/characters";
import { supportsCharacter } from "../../lib/anuime/scene-catalog";
import { playgroundComponentId, playgroundScene } from "../docs/component-playground";
import { ScenePreview } from "../studio/scene-preview";
import { inkStyle } from "./team-loop";

export const triptychWorlds = ["kira", "mochi", "atlas"] as const satisfies readonly CharacterId[];
export const worldLighting: Record<CharacterId, "light" | "dark"> = {
  kira: "dark",
  mochi: "light",
  atlas: "dark",
};

/** Render children only once the element has come near the viewport. */
export function useNearViewport<T extends Element>(margin = "300px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [margin]);
  return [ref, near] as const;
}

/**
 * The trading-card art: the same live component in Kira, Mochi and Atlas, cut into three
 * vertical slices. Purely visual (inert); the card's title is the link.
 */
export function MiniTriptych({ itemName, title }: { itemName: string; title: string }) {
  const componentId = playgroundComponentId(itemName);
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const scenes = useMemo(
    () =>
      componentId && near
        ? triptychWorlds.map((world) =>
            playgroundScene(componentId, {
              character: supportsCharacter(componentId, world)
                ? world
                : (triptychWorlds.find((other) => supportsCharacter(componentId, other)) ?? world),
              lighting: worldLighting[world],
              motion: "still",
            }),
          )
        : null,
    [componentId, near],
  );

  return (
    <div ref={ref} className="mini-triptych" aria-hidden="true" inert>
      {triptychWorlds.map((world, index) => (
        <div
          key={world}
          className="mini-triptych-slice"
          data-world={world}
          style={{ ...inkStyle(world), "--slice": index } as CSSProperties}
        >
          {scenes?.[index] ? (
            <div className="mini-triptych-zoom">
              <ScenePreview scene={scenes[index]} />
            </div>
          ) : (
            <span className="mini-triptych-glyph">{title.slice(0, 1)}</span>
          )}
        </div>
      ))}
    </div>
  );
}
