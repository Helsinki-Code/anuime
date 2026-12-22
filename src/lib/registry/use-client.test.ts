import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// React Server Components (Next.js App Router) reject state, effects, refs and
// event handlers unless the file opts in with "use client". useId is allowed.
const clientHook =
  /\buse(?:State|Effect|LayoutEffect|Ref|Reducer|Context|Callback|Memo|SyncExternalStore|Transition|ImperativeHandle|InsertionEffect|DeferredValue|Optimistic|ActionState)\s*[(<]/u;
// The shared parts are client code, and a server component may not call their functions.
const clientParts = /from "@\/lib\/anuime-(?:form-|overlay-)?parts"/u;
const eventHandler = /\bon[A-Z][A-Za-z]+=\{/u;

function registrySourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return registrySourceFiles(path);
    return name.endsWith(".tsx") && !name.startsWith("_") ? [path] : [];
  });
}

describe("registry client directives", () => {
  it('marks every item that uses hooks or event handlers with "use client"', () => {
    const missing = registrySourceFiles("registry/items").filter((path) => {
      const source = readFileSync(path, "utf8");
      if (/^\s*["']use client["']/u.test(source)) return false;
      return clientHook.test(source) || clientParts.test(source) || eventHandler.test(source);
    });

    expect(missing).toEqual([]);
  });
});
