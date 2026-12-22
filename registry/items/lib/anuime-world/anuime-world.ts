/** World contracts: plain data and CSS values, with no rendering code or dependencies. */
export const worldIds = ["kira", "mochi", "atlas"] as const;
export type WorldId = (typeof worldIds)[number];
export type ExperienceMode = "cinematic" | "still";
export type WorldTheme = "light" | "dark";

export interface ExperiencePreferences {
  version: 1;
  mode: ExperienceMode;
  characterVisible: boolean;
  paused: boolean;
  sound: boolean;
}

export interface WorldPalette {
  sky: string;
  horizon: string;
  surface: string;
  structure: string;
  accent: string;
  secondary: string;
  text: string;
}

export interface WorldAsset {
  src: string;
  version: string;
  status: "draft" | "approved";
}

export interface WorldDefinition {
  version: 1;
  id: WorldId;
  name: string;
  character: string;
  description: string;
  location: string;
  flagship: { name: string; task: string; action: string; confirmation: string };
  typography: {
    body: string;
    display: string;
    technical: string;
    /** npm packages that hold the fonts. */
    packages: readonly string[];
    /** Stylesheets to import from those packages: the Latin files of the weights in use. */
    stylesheets: readonly string[];
  };
  geometry: { radius: number; motif: string; panel: string };
  palettes: Record<WorldTheme, WorldPalette>;
  assets: {
    portrait: string;
    reference: string;
    /** The drawing a stage shows when the page does not name another one. */
    fallback: WorldAsset;
    environment: WorldAsset | null;
  };
  motion: { entryMs: number; feedbackMs: number; description: string };
}

const technicalFont = "JetBrains Mono Variable";
const technicalPackage = "@fontsource-variable/jetbrains-mono";

function assets(id: WorldId): WorldDefinition["assets"] {
  return {
    portrait: `/characters/cast/${id}1.webp`,
    reference: `/characters/concepts/${id}-weapon-sheet.webp`,
    fallback: { src: `/characters/cast/${id}1.webp`, version: "2", status: "draft" },
    environment: null,
  };
}

export const worlds: Record<WorldId, WorldDefinition> = {
  kira: {
    version: 1,
    id: "kira",
    name: "Signal District",
    character: "Kira",
    description: "Above the rain, every signal has a purpose.",
    location: "Rooftop command station",
    flagship: {
      name: "Mission Control",
      task: "Prepare a release, review its signals, and deploy.",
      action: "Deploy release",
      confirmation: "Release deployed. All signals clear.",
    },
    typography: {
      body: "Inter Variable",
      display: "Inter Variable",
      technical: technicalFont,
      packages: ["@fontsource-variable/inter", technicalPackage],
      stylesheets: ["@fontsource-variable/inter", technicalPackage],
    },
    geometry: { radius: 4, motif: "signal-cut", panel: "Black lacquer frames with a violet edge" },
    palettes: {
      light: {
        sky: "#eaeef6",
        horizon: "#dfe2ec",
        surface: "#ffffff",
        structure: "#777a8c",
        accent: "#6a35d9",
        secondary: "#5b5a70",
        text: "#100e24",
      },
      dark: {
        sky: "#0b0b14",
        horizon: "#25252d",
        surface: "#101018",
        structure: "#6d6f7c",
        accent: "#a78bfa",
        secondary: "#c9cbd6",
        text: "#ececf2",
      },
    },
    assets: assets("kira"),
    motion: {
      entryMs: 650,
      feedbackMs: 140,
      description: "Short decisive traces; rain and distant city signals",
    },
  },
  mochi: {
    version: 1,
    id: "mochi",
    name: "Dream Atelier",
    character: "Mochi",
    description: "A quiet place to give your next idea a little magic.",
    location: "Moon garden studio",
    flagship: {
      name: "Creative Sanctuary",
      task: "Collect an idea, shape a project, and publish your work.",
      action: "Publish collection",
      confirmation: "Your collection is ready to share.",
    },
    typography: {
      body: "Zen Maru Gothic",
      display: "Zen Maru Gothic",
      technical: technicalFont,
      packages: ["@fontsource/zen-maru-gothic", technicalPackage],
      stylesheets: [
        "@fontsource/zen-maru-gothic/latin-500.css",
        "@fontsource/zen-maru-gothic/latin-700.css",
        "@fontsource/zen-maru-gothic/latin-900.css",
        technicalPackage,
      ],
    },
    geometry: {
      radius: 14,
      motif: "dream-cache",
      panel: "Soft cream panels with pearl progress and sakura feedback",
    },
    palettes: {
      light: {
        sky: "#fff4e9",
        horizon: "#fbdce6",
        surface: "#fffdfa",
        structure: "#94748c",
        accent: "#a23a68",
        secondary: "#76556f",
        text: "#4a2a44",
      },
      dark: {
        sky: "#1c1b3f",
        horizon: "#3d2a55",
        surface: "#2d2a61",
        structure: "#968fb2",
        accent: "#f2afc5",
        secondary: "#c7b8ea",
        text: "#fff4e9",
      },
    },
    assets: assets("mochi"),
    motion: {
      entryMs: 850,
      feedbackMs: 180,
      description: "Soft unfolding panels; floating keepsakes and fabric",
    },
  },
  atlas: {
    version: 1,
    id: "atlas",
    name: "Architect Hangar",
    character: "Atlas",
    description: "Make room for systems that hold together.",
    location: "Workshop observation deck",
    flagship: {
      name: "Operations Deck",
      task: "Inspect service health, prioritize a queue, and resolve a task.",
      action: "Resolve task",
      confirmation: "Task resolved. Systems operating normally.",
    },
    typography: {
      body: "Barlow",
      display: "Barlow Condensed",
      technical: technicalFont,
      packages: ["@fontsource/barlow", "@fontsource/barlow-condensed", technicalPackage],
      stylesheets: [
        "@fontsource/barlow/latin-500.css",
        "@fontsource/barlow/latin-600.css",
        "@fontsource/barlow/latin-700.css",
        "@fontsource/barlow-condensed/latin-600.css",
        "@fontsource/barlow-condensed/latin-700.css",
        technicalPackage,
      ],
    },
    geometry: {
      radius: 2,
      motif: "gridforge",
      panel: "Docked plates, ruled grids, and cyan instruments",
    },
    palettes: {
      light: {
        sky: "#aebfca",
        horizon: "#d7e1e7",
        surface: "#eaf0f3",
        structure: "#476478",
        accent: "#1a4a92",
        secondary: "#3c4d5b",
        text: "#17202b",
      },
      dark: {
        sky: "#12181f",
        horizon: "#2a3543",
        surface: "#1f2733",
        structure: "#7f93a3",
        accent: "#7fb0f2",
        secondary: "#5ad1e6",
        text: "#e6eef3",
      },
    },
    assets: assets("atlas"),
    motion: {
      entryMs: 700,
      feedbackMs: 120,
      description: "Measured docking transitions; slow machinery and drafting displays",
    },
  },
};

