import { describe, expect, it } from "vitest";

import { reviewCode } from "../src/review.js";
import type { CharacterId } from "../src/schema.js";

const violationCases: {
  character: CharacterId;
  code: string;
  ruleId: string;
}[] = [
  {
    character: "kira",
    code: '<button className="px-6 rounded-full">Run</button>',
    ruleId: "kira.no-pills",
  },
  {
    character: "kira",
    code: ".sweep { background: linear-gradient(90deg, transparent, var(--anuime-accent)); }",
    ruleId: "kira.directional-angle",
  },
  {
    character: "kira",
    code: '<section className="bg-cyan-500">Panel</section>',
    ruleId: "kira.light-in-lines",
  },
  {
    character: "kira",
    code: ".node { color: #00ffff; }",
    ruleId: "global.token-only-color",
  },
  {
    character: "kira",
    code: ".blade { animation: slash 1s ease infinite; }",
    ruleId: "global.reduced-motion",
  },
  {
    character: "kira",
    code: '<button className="bg-pink-300 px-4">Run</button>',
    ruleId: "global.token-only-color",
  },
  {
    character: "atlas",
    code: '<p className="hover:text-sky-500/80">Survey</p>',
    ruleId: "global.token-only-color",
  },
  {
    character: "kira",
    code: '<button className="transition duration-700">Run</button>',
    ruleId: "kira.decisive-motion",
  },
  {
    character: "kira",
    code: '<button className="transition duration-[120ms] ease-in-out">Run</button>',
    ruleId: "kira.decisive-motion",
  },
  {
    character: "kira",
    code: ".cta { transition: transform 0.5s ease-out; }",
    ruleId: "kira.decisive-motion",
  },
  {
    character: "mochi",
    code: '<button className="transition duration-100">Save</button>',
    ruleId: "mochi.motion-never-brisk",
  },
  {
    character: "atlas",
    code: '<button className="transition duration-1000">Dock</button>',
    ruleId: "atlas.deliberate-motion",
  },
  {
    character: "mochi",
    code: '<section className="bg-black">Salon</section>',
    ruleId: "mochi.dark-not-black",
  },
  {
    character: "mochi",
    code: '<button className="bg-pink-500">Sweet</button>',
    ruleId: "mochi.gracious-never-sweet",
  },
  {
    character: "mochi",
    code: ".veil { animation: shimmer 1s linear infinite; }",
    ruleId: "mochi.motion-never-brisk",
  },
  {
    character: "mochi",
    code: ".card { background: radial-gradient(circle, rose, transparent); }",
    ruleId: "mochi.warmth-as-feedback",
  },
  {
    character: "mochi",
    code: "<Sparkle /><Star /><Sparkles />",
    ruleId: "mochi.excess-ornament",
  },
  {
    character: "atlas",
    code: ".beam { background: linear-gradient(45deg, transparent, var(--anuime-accent)); }",
    ruleId: "atlas.beam-angle",
  },
  {
    character: "atlas",
    code: '<button className="focus-visible:ring-2">Dock</button>',
    ruleId: "atlas.selection-structural",
  },
  {
    character: "atlas",
    code: '<section className="bg-blue-500">Panel</section>',
    ruleId: "atlas.dark-emitted-data",
  },
  {
    character: "atlas",
    code: "<SparkleDecoration />",
    ruleId: "atlas.load-bearing",
  },
  {
    character: "atlas",
    code: '<div className="hud-glow">Metric</div>',
    ruleId: "atlas.hud-tier",
  },
];

const crossContaminationCases: {
  scopeCharacter: CharacterId;
  contaminatingCharacter: CharacterId;
  code: string;
}[] = [
  {
    scopeCharacter: "kira",
    contaminatingCharacter: "mochi",
    code: '<span className="mochi-pearl-thumb" />',
  },
  {
    scopeCharacter: "mochi",
    contaminatingCharacter: "kira",
    code: "<div>{/* kira.circuit powers this edge */}</div>",
  },
  {
    scopeCharacter: "kira",
    contaminatingCharacter: "atlas",
    code: '<span className="atlas-panel-bracket" />',
  },
  {
    scopeCharacter: "atlas",
    contaminatingCharacter: "kira",
    code: '<span className="hairpin-chevron" />',
  },
  {
    scopeCharacter: "mochi",
    contaminatingCharacter: "atlas",
    code: "<div>{/* atlas.lens carrier */}</div>",
  },
  {
    scopeCharacter: "atlas",
    contaminatingCharacter: "mochi",
    code: '<span className="veil-scrim" />',
  },
];

