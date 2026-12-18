type CssVarSet = Record<string, string>;

type ThemeCssVars = {
  theme?: CssVarSet;
  light?: CssVarSet;
  dark?: CssVarSet;
};

type ScopedThemeCss = Record<string, Record<string, string>>;

const characterThemeName = /^anuime-theme-([a-z]+)$/u;

/**
 * shadcn writes a theme's cssVars to `:root` and `.dark`, and never overwrites
 * keys that already exist. Two character themes in one project therefore
 * collide: the second one changes nothing. This derives a second copy of the
 * theme scoped to `[data-character="<id>"]`, which every AnUIme component sets
 * on its root, so characters can be mixed per route or per component.
 */
export function getScopedThemeCss(
  name: string,
  cssVars: ThemeCssVars | undefined,
): ScopedThemeCss | undefined {
  const character = characterThemeName.exec(name)?.[1];
  if (!character || !cssVars) return undefined;

  const scope = `[data-character="${character}"]`;
  const light = {
    ...toDeclarations(pickRuntimeThemeVars(cssVars.theme)),
    ...toDeclarations(cssVars.light),
    ...scopedFont(cssVars.theme),
  };
  const dark = toDeclarations(cssVars.dark);
  const css: ScopedThemeCss = {};

  if (Object.keys(light).length > 0) css[scope] = light;
  if (Object.keys(dark).length > 0) css[`.dark ${scope}, ${scope}.dark`] = dark;

  return Object.keys(css).length > 0 ? css : undefined;
}

// Tailwind inlines `--font-*` theme values into its utilities, so overriding the
// variables in a scope changes nothing. Setting font-family on the scope itself
// does: text inside a character's component inherits that character's typeface.
function scopedFont(theme: CssVarSet | undefined): Record<string, string> {
  const sans = theme?.["font-sans"];
  return sans ? { "font-family": sans } : {};
}

function pickRuntimeThemeVars(theme: CssVarSet | undefined): CssVarSet {
  return Object.fromEntries(
    Object.entries(theme ?? {}).filter(([key]) => key === "radius" || key.startsWith("anuime-")),
  );
}

function toDeclarations(vars: CssVarSet | undefined): Record<string, string> {
  return Object.fromEntries(Object.entries(vars ?? {}).map(([key, value]) => [`--${key}`, value]));
}
