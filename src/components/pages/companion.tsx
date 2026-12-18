import type { CSSProperties } from "react";

import type { CharacterId } from "@/lib/anuime/characters";
import { conceptArt, type ConceptExpression } from "@/lib/anuime/concept-art";

/**
 * A small portrait of the active character, docked in a corner the way the mockups show her
 * watching the page. Decorative: the line it says is repeated in text nearby when it matters.
 */
export function CompanionBust({
  character,
  line,
  expression,
  size = 72,
  className = "",
  nod = false,
}: {
  character: CharacterId;
  line?: string | null;
  expression?: ConceptExpression;
  size?: number;
  className?: string;
  nod?: boolean;
}) {
  const face = expression ?? conceptArt[character].companion;
  return (
    <div
      className={`companion-bust ${className}`}
      data-character={character}
      data-nod={nod ? "" : undefined}
      style={{ "--bust-size": `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      {line ? <span className="companion-bubble">{line}</span> : null}
      <img src={face.src} alt="" width={size} height={size} loading="lazy" decoding="async" />
    </div>
  );
}
