/**
 * Accessibility notes derived from a registry item's own source, so the notes on a docs page
 * describe what the component actually does rather than what it is meant to do.
 */
export type AccessibilityNote = { id: string; text: string };

const checks: { id: string; test: RegExp; text: string }[] = [
  {
    id: "status",
    test: /role=["']status["']|aria-live=["']polite/,
    text: "Announces changes politely through a live status region, without moving focus.",
  },
  {
    id: "alert",
    test: /role=["']alert["']|aria-live=["']assertive/,
    text: "Urgent messages use an alert role so screen readers announce them at once.",
  },
  {
    id: "progressbar",
    test: /role=["']progressbar["']|<progress[\s>]/,
    text: "Exposes progress as a progressbar with its current value for assistive technology.",
  },
  {
    id: "meter",
    test: /role=["']meter["']|<meter[\s>]/,
    text: "Reports a measured value as a meter with its range.",
  },
  {
    id: "switch",
    test: /role=["']switch["']/,
    text: "Toggles are switches, so their on and off state is announced.",
  },
  {
    id: "checked",
    test: /aria-checked|aria-pressed/,
    text: "Selected and pressed states are exposed with aria-checked or aria-pressed.",
  },
  {
    id: "separator",
    test: /role=["']separator["']|<hr[\s/>]/,
    text: "Dividers are separators, so they are skipped or announced as boundaries.",
  },
  {
    id: "dialog",
    test: /role=["']dialog["']|aria-modal|<dialog[\s>]/,
    text: "Dialogs are labelled dialogs; focus stays inside while they are open.",
  },
  {
    id: "described",
    test: /aria-describedby/,
    text: "Hints and errors are tied to their field with aria-describedby.",
  },
  {
    id: "invalid",
    test: /aria-invalid/,
    text: "Invalid fields set aria-invalid so the error state is not shown by colour alone.",
  },
  {
    id: "current",
    test: /aria-current/,
    text: "The current page or step is marked with aria-current.",
  },
  {
    id: "busy",
    test: /aria-busy/,
    text: "Loading regions set aria-busy while their content is being prepared.",
  },
  {
    id: "decorative",
    test: /aria-hidden/,
    text: "Decorative character art and effects are hidden from screen readers.",
  },
  {
    id: "label",
    test: /aria-label(?:ledby)?=/,
    text: "Controls without visible text carry an accessible name.",
  },
  {
    id: "reduced-motion",
    test: /prefers-reduced-motion|useReducedMotion|reducedMotion/,
    text: "Respects reduced motion: movement is replaced by a still or fade when the system asks for less.",
  },
  {
    id: "focus",
    test: /focus-visible|:focus-visible|focusVisible/,
    text: "Keyboard focus has a visible ring that follows the character's colour system.",
  },
];

export function accessibilityNotes(sources: readonly string[]): AccessibilityNote[] {
  const code = sources.join("\n");
  const notes = checks
    .filter((check) => check.test.test(code))
    .map(({ id, text }) => ({ id, text }));
  return notes;
}
