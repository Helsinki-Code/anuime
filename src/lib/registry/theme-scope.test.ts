import { describe, expect, it } from "vitest";

import { getScopedThemeCss } from "./theme-scope";

describe("getScopedThemeCss", () => {
  it("scopes a character theme to its data-character selector", () => {
    const css = getScopedThemeCss("anuime-theme-kira", {
      theme: {
        "font-sans": "Inter",
        radius: "0.3125rem",
        "anuime-directional-axis": "114deg",
      },
      light: { background: "#eaeef6", "anuime-accent": "#8b5cf6" },
      dark: { background: "#0b0b14" },
    });

    expect(css).toEqual({
      '[data-character="kira"]': {
        "--radius": "0.3125rem",
        "--anuime-directional-axis": "114deg",
        "--background": "#eaeef6",
        "--anuime-accent": "#8b5cf6",
        "font-family": "Inter",
      },
      '.dark [data-character="kira"], [data-character="kira"].dark': {
        "--background": "#0b0b14",
      },
    });
  });

  it("leaves non-character themes alone", () => {
    expect(getScopedThemeCss("custom-theme", { light: { background: "#fff" } })).toBeUndefined();
    expect(getScopedThemeCss("anuime-theme-kira", undefined)).toBeUndefined();
  });
});
