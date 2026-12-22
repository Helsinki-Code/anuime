import { useHydrated } from "@tanstack/react-router";
import type { ReactNode } from "react";

/**
 * Holds the controls inside it until the page is live. Before that, a click does nothing, a form
 * submit reloads the page, and typed text is lost. A disabled fieldset covers every control at once.
 */
export function LiveControls({ children }: { children: ReactNode }) {
  const live = useHydrated();
  return (
    <fieldset role="presentation" disabled={!live} className="contents">
      {children}
    </fieldset>
  );
}
