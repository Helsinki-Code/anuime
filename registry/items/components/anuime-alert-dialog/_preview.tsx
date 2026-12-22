"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeAlertDialog } from "./anuime-alert-dialog";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [said, setSaid] = useState("");
  return (
    <div className="grid justify-items-center gap-3">
      <AnuimeAlertDialog
        character={character}
        triggerLabel="Delete project"
        title="Delete this project?"
        description="Its 12 pages go with it. This cannot be undone."
        cancelLabel="Keep it"
        confirmLabel="Delete"
        destructive
        onConfirm={() => setSaid("Deleted.")}
        onOpenChange={(open) => {
          if (open) setSaid("");
        }}
      />
      <p aria-live="polite" className="min-h-6 text-sm text-muted-foreground">
        {said}
      </p>
    </div>
  );
}
