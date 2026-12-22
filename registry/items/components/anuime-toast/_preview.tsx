"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeToast, AnuimeToaster, useAnuimeToasts } from "./anuime-toast";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const { toasts, push, dismiss } = useAnuimeToasts();
  return (
    <div className="grid w-full max-w-92 justify-items-center gap-4">
      <AnuimeToast
        character={character}
        status="success"
        title="Saved"
        description="Your changes are on every device."
      />
      <AnuimeToast
        character={character}
        status="error"
        title="Not saved"
        description="The connection dropped. Try again."
      />
      <div className="flex flex-wrap justify-center gap-3">
        <AnuimeButton
          character={character}
          onClick={() => push({ status: "success", title: "Link copied" })}
        >
          Raise one
        </AnuimeButton>
        <AnuimeButton
          character={character}
          variant="secondary"
          onClick={() =>
            push({ status: "error", title: "Upload failed", description: "The file is too big." })
          }
        >
          Raise an error
        </AnuimeButton>
      </div>
      <AnuimeToaster character={character} toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
