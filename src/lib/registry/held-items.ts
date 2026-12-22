import { characterItem } from "./character-items";

/** The drawing and sound kit that only the powers use, so it is sold with them. */
const powerKit = new Set(["anuime-power", "anuime-power-pen", "anuime-power-sound"]);

export type HeldLabel = "In Pro" | "Sold separately";

/**
 * What to say about an item whose code isn't free. Its live preview stays on the site, and its
 * code stays out of the public registry, the CLI, the MCP server and every copy button.
 */
export function heldLabel(name: string): HeldLabel | undefined {
  const kind = characterItem(name)?.kind;
  if (kind === "signature") return "In Pro";
  if (kind === "powers" || powerKit.has(name)) return "Sold separately";
  return undefined;
}

export function isFreeItem(item: { name: string }): boolean {
  return heldLabel(item.name) === undefined;
}

/** One plain sentence for the same thing. */
export function heldSentence(label: HeldLabel): string {
  return label === "In Pro"
    ? "This component is in Pro. The preview is live; the code comes with the plan."
    : "This motion is sold separately. The preview is live; the code comes with the purchase.";
}
