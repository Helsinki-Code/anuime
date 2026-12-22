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
  typography: { body: string; display: string; technical: string; packages: readonly string[] };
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
      body: "Space Grotesk Variable",
      display: "Space Grotesk Variable",
      technical: technicalFont,
      packages: ["@fontsource-variable/space-grotesk", technicalPackage],
    },
    geometry: { radius: 4, motif: "signal-cut", panel: "Angular frames with cyan circuit focus" },
    palettes: {
      light: {
        sky: "#c7c5e7",
        horizon: "#eae7f4",
        surface: "#f7f5ff",
        structure: "#80779e",
        accent: "#663bb7",
        secondary: "#087e8b",
        text: "#231b38",
      },
      dark: {
        sky: "#100e24",
        horizon: "#3c285e",
        surface: "#1c1730",
        structure: "#64517f",
        accent: "#b99af7",
        secondary: "#74e3ec",
        text: "#f5f1ff",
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
      body: "Karla Variable",
      display: "Cormorant Garamond Variable",
      technical: technicalFont,
      packages: [
        "@fontsource-variable/karla",
        "@fontsource-variable/cormorant-garamond",
        technicalPackage,
      ],
    },
    geometry: {
      radius: 14,
      motif: "dream-cache",
      panel: "Folded ivory panels with pearl progress and rose feedback",
    },
    palettes: {
      light: {
        sky: "#e7d5e3",
        horizon: "#faf0de",
        surface: "#fff9f0",
        structure: "#b9a58c",
        accent: "#934c6c",
        secondary: "#857050",
        text: "#422d42",
      },
      dark: {
        sky: "#231a30",
        horizon: "#63445e",
        surface: "#332338",
        structure: "#977988",
        accent: "#f2afc5",
        secondary: "#dcc59f",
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
      body: "Archivo Variable",
      display: "Archivo Variable",
      technical: technicalFont,
      packages: ["@fontsource-variable/archivo", technicalPackage],
    },
    geometry: {
      radius: 2,
      motif: "gridforge",
      panel: "Docked panels, ruled grids, and cobalt instrumentation",
    },
    palettes: {
      light: {
        sky: "#c4d4e0",
        horizon: "#e9eff1",
        surface: "#f2f5f6",
        structure: "#8194a9",
        accent: "#215db5",
        secondary: "#53738a",
        text: "#192c42",
      },
      dark: {
        sky: "#0c1929",
        horizon: "#233f60",
        surface: "#16263c",
        structure: "#506b8d",
        accent: "#83b5ff",
        secondary: "#9ebacd",
        text: "#edf4ff",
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
    "--world-display-font": `"${world.typography.display}", ${world.id === "mochi" ? "serif" : "sans-serif"}`,
    "--world-mono-font": `"${world.typography.technical}", monospace`,
    "--world-feedback-duration": `${world.motion.feedbackMs}ms`,
  };
}
