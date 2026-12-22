import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { CharacterThemeSurface } from "@/components/anuime-v2/system-preview";
import { LiveControls } from "@/components/live-controls";
import type { CharacterId } from "@/lib/anuime/characters";

const widths = { desktop: "100%", tablet: "768px", phone: "390px" } as const;
const viewports = ["desktop", "tablet", "phone"] as const;
type Viewport = (typeof viewports)[number];

/**
 * Shared device frame for the premium product experiences: viewport and lighting switches
 * around a themed surface. Sample data stays in memory, so nothing leaves the page.
 */
export function PremiumFrame({
  character,
  title,
  children,
}: {
  character: CharacterId;
  title: string;
  children: ReactNode;
}) {
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [mode, setMode] = useState<"light" | "dark">("dark");
  return (
    <section className="premium-shell" aria-label={`${title} interactive preview`}>
      <div className="premium-toolbar" role="toolbar" aria-label="Preview controls">
        <small>Interactive preview · sample data stays on this page</small>
        <div role="group" aria-label="Viewport">
          {viewports.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={viewport === key}
              onClick={() => setViewport(key)}
            >
              {key[0].toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Lighting">
          {(["dark", "light"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              {key === "dark" ? "Night" : "Day"}
            </button>
          ))}
        </div>
      </div>
      <div
        className="premium-device"
        data-viewport={viewport}
        style={{ maxWidth: widths[viewport] }}
      >
        <CharacterThemeSurface character={character} mode={mode} className="premium-app">
          <LiveControls>{children}</LiveControls>
        </CharacterThemeSurface>
      </div>
    </section>
  );
}

/** Announces short-lived app events to assistive technology and shows the visual toast. */
export function useToast<T>() {
  const [toast, setToast] = useState<T | null>(null);
  const show = (value: T, ms = 3200) => {
    setToast(value);
    window.setTimeout(() => setToast((current) => (current === value ? null : current)), ms);
  };
  return [toast, show, () => setToast(null)] as const;
}

/** Narrows a DOM string to one of a known set of values without a type assertion. */
export function oneOf<T extends string>(values: readonly T[], value: string): T | undefined {
  return values.find((candidate) => candidate === value);
}

/** Custom properties for inline styles. */
export function cssVars(vars: Record<`--${string}`, string | number>): CSSProperties {
  return vars;
}
