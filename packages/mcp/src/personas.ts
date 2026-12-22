import { getRegistryItem, listComponentItems, readDesignSpec } from "./repository.js";
import {
  type CastAssignments,
  type CastResult,
  CastResultSchema,
  type CharacterId,
  CharacterIdSchema,
  type PersonaPack,
  PersonaPackSchema,
} from "./schema.js";

type ThemeSpec = {
  specVersion: string;
  characters: Record<
    CharacterId,
    {
      characterAdjective: string;
      geometry: {
        controlHeightPx: number;
        compactControlHeightPx: number;
        radiusLadderPx: Record<string, number>;
        directionalAxisDeg?: number;
        transitionStyle: string;
        generalTransitionMs: number;
      };
      themes: Record<"light" | "dark", { declaredTokens: { name: string; value: string }[] }>;
    }
  >;
};

type LawSpec = {
  characters: Record<
    CharacterId,
    {
      motifLaws: {
        id: string;
        artifact: string;
        geometry: { name: string; prototype: string };
        componentCarriers: string[];
      }[];
      constraints: { id: string; rule: string }[];
      forbidden: string[];
    }
  >;
};

type MotionSpec = {
  characters: Record<
    CharacterId,
    {
      expressiveMoments: Record<
        "loader" | "textReveal" | "success" | "empty",
        { name: string; tier: string; reducedMotionFallback: string }
      >;
    }
  >;
};

const characterFocus: Record<CharacterId, string> = {
  kira: "A 2px violet outline, or the collar ring plus circuit stem traced in 240ms, then settled.",
  mochi: "Sakura veil localized at the interaction point; breathe gently, then settle.",
  atlas: "A solid 2 to 3px outline, or four panel brackets that dock around the control in 180ms.",
};

type CharacterItemsSpec = Record<
  "specials" | "signature" | "powers",
  Record<CharacterId, string[]> & { all?: string[] }
>;

/** The component to install for each moment. */
const momentItems: Record<CharacterId, Record<"loader" | "success" | "empty", string>> = {
  kira: { loader: "cut-loader", success: "cut-button", empty: "empty-state" },
  mochi: { loader: "orbit-loader", success: "wish-button", empty: "empty-state" },
  atlas: { loader: "bridge-loader", success: "build-button", empty: "empty-state" },
};

const momentKind = { loader: "loader", success: "success", empty: "empty-state" } as const;

/** Item names go out without the shared prefix, which `itemPrefix` states once. */
const itemPrefix = "anuime-";
const shortName = (name: string) => name.replace(/^anuime-/u, "");

type CharacterSummary = {
  id: CharacterId;
  adjective: string;
  themeItem: string;
  personaTool: CharacterId;
};

export function listCharacters(): CharacterSummary[] {
  const themes = readDesignSpec<ThemeSpec>("themes.json");
  return CharacterIdSchema.options.map((id) => ({
    id,
    adjective: themes.characters[id].characterAdjective,
    themeItem: `anuime-theme-${id}`,
    personaTool: id,
  }));
}

export function getPersonaPack(character: CharacterId): PersonaPack {
  const themes = readDesignSpec<ThemeSpec>("themes.json");
  const laws = readDesignSpec<LawSpec>("laws.json");
  const motion = readDesignSpec<MotionSpec>("motion.json");
  const characterThemes = themes.characters[character];
  const characterLaws = laws.characters[character];
  const own = readDesignSpec<CharacterItemsSpec>("character-items.json");
  const owned = new Set(
    [own.specials, own.signature, own.powers].flatMap((group) => Object.values(group).flat()),
  );
  const workhorseItems = listComponentItems()
    .map((item) => item.name)
    .filter((name) => !owned.has(name))
    .map(shortName);
  // Eight specials and eight signature components belong to this character, and three to all.
  const expressiveItems = own.specials[character].map(shortName);
  const signatureItems = [...own.signature[character], ...(own.signature.all ?? [])].map(shortName);
  // Six powers belong to this character, and three to all of them.
  const powerItems = [...own.powers[character], ...(own.powers.all ?? [])].map(shortName);
  const moments = motion.characters[character].expressiveMoments;
  const preliminary = {
    schemaVersion: "anuime.persona.v2" as const,
    specVersion: themes.specVersion,
    character,
    adjective: characterThemes.characterAdjective,
    goldenDirective:
      "Install what exists in the registry; hand-write only what doesn't, under these laws." as const,
    tokenLadders: getTokenLadders(character, characterThemes.themes),
    motifLaws: characterLaws.motifLaws.map((law) => ({
      id: law.id,
      artifact: law.artifact,
      geometry: `${law.geometry.name}: ${law.geometry.prototype}`,
      carriers: law.componentCarriers,
    })),
    forbidden: [
      ...characterLaws.forbidden,
      ...characterLaws.constraints.map((constraint) => `${constraint.id}: ${constraint.rule}`),
    ],
    layoutPhysics: {
      ...pickLayoutPhysics(characterThemes.geometry),
      focusMechanism: characterFocus[character],
    },
    componentCli: {
      commandTemplate: "npx anuime add {item}",
      themeItem: `anuime-theme-${character}`,
      itemPrefix,
      workhorseItems,
      expressiveItems,
      signatureItems,
      powerItems,
    },
    expressiveMoments: {
      allowedOnlyFor: ["waiting", "transition", "success", "empty/waiting ambient"],
      reducedMotionRule:
        "Every expressive implementation must include @media (prefers-reduced-motion: reduce), disable animation, and preserve a recognizable static state.",
      items: (["loader", "success", "empty"] as const).map((kind) => ({
        kind: momentKind[kind],
        registryItem: momentItems[character][kind],
        usage: `tier ${moments[kind].tier}; still: ${moments[kind].reducedMotionFallback}`,
      })),
    },
  };
  const estimatedTokens = Math.ceil(JSON.stringify(preliminary).length / 4);

  return PersonaPackSchema.parse({ ...preliminary, estimatedTokens });
}

