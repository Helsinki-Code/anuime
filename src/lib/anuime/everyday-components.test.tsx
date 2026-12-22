import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { reviewCode } from "../../../packages/mcp/src/review";
import { AnuimeButtonGroup } from "../../../registry/items/components/anuime-button-group/anuime-button-group";
import {
  AnuimeButtonGroupItem,
  AnuimeSegmentedControl,
} from "../../../registry/items/components/anuime-button-group/anuime-button-group";
import { AnuimeButton } from "../../../registry/items/components/anuime-button/anuime-button";
import { AnuimeDropdownMenu } from "../../../registry/items/components/anuime-dropdown-menu/anuime-dropdown-menu";
import { AnuimeIconButton } from "../../../registry/items/components/anuime-icon-button/anuime-icon-button";
import { AnuimeCopyButton } from "../../../registry/items/lib/advanced/anuime-copy-button/anuime-copy-button";
import { createAnuimeRecipe } from "../../../registry/items/lib/anuime-recipe/anuime-recipe";

const characters = ["kira", "mochi", "atlas"] as const;
type Character = (typeof characters)[number];
const items = join(import.meta.dirname, "../../../registry/items");

/** Every rebuilt file that writes its own styles. Add to this list as each family is ported. */
const files = [
  "lib/anuime-parts/anuime-parts.tsx",
  "components/anuime-button/anuime-button.tsx",
  "components/anuime-icon-button/anuime-icon-button.tsx",
  "components/anuime-button-group/anuime-button-group.tsx",
  "components/anuime-dropdown-menu/anuime-dropdown-menu.tsx",
  "lib/anuime-form-parts/anuime-form-parts.tsx",
  // The dialog, alert dialog, sheet and drawer draw nothing of their own: this is all their style.
  "lib/anuime-overlay-parts/anuime-overlay-parts.tsx",
  "components/anuime-textarea/anuime-textarea.tsx",
  "components/anuime-select/anuime-select.tsx",
  "components/anuime-checkbox/anuime-checkbox.tsx",
  "components/anuime-radio-group/anuime-radio-group.tsx",
  "components/anuime-slider/anuime-slider.tsx",
  "components/anuime-input-otp/anuime-input-otp.tsx",
  "components/anuime-calendar/anuime-calendar.tsx",
  "components/anuime-date-control/anuime-date-control.tsx",
  "components/anuime-number-stepper/anuime-number-stepper.tsx",
  "components/anuime-file-drop/anuime-file-drop.tsx",
  "components/anuime-tag-input/anuime-tag-input.tsx",
  "components/anuime-rating/anuime-rating.tsx",
  "components/anuime-tabs/anuime-tabs.tsx",
  "components/anuime-breadcrumb/anuime-breadcrumb.tsx",
  "components/anuime-pagination/anuime-pagination.tsx",
  "components/anuime-accordion/anuime-accordion.tsx",
  "components/anuime-sidebar/anuime-sidebar.tsx",
  "components/anuime-stepper/anuime-stepper.tsx",
  "components/anuime-toast/anuime-toast.tsx",
  "components/anuime-spinner/anuime-spinner.tsx",
  "components/anuime-tooltip/anuime-tooltip.tsx",
  "components/anuime-alert/anuime-alert.tsx",
  "components/anuime-skeleton/anuime-skeleton.tsx",
  "components/anuime-badge/anuime-badge.tsx",
  "components/anuime-empty-state/anuime-empty-state.tsx",
  "components/anuime-command-palette/anuime-command-palette.tsx",
  "components/anuime-table/anuime-table.tsx",
  "components/anuime-progress/anuime-progress.tsx",
  "components/anuime-avatar/anuime-avatar.tsx",
  "components/anuime-bar-chart/anuime-bar-chart.tsx",
  "components/anuime-profile-card/anuime-profile-card.tsx",
  "components/anuime-carousel/anuime-carousel.tsx",
  "lib/advanced/anuime-metric-card/anuime-metric-card.tsx",
  "lib/advanced/anuime-timeline-flow/anuime-timeline-flow.tsx",
  "components/anuime-aspect-ratio/anuime-aspect-ratio.tsx",
  "components/anuime-card/anuime-card.tsx",
  "components/anuime-collapsible/anuime-collapsible.tsx",
  "components/anuime-context-menu/anuime-context-menu.tsx",
  "components/anuime-field/anuime-field.tsx",
  "components/anuime-hover-card/anuime-hover-card.tsx",
  "components/anuime-input-group/anuime-input-group.tsx",
  "components/anuime-kbd/anuime-kbd.tsx",
  "components/anuime-menubar/anuime-menubar.tsx",
  "components/anuime-navigation-menu/anuime-navigation-menu.tsx",
  "components/anuime-popover/anuime-popover.tsx",
  "components/anuime-scroll-area/anuime-scroll-area.tsx",
  "components/anuime-separator/anuime-separator.tsx",
  "components/anuime-toggle/anuime-toggle.tsx",
  "components/anuime-toolbar/anuime-toolbar.tsx",
  "components/anuime-typography/anuime-typography.tsx",
  "components/anuime-switch/anuime-switch.tsx",
  "lib/advanced/anuime-copy-button/anuime-copy-button.tsx",
];

const source = (file: string) => readFileSync(join(items, file), "utf8");

const parts = source("lib/anuime-parts/anuime-parts.tsx");
const waiting = /anuime-part-(?:wait|turn)/u;

/** One character's own styles: the shared rules plus the ones written for them, and nobody else's. */
function stylesFor(character: Character, code: string) {
  return [...code.matchAll(/const \w*[cC]ss = `([\s\S]*?)`;/gu)]
    .flatMap((match) => match[1].split("\n"))
    .filter((line) => {
      const named = [...line.matchAll(/="(kira|mochi|atlas)"/gu)].map((match) => match[1]);
      return named.length === 0 || named.includes(character);
    });
}

