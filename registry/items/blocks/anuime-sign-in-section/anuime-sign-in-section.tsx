"use client";
import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCheckbox } from "@/components/ui/anuime-checkbox";
import { AnuimeInput } from "@/components/ui/anuime-input";
import { anuimeCharacter, type AnuimeCharacter } from "@/lib/anuime-recipe";

export type AnuimeSignInSectionProps = {
  character?: AnuimeCharacter;
  className?: string;
  onSignIn?: (email: string, remember: boolean) => Promise<void>;
  onRecover?: () => void;
};

export function AnuimeSignInSection({
  character = anuimeCharacter("kira"),
  className = "",
  onSignIn,
  onRecover,
}: AnuimeSignInSectionProps) {
  const [busy, setBusy] = useState(false),
    [status, report] = useState("");
  async function submit(form: HTMLFormElement) {
    const values = new FormData(form);
    if (!onSignIn) {
      report("Preview only. No email was sent.");
      return;
    }
    setBusy(true);
    try {
      const email = values.get("email");
      if (typeof email !== "string" || !email.trim()) throw Error("Missing email");
      await onSignIn(email.trim(), values.has("remember"));
      report("Check your inbox for a sign-in link.");
    } catch {
      report("We couldn't send a link. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      data-anuime-section="anuime-sign-in-section"
      data-anuime-category="auth"
      data-anuime-laws="global.two-tier global.theme-geometry-parity global.token-only-color global.reduced-motion"
      className={`w-full bg-background text-foreground ${className}`}
    >
      <form
        className="mx-auto grid max-w-md gap-5 p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(event.currentTarget);
        }}
      >
        <h2 className="text-3xl font-semibold">Welcome back</h2>
        <AnuimeInput
          character={character}
          name="email"
          label="Email"
          type="email"
          required
          autoComplete="email"
        />
        <AnuimeCheckbox character={character} name="remember" label="Remember this device" />
        <AnuimeButton character={character} disabled={busy} type="submit">
          {busy ? "Sending…" : "Send sign-in link"}
        </AnuimeButton>
        {onRecover && (
          <AnuimeButton character={character} variant="secondary" onClick={onRecover}>
            Recover account
          </AnuimeButton>
        )}
        <output className="text-sm text-muted-foreground">{status}</output>
      </form>
    </section>
  );
}
