"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCard } from "@/components/ui/anuime-card";
import { AnuimePopover } from "@/components/ui/anuime-popover";
import { AnuimeProgress } from "@/components/ui/anuime-progress";
import { createAnuimeRecipe, type AnuimeRecipeV2 } from "@/lib/anuime-recipe";

export function MochiOnboarding({
  recipe = createAnuimeRecipe("mochi"),
}: {
  recipe?: AnuimeRecipeV2;
}) {
  return (
    <div className="@container">
      <section
        data-character="mochi"
        className="rounded-[14px] border border-border bg-[var(--anuime-surface,var(--card))] p-6 text-foreground shadow-[0_12px_32px_-24px_color-mix(in_oklab,var(--foreground)_24%,transparent)]"
      >
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--anuime-accent-foreground,var(--foreground))] uppercase">
          Mochi · Dream Cache
        </p>
        <div className="mt-4 grid gap-5 @3xl:grid-cols-2">
          <AnuimeCard
            recipe={recipe}
            eyebrow="Step 2 of 3"
            title="Give your project a little personality."
            description="A warm onboarding block keeps help close without interrupting progress."
            action={<AnuimeButton recipe={recipe}>Continue creating</AnuimeButton>}
          />
          <div className="grid content-between gap-5 rounded-[14px] border border-border bg-secondary/45 p-5">
            <AnuimeProgress recipe={recipe} label="Your setup" value={66} />
            <AnuimePopover
              recipe={recipe}
              trigger="Open a helpful charm"
              title="Dream Cache suggestion"
            >
              You can change this later. Start with the name your collaborators already use.
            </AnuimePopover>
          </div>
        </div>
      </section>
    </div>
  );
}
