"use client";
import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCard } from "@/components/ui/anuime-card";
import { anuimeCharacter, type AnuimeCharacter } from "@/lib/anuime-recipe";

export type AnuimePricingCardsSectionProps = {
  character?: AnuimeCharacter;
  className?: string;
  plans?: readonly { id: string; name: string; price: string; description: string }[];
  onChoose?: (id: string) => void;
};

export function AnuimePricingCardsSection({
  character = anuimeCharacter("kira"),
  className = "",
  onChoose,
  plans = [
    { id: "free", name: "Free", price: "$0", description: "Open-source components and Studio." },
    { id: "pro", name: "Pro", price: "$49/year", description: "40 screens for one developer." },
    {
      id: "agency",
      name: "Agency",
      price: "$299/year",
      description: "Ten seats and client rights. Templates sold separately.",
    },
  ],
}: AnuimePricingCardsSectionProps) {
  const [selected, choose] = useState("");
  return (
    <section
      data-anuime-section="anuime-pricing-cards-section"
      data-anuime-category="pricing"
      data-anuime-laws="global.two-tier global.theme-geometry-parity global.token-only-color global.reduced-motion"
      className={`w-full bg-background text-foreground ${className}`}
    >
      <p className="px-6 pt-6 text-sm text-muted-foreground" role="status">
        {selected
          ? "Selected plan · " + plans.find((p) => p.id === selected)?.name
          : "Choose a plan to continue."}
      </p>
      <div className="grid gap-4 p-6 md:grid-cols-3">
        {plans.map((plan) => (
          <AnuimeCard
            key={plan.id}
            character={character}
            title={plan.name}
            eyebrow={plan.price}
            description={plan.description}
            action={
              <AnuimeButton
                character={character}
                aria-pressed={selected === plan.id}
                onClick={() => {
                  choose(plan.id);
                  onChoose?.(plan.id);
                }}
              >
                {selected === plan.id ? "Selected" : "Choose"} {plan.name}
              </AnuimeButton>
            }
          />
        ))}
      </div>
    </section>
  );
}