/** The numbers a persona pack has room for. Curves and ranges are in its laws. */
function pickLayoutPhysics(geometry: ThemeSpec["characters"][CharacterId]["geometry"]) {
  return {
    controlHeightPx: geometry.controlHeightPx,
    compactControlHeightPx: geometry.compactControlHeightPx,
    radiusLadderPx: geometry.radiusLadderPx,
    ...(geometry.directionalAxisDeg ? { directionalAxisDeg: geometry.directionalAxisDeg } : {}),
    transitionStyle: geometry.transitionStyle,
    generalTransitionMs: geometry.generalTransitionMs,
  };
}

// The roles a hand-written component needs. The full set is one call away:
// get_component("anuime-theme-<character>") returns every token.
const ladderKeys = [
  "background",
  "foreground",
  "anuime-surface",
  "anuime-subtle",
  "border",
  "anuime-border-strong",
  "muted-foreground",
  "primary",
  "anuime-accent",
  "anuime-accent-foreground",
  "anuime-secondary-accent",
  "destructive",
] as const;

/**
 * Token ladders under the names the theme really installs (`--anuime-accent`,
 * `--muted-foreground`, ...), with the same keys in light and dark. The design
 * boards use their own shorthand (`--rose`, `--muted-fg`), which is not valid
 * in a project, so it is only a fallback when the theme item is unavailable.
 */
function getTokenLadders(
  character: CharacterId,
  boards: Record<"light" | "dark", { declaredTokens: { name: string; value: string }[] }>,
): Record<"light" | "dark", Record<string, string>> {
  const cssVars = getRegistryItem(`anuime-theme-${character}`)?.cssVars;
  if (cssVars?.light && cssVars.dark) {
    const light = cssVars.light;
    // A dark theme only lists what changes; carry the light value for the rest.
    const dark = { ...light, ...cssVars.dark };
    const toLadder = (vars: Record<string, string>) =>
      Object.fromEntries(
        ladderKeys.filter((key) => vars[key] !== undefined).map((key) => [`--${key}`, vars[key]]),
      );
    return { light: toLadder(light), dark: toLadder(dark) };
  }

  const fromBoard = (mode: "light" | "dark") =>
    Object.fromEntries(boards[mode].declaredTokens.map(({ name, value }) => [name, value]));
  return { light: fromBoard("light"), dark: fromBoard("dark") };
}

/** `/app/`, `/app` and ` /app ` are the same owner scope. */
export function normalizeCastPath(path: string): string {
  const trimmed = path.trim().replace(/\/+/gu, "/");
  return trimmed.length > 1 ? trimmed.replace(/\/$/u, "") : trimmed;
}

export function castCharacters(assignments: CastAssignments, intent?: string): CastResult {
  const normalized = new Map<string, { character: CharacterId; sources: string[] }>();
  const warnings: string[] = [];

  for (const [path, character] of Object.entries(assignments)) {
    const key = normalizeCastPath(path);
    const existing = normalized.get(key);
    if (!existing) {
      normalized.set(key, { character, sources: [path] });
    } else if (existing.character === character) {
      existing.sources.push(path);
      warnings.push(
        `"${path}" and "${existing.sources[0]}" are the same scope; merged into "${key}".`,
      );
    } else {
      throw new Error(
        `"${path}" and "${existing.sources[0]}" are the same scope ("${key}") but are assigned to ${character} and ${existing.character}. Give each scope one owner.`,
      );
    }
  }

  const scopes = [...normalized.entries()].map(([path, { character }]) => ({ path, character }));
  for (const child of scopes) {
    const parent = scopes
      .filter(
        (candidate) =>
          candidate.path !== child.path &&
          candidate.path.startsWith("/") &&
          child.path.startsWith(candidate.path === "/" ? "/" : `${candidate.path}/`),
      )
      .toSorted((left, right) => right.path.length - left.path.length)[0];
    if (parent && parent.character !== child.character) {
      warnings.push(
        `"${child.path}" (${child.character}) sits inside "${parent.path}" (${parent.character}). The nested scope wins: wrap it in data-character="${child.character}".`,
      );
    }
  }

  const uniqueCharacters = [...new Set(scopes.map((scope) => scope.character))];
  if (uniqueCharacters.length < 2) {
    throw new Error("cast requires at least two distinct characters.");
  }

  return CastResultSchema.parse({
    schemaVersion: "anuime.cast.v2",
    assignments: Object.fromEntries(scopes.map((scope) => [scope.path, scope.character])),
    characters: uniqueCharacters,
    ...(intent ? { intent } : {}),
    scopes: scopes.map(({ path, character }) => ({
      path,
      character,
      themeItem: `anuime-theme-${character}`,
      scopeAttribute: `data-character="${character}"`,
      guidance: `Install anuime-theme-${character}, wrap ${path} in an element with data-character="${character}", and review its code with anuime_review character "${character}".`,
    })),
    warnings,
    compositionRules: [
      "Assign one character as the structural owner of each component; do not average geometries.",
      "A secondary character may contribute tokenized state or accent roles only where both persona laws permit it.",
      "Keep workhorses abstract. Persona power assemblies remain limited to waiting and transition states.",
      "Install every available registry primitive before hand-writing gaps.",
      "Run anuime_review once per structural owner and resolve every error before shipping.",
    ],
    personaPacks: uniqueCharacters.map(getPersonaPack),
  });
}
