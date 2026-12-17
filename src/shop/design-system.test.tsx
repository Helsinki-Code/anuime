import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { AnuimeCheckoutSection } from "../../registry/items/blocks/anuime-checkout-section/anuime-checkout-section";
import { AnuimePricingCardsSection } from "../../registry/items/blocks/anuime-pricing-cards-section/anuime-pricing-cards-section";
import { AnuimeSignInSection } from "../../registry/items/blocks/anuime-sign-in-section/anuime-sign-in-section";
import { themes } from "./catalog";
import { TemplatePreview } from "./TemplatePreview";

for (const character of themes) {
  it("composes " + character + " blocks without duplicate IDs", () => {
    const markup = renderToStaticMarkup(
      <>
        {[1, 2].map((n) => (
          <div key={n}>
            <AnuimeSignInSection character={character} />
            <AnuimePricingCardsSection character={character} />
            <AnuimeCheckoutSection character={character} />
          </div>
        ))}
      </>,
    );
    const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(markup.match(/type="submit"/g)).toHaveLength(4);
    expect(markup).toContain('data-character="' + character + '"');
  });
  it("uses only " + character + " controls in its interactive product preview", () => {
    const markup = renderToStaticMarkup(<TemplatePreview character={character} />);
    const systems = Array.from(markup.matchAll(/data-character="([^"]+)"/g), (m) => m[1]);
    expect(systems.length).toBeGreaterThan(2);
    expect(new Set(systems)).toEqual(new Set([character]));
  });
}
