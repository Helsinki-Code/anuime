/**
 * Remembers where a buyer came from, so a sale pays the right split. A creator's own link
 * (?ref=<slug>) and an AnUIme campaign (?via=anuime or utm_source=anuime) are kept apart, and the
 * creator's link always wins for that creator's character.
 */
import type { Visit } from "./catalog";

const KEY = "anuime.creator-visits";
type Stored = { creators: Record<string, number>; anuime?: number };

function read(): Stored {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "{}") as Partial<Stored>;
    return { creators: value.creators ?? {}, anuime: value.anuime };
  } catch {
    return { creators: {} };
  }
}

export function rememberVisit(search: string, now = Date.now()) {
  if (typeof localStorage === "undefined") return;
  const params = new URLSearchParams(search);
  const stored = read();
  const ref = params.get("ref")?.toLowerCase();
  if (ref && /^[a-z0-9-]{3,40}$/u.test(ref)) stored.creators[ref] = now;
  const via = (params.get("via") || params.get("utm_source") || "").toLowerCase();
  if (via === "anuime") stored.anuime = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Private mode: the sale falls back to the default split.
  }
}

export function visitFor(slug: string): Visit | null {
  if (typeof localStorage === "undefined") return null;
  const stored = read();
  const own = stored.creators[slug];
  if (own) return { via: "creator", ref: slug, at: own };
  return stored.anuime ? { via: "anuime", at: stored.anuime } : null;
}
