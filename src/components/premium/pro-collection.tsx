import { useState } from "react";

import type { CharacterId } from "@/lib/anuime/characters";
import { proScreens, screensFor } from "@/lib/anuime/pro-screens";

import { ProScreenView } from "./pro-screen";

const characters: CharacterId[] = ["kira", "mochi", "atlas"];
const names: Record<CharacterId, string> = { kira: "Kira", mochi: "Mochi", atlas: "Atlas" };

/** Browse one Pro collection: pick a screen, then view it in one system or all three. */
export function ProCollection({ collection }: { collection: string }) {
  const screens = screensFor(collection);
  const [index, setIndex] = useState(0);
  const [character, setCharacter] = useState<CharacterId | "compare">("compare");
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const screen = screens[Math.min(index, screens.length - 1)];
  if (!screen) return null;
  return (
    <section className="pro-collection" aria-label={`${collection} screens`}>
      <div className="premium-toolbar" role="toolbar" aria-label="Screen controls">
        <div role="group" aria-label="Screen">
          {screens.map((item, i) => (
            <button
              key={item.title}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {item.title}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Character system">
          {(["compare", ...characters] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={character === key}
              onClick={() => setCharacter(key)}
            >
              {key === "compare" ? "All three" : names[key]}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Lighting">
          {(["dark", "light"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              {key === "dark" ? "Night" : "Day"}
            </button>
          ))}
        </div>
      </div>
      <div className="pro-variants" data-compare={character === "compare" || undefined}>
        {(character === "compare" ? characters : [character]).map((c) => (
          <figure key={`${c}-${screen.title}`}>
            <figcaption>{names[c]}</figcaption>
            <ProScreenView screen={screen} character={c} mode={mode} />
          </figure>
        ))}
      </div>
    </section>
  );
}

export const proVariantCount = proScreens.length * characters.length;