/** Review a component as one character ships it: shared variables written out, waiting marks apart. */
function review(character: Character, code: string) {
  const shared = stylesFor(character, parts);
  const speed = shared.find((line) => line.includes(`[data-motion="${character}"]`)) ?? "";
  const values = Object.fromEntries(
    [...speed.matchAll(/(--part-[a-z]+):([^;}]+)/gu)].map((match) => [match[1], match[2]]),
  );
  const own = stylesFor(character, code)
    .join("\n")
    .replace(
      /var\((--part-(?:ease|settle|time|quick))\)/gu,
      (_match, name: string) => values[name],
    );
  // Variables the component sets from React, plus the shared ones, so only real unknowns remain.
  const known = [...code.matchAll(/"(--[a-z-]+)":/gu)].map((match) => `${match[1]}:0`);
  const defined = [...shared.join("\n").matchAll(/(--part-[a-z-]+):/gu)].map(
    (match) => `${match[1]}:0`,
  );
  const wrap = (css: string) =>
    `const styles = \`.known{${[...known, ...defined].join(";")}}\n${css}\n@media (prefers-reduced-motion: reduce){.known{transition:none}}\`;`;
  const lines = own.split("\n").filter((line) => !line.includes("prefers-reduced-motion"));
  const still = lines.filter((line) => !waiting.test(line)).join("\n");
  const waits = lines.filter((line) => waiting.test(line)).join("\n");
  return [
    ...reviewCode(character, wrap(still), "workhorse", character).violations,
    ...reviewCode(character, wrap(waits), "expressive", character).violations,
  ].map((violation) => `${violation.ruleId}: ${violation.evidence}`);
}

/** The page's markup without its style tags. */
const markup = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(/<style[\s\S]*?<\/style>/gu, "");

describe("the rebuilt everyday components", () => {
  it.each(files.flatMap((file) => characters.map((character) => [file, character] as const)))(
    "%s follows %s's design rules",
    (file, character) => {
      expect(stylesFor(character, source(file)).length).toBeGreaterThan(3);
      expect(review(character, source(file))).toEqual([]);
    },
  );

  it("still refuses a wrong shape or speed", () => {
    const bad = (line: string) => `const css = \`${line}\`;`;
    expect(review("kira", bad(".x{transform:skewX(-31deg)}"))).not.toEqual([]);
    expect(review("mochi", bad(".x{border-radius:0;transform:skewX(-12deg)}"))).not.toEqual([]);
    expect(review("atlas", bad(".x{background:linear-gradient(30deg,red,blue)}"))).not.toEqual([]);
  });

  it("stops every movement when a visitor asks for less motion", () => {
    expect(parts).toMatch(
      /prefers-reduced-motion: reduce\)\{\.anuime-part,\.anuime-part \*.*transition:none!important;animation:none!important/u,
    );
  });

  it("gives each control its character, corners, speed and size", () => {
    const recipe = { ...createAnuimeRecipe("kira"), shapeSystem: "atlas" as const };
    const html = markup(<AnuimeButton recipe={recipe}>Go</AnuimeButton>);
    expect(html).toContain('data-character="kira"');
    expect(html).toContain('data-shape="atlas"');
    const still = markup(
      <AnuimeButton recipe={{ ...recipe, motionLevel: "still" }}>Go</AnuimeButton>,
    );
    expect(still).toContain('data-motion="still"');
  });
});

describe("button", () => {
  it.each([
    ["kira", "Cutting"],
    ["mochi", "Dreaming"],
    ["atlas", "Checking"],
  ] as const)("%s says %s while it works, and can still be reached", (character, word) => {
    const html = markup(
      <AnuimeButton character={character} busy>
        Run
      </AnuimeButton>,
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toMatch(/<button[^>]* disabled/u);
    expect(html).toContain(word);
  });
});

describe("icon button", () => {
  it("always has a name, and only says it is on or off when it is a switch", () => {
    const action = markup(<AnuimeIconButton icon="trash" label="Delete" />);
    expect(action).toContain('aria-label="Delete"');
    expect(action).not.toContain("aria-pressed");
    expect(markup(<AnuimeIconButton label="Notify" pressed={false} />)).toContain(
      'aria-pressed="false"',
    );
  });
});

describe("segmented control and group", () => {
  const segments = [
    { id: "day", label: "Day" },
    { id: "week", label: "Week" },
  ];

  it("is one choice, with one stop for the Tab key", () => {
    const html = markup(
      <AnuimeSegmentedControl label="Range" segments={segments} defaultValue="week" name="range" />,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Range"');
    expect(html.match(/aria-checked="true"/gu)).toHaveLength(1);
    expect(html.match(/tabindex="0"/gu)).toHaveLength(1);
    expect(html).toContain('<input type="hidden" name="range" value="week"/>');
  });

  it("passes its character down to the buttons inside it", () => {
    const html = markup(
      <AnuimeButtonGroup character="mochi">
        <AnuimeButtonGroupItem>Undo</AnuimeButtonGroupItem>
      </AnuimeButtonGroup>,
    );
    expect(html.match(/data-character="mochi"/gu)).toHaveLength(2);
  });
});

describe("dropdown menu", () => {
  it("starts closed and tells a screen reader it opens a menu", () => {
    const html = markup(<AnuimeDropdownMenu trigger="Options" />);
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="menuitem"');
  });
});

describe("copy button", () => {
  it("prints the value beside the button when asked", () => {
    const html = markup(<AnuimeCopyButton value="npx anuime add card" showValue />);
    expect(html).toContain('<code class="anuime-copy__value">npx anuime add card</code>');
  });
});