describe("anuime_review", () => {
  it.each(violationCases)(
    "detects $ruleId for $character with a structured fix",
    ({ character, code, ruleId }) => {
      const result = reviewCode(character, code);
      const violation = result.violations.find((candidate) => candidate.ruleId === ruleId);

      expect(result.compliant).toBe(false);
      expect(violation).toMatchObject({
        ruleId,
        severity: "error",
        line: expect.any(Number),
        column: expect.any(Number),
        fix: expect.any(String),
      });
    },
  );

  it.each([
    ["kira", '<button className="rounded-[5px] border border-[var(--border)]">Run</button>'],
    ["mochi", '<button className="rounded-[10px] bg-[var(--anuime-surface)]">Save</button>'],
    ["atlas", "<button className=\"before:content-[''] after:content-['']\">Dock</button>"],
  ] as const)("accepts a tokenized static %s workhorse", (character, code) => {
    expect(reviewCode(character, code)).toMatchObject({
      compliant: true,
      violationCount: 0,
      violations: [],
    });
  });

  it("catches all three rule breaks in a pink, pill-shaped, slow Kira button", () => {
    const code = [
      "<button",
      '  className="rounded-full bg-pink-300 px-6 py-2 transition-all duration-700 ease-in-out"',
      ">",
      "  Run",
      "</button>",
    ].join("\n");
    const ruleIds = reviewCode("kira", code).violations.map((violation) => violation.ruleId);

    expect(ruleIds).toEqual(
      expect.arrayContaining(["kira.no-pills", "global.token-only-color", "kira.decisive-motion"]),
    );
    expect(ruleIds.filter((id) => id === "kira.decisive-motion")).toHaveLength(2);
  });

  it.each([
    ["atlas", '<section className="rounded-full p-6">Panel</section>'],
    ["atlas", '<section className="rounded-2xl p-6">Panel</section>'],
    ["atlas", ".panel { border-radius: 16px; }"],
    ["mochi", '<section className="rounded-[44px]">Salon</section>'],
    ["mochi", ".panel { border-radius: 3rem; }"],
    ["kira", '<section className="rounded-3xl">Panel</section>'],
  ] as const)("flags radii beyond the %s radius ladder", (character, code) => {
    const ruleIds = reviewCode(character, code).violations.map((violation) => violation.ruleId);
    expect(ruleIds).toContain(`${character}.radius-ladder`);
  });

  it.each([
    ["atlas", '<section className="rounded-lg p-6">Panel</section>'],
    ["atlas", '<span className="size-2 rounded-full" />'],
    ["atlas", ".panel { border-radius: 9px; }"],
    ["mochi", '<section className="rounded-[14px]">Salon</section>'],
    ["mochi", '<img className="avatar rounded-full" />'],
    // Round and puffed: panels up to 30px and pill controls are Mochi's own shapes.
    ["mochi", '<section className="rounded-[20px]">Salon</section>'],
    ["mochi", '<button className="rounded-full px-6">Save</button>'],
  ] as const)("accepts radii on the %s radius ladder", (character, code) => {
    const ruleIds = reviewCode(character, code).violations.map((violation) => violation.ruleId);
    expect(ruleIds).not.toContain(`${character}.radius-ladder`);
  });

  it("leaves Kira pills to kira.no-pills instead of reporting them twice", () => {
    const ruleIds = reviewCode(
      "kira",
      '<button className="rounded-full px-6">Run</button>',
    ).violations.map((violation) => violation.ruleId);
    expect(ruleIds).toContain("kira.no-pills");
    expect(ruleIds).not.toContain("kira.radius-ladder");
  });

  it.each([
    ["kira", '<button className="transition-colors duration-[120ms] ease-out">Run</button>'],
    ["kira", ".cta { transition: border-color 240ms ease-out; }"],
    ["kira", '<button className="bg-[var(--anuime-surface)] text-primary-foreground">Run</button>'],
    ["mochi", '<button className="transition duration-300 ease-in-out">Save</button>'],
    ["atlas", '<button className="transition duration-[180ms] ease-linear">Dock</button>'],
  ] as const)("accepts on-brand %s color and motion", (character, code) => {
    expect(reviewCode(character, code).violations).toEqual([]);
  });

  it.each([
    ["kira", '{/* avoid rounded-full here */}\n<button className="rounded-[5px]">Run</button>'],
    ["kira", "<p>Use rounded-full corners sparingly.</p>"],
    ["kira", '// rounded-full is banned\nconst cls = "rounded-[5px]";'],
    ["mochi", '/* sparkles, a star and more sparkle */\n<span className="mochi-pearl-bead" />'],
    ["mochi", '<ul className="items-start justify-start"><li className="self-start" /></ul>'],
    ["mochi", '<span className="motion-safe:animate-[bloom_2600ms_ease-in-out_infinite]" />'],
  ] as const)("ignores comments, visible text and look-alike words for %s", (character, code) => {
    expect(reviewCode(character, code, "expressive").violations).toEqual([]);
  });

  it.each([
    ["kira", "<p style={{ color: 'red' }}>Alert</p>", "global.token-only-color"],
    ["kira", "<button style={{ borderRadius: 9999, padding: 12 }}>Run</button>", "kira.no-pills"],
    ["atlas", "<section style={{ borderRadius: 24 }}>Panel</section>", "atlas.radius-ladder"],
    [
      "mochi",
      '<i className="animate-[shimmer_600ms_linear_infinite]" />',
      "mochi.motion-never-brisk",
    ],
    ["kira", '<i className="animate-[slash_1s_ease-out_infinite]" />', "global.two-tier"],
    ["kira", '<i className="animate-[slash_1s_ease-out_infinite]" />', "global.reduced-motion"],
  ] as const)("catches %s violation in %s", (character, code, ruleId) => {
    const ruleIds = reviewCode(character, code).violations.map((violation) => violation.ruleId);
    expect(ruleIds).toContain(ruleId);
  });

  it("keeps line numbers correct after masking comments", () => {
    const code = '/* note:\n rounded-full */\n<button className="rounded-full px-6">Run</button>';
    expect(reviewCode("kira", code).violations).toEqual([
      expect.objectContaining({ ruleId: "kira.no-pills", line: 3 }),
    ]);
  });

  it("allows expressive animation when a reduced-motion fallback is present", () => {
    const code = `
      .loader { animation: orbit 1.15s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .loader { animation: none !important; }
      }
    `;

    expect(reviewCode("mochi", code, "expressive").compliant).toBe(true);
  });

  it.each(crossContaminationCases)(
    "detects $contaminatingCharacter motifs in a $scopeCharacter-owned scope",
    ({ scopeCharacter, contaminatingCharacter, code }) => {
      const result = reviewCode(scopeCharacter, code, "workhorse", scopeCharacter);
      const ruleId = `cross-contamination.${contaminatingCharacter}-in-${scopeCharacter}`;

      expect(result).toMatchObject({
        scopeCharacter,
        compliant: false,
      });
      expect(result.violations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            ruleId,
            severity: "cross-contamination",
            fix: expect.any(String),
          }),
        ]),
      );
    },
  );

  it.each([
    ["kira", '<span className="kira-hairpin-chevron" />'],
    ["kira", "<div>{/* kira.collar focus carrier */}</div>"],
    ["mochi", '<span className="mochi-pearl-thumb" />'],
    ["mochi", "<div>{/* mochi.clasp state */}</div>"],
    ["atlas", '<span className="atlas-panel-bracket" />'],
    ["atlas", "<div>{/* atlas.lens bezel */}</div>"],
  ] as const)("does not flag legitimate %s motifs in their own scope", (character, code) => {
    const result = reviewCode(character, code, "workhorse", character);

    expect(
      result.violations.filter((violation) => violation.severity === "cross-contamination"),
    ).toEqual([]);
  });

  it("does not run cross-contamination checks without scopeCharacter", () => {
    const result = reviewCode("kira", '<span className="mochi-pearl-thumb" />');

    expect(
      result.violations.filter((violation) => violation.severity === "cross-contamination"),
    ).toEqual([]);
  });
});

