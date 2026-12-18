import { describe, expect, it } from "vitest";

import { getScopedThemeCss } from "./theme-scope";

describe("getScopedThemeCss", () => {
  it("scopes a character theme to its data-character selector", () => {
    const css = getScopedThemeCss("anuime-theme-kira", {
      theme: {
        "font-sans": "Space Grotesk",
        radius: "0.3125rem",
        "anuime-directional-axis": "114deg",
      },
      light: { background: "#f7f5fa", "anuime-accent": "#0aa3c2" },
      dark: { background: "#171226" },
    });

    expect(css).toEqual({
      '[data-character="kira"]': {
        "--radius": "0.3125rem",
        "--anuime-directional-axis": "114deg",
        "--background": "#f7f5fa",
        "--anuime-accent": "#0aa3c2",
        "font-family": "Space Grotesk",
      },
      '.dark [data-character="kira"], [data-character="kira"].dark': {
        "--background": "#171226",
      },
    });
  });

  it("leaves non-character themes alone", () => {
    expect(getScopedThemeCss("custom-theme", { light: { background: "#fff" } })).toBeUndefined();
    expect(getScopedThemeCss("anuime-theme-kira", undefined)).toBeUndefined();
  });
});
