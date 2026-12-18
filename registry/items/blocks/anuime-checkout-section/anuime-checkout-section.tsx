"use client";
import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCard } from "@/components/ui/anuime-card";
import { AnuimeInput } from "@/components/ui/anuime-input";
import { anuimeCharacter, type AnuimeCharacter } from "@/lib/anuime-recipe";

export type AnuimeCheckoutSectionProps = {
  character?: AnuimeCharacter;
  className?: string;
  product?: { id: string; name: string; price: string; terms: string };
  onCheckout?: (id: string, email: string) => Promise<void>;
};

export function AnuimeCheckoutSection({
  character = anuimeCharacter("kira"),
  className = "",
  onCheckout,
  product = {
    id: "pro",
    name: "AnUIme Pro",
    price: "$49/year",
    terms: "One seat. Renews annually until canceled.",
  },
}: AnuimeCheckoutSectionProps) {
  const [busy, setBusy] = useState(false),
    [status, report] = useState("");
  async function checkout(form: HTMLFormElement) {
    if (!onCheckout) {
      report("Preview only. No payment was taken.");
      return;
    }
    setBusy(true);
    report("");
    try {
      const email = new FormData(form).get("email");
      if (typeof email !== "string" || !email.trim()) throw Error("Missing email");
      await onCheckout(product.id, email.trim());
      report("Checkout started.");
    } catch {
      report("Checkout unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      data-anuime-section="anuime-checkout-section"
      data-anuime-category="ecommerce"
      data-anuime-laws="global.two-tier global.theme-geometry-parity global.token-only-color global.reduced-motion"
      className={`w-full bg-background text-foreground ${className}`}
    >
      <form
        className="mx-auto grid max-w-lg gap-5 p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void checkout(event.currentTarget);
        }}
      >
        <AnuimeCard
          character={character}
          title={product.name}
          description={product.terms}
          eyebrow={product.price}
        />
        <AnuimeInput
          character={character}
          label="Billing email"
          required
          autoComplete="email"
          name="email"
          type="email"
        />
        <AnuimeButton character={character} type="submit" disabled={busy}>
          {busy ? "Opening checkout…" : "Continue to checkout"}
        </AnuimeButton>
        <output className="text-sm text-muted-foreground">{status}</output>
      </form>
    </section>
  );
}