describe("review contexts, token names and cast scope", () => {
  it("lets waiting indicators animate but keeps the other workhorse rules", () => {
    const spinner = `<span className="animate-spin motion-reduce:animate-none border-[var(--border)]" />`;
    expect(reviewCode("kira", spinner, "workhorse").violations.map((v) => v.ruleId)).toContain(
      "global.two-tier",
    );
    expect(reviewCode("kira", spinner, "waiting").compliant).toBe(true);
    expect(
      reviewCode(
        "kira",
        `<i className="animate-spin motion-reduce:animate-none duration-700" />`,
        "waiting",
      ).violations.map((v) => v.ruleId),
    ).toContain("kira.decisive-motion");
  });

  it("holds Atlas to linear easing", () => {
    const ids = (code: string) => reviewCode("atlas", code).violations.map((v) => v.ruleId);
    expect(ids(`<a className="transition ease-in-out duration-[180ms]" />`)).toContain(
      "atlas.deliberate-motion",
    );
    expect(ids(`<a className="transition ease-linear duration-[180ms]" />`)).toEqual([]);
  });

  it("rejects custom properties the theme does not define", () => {
    const ids = (code: string) => reviewCode("mochi", code).violations.map((v) => v.ruleId);
    expect(ids(`<p className="text-[var(--rose)]" />`)).toContain("global.unknown-token");
    expect(ids(`<p className="border-[var(--totally-made-up)]" />`)).toContain(
      "global.unknown-token",
    );
    expect(ids(`<p className="text-[var(--anuime-accent-foreground)]" />`)).toEqual([]);
    expect(ids(`<p style={{ "--gap": "4px" }} className="p-[var(--gap)]" />`)).toEqual([]);
  });

  it("flags another character's geometry inside a cast scope", () => {
    const result = reviewCode(
      "mochi",
      `<i className="skew-x-[-18deg] bg-[linear-gradient(114deg,var(--border),transparent)]" />`,
      "workhorse",
      "mochi",
    );
    expect(result.violations.map((v) => v.ruleId)).toContain("cross-contamination.kira-in-mochi");
  });
});