export function isWorldId(value: unknown): value is WorldId {
  return typeof value === "string" && worldIds.some((id) => id === value);
}

export function defaultExperiencePreferences(): ExperiencePreferences {
  return {
    version: 1,
    mode: "cinematic",
    characterVisible: true,
    paused: false,
    sound: false,
  };
}

/** Accept only known, correctly typed fields from untrusted storage or imports. */
export function parseExperiencePreferences(value: unknown): ExperiencePreferences {
  const result = defaultExperiencePreferences();
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  const input: Record<string, unknown> = Object.fromEntries(Object.entries(value));
  if (input.version !== 1) return result;
  if (input.mode === "cinematic" || input.mode === "still") result.mode = input.mode;
  for (const key of ["characterVisible", "paused", "sound"] as const) {
    if (typeof input[key] === "boolean") result[key] = input[key];
  }
  return result;
}

/** Accessibility settings and page visibility override preferences without overwriting them. */
export function resolveExperience(
  preferences: ExperiencePreferences,
  conditions: { reducedMotion: boolean; visible: boolean },
) {
  const mode = conditions.reducedMotion ? "still" : preferences.mode;
  return {
    mode,
    animate: mode !== "still" && !preferences.paused && conditions.visible,
    characterVisible: preferences.characterVisible,
    sound: preferences.sound && conditions.visible && !preferences.paused,
  };
}

/**
 * Scene colours that have a matching theme token. Sky and horizon are scene-only: no theme
 * token describes them.
 */
export const worldThemeTokens = {
  surface: "--anuime-surface",
  structure: "--anuime-border-strong",
  accent: "--anuime-accent",
  secondary: "--anuime-secondary-accent",
  text: "--foreground",
} as const satisfies Partial<Record<keyof WorldPalette, `--${string}`>>;

export interface WorldCssVariableOptions {
  /**
   * "theme" (default) reads the installed character theme where a matching token exists and
   * falls back to the scene colour. "scene" always uses the scene's own colours, for a stage
   * whose light or dark mode differs from the page around it.
   */
  colors?: "theme" | "scene";
}

export function worldCssVariables(
  world: WorldDefinition,
  theme: WorldTheme,
  options: WorldCssVariableOptions = {},
): Record<`--world-${string}`, string> {
  const palette = world.palettes[theme];
  const color = (role: keyof WorldPalette) => {
    const token =
      options.colors === "scene" || !(role in worldThemeTokens)
        ? undefined
        : worldThemeTokens[role as keyof typeof worldThemeTokens];
    return token ? `var(${token}, ${palette[role]})` : palette[role];
  };
  return {
    "--world-sky": color("sky"),
    "--world-horizon": color("horizon"),
    "--world-surface": color("surface"),
    "--world-structure": color("structure"),
    "--world-accent": color("accent"),
    "--world-secondary": color("secondary"),
    "--world-text": color("text"),
    "--world-radius": `${world.geometry.radius}px`,
    "--world-font": `"${world.typography.body}", sans-serif`,
    "--world-display-font": `"${world.typography.display}", sans-serif`,
    "--world-mono-font": `"${world.typography.technical}", monospace`,
    "--world-feedback-duration": `${world.motion.feedbackMs}ms`,
  };
}
