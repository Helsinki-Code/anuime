"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeNavigationMenu } from "./anuime-navigation-menu";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeNavigationMenu
      character={character}
      items={[
        { label: "Components", href: "#components", current: true },
        { label: "Characters", href: "#characters" },
        { label: "Docs", href: "#docs" },
      ]}
      action={<AnuimeButton character={character}>Studio</AnuimeButton>}
    />
  );
}
