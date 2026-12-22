import type { CharacterId } from "@/lib/anuime/characters";
import { conceptArt } from "@/lib/anuime/concept-art";

import "./character-scene.css";

/**
 * A character's painted scene, filling a tall panel. Day and night follow the site theme; the
 * hidden one is lazy, so the browser never fetches it. Mochi and Atlas always show both hands:
 * where the panel is taller than the painting, its top fades into the scene's own colour.
 * Kira's painting is a portrait, so it fills the panel and keeps her face in the middle.
 */
export function CharacterScene({ character }: { character: CharacterId }) {
  const { day, night } = conceptArt[character].scene;
  return (
    <div className="character-scene" data-character={character}>
      <img className="character-scene-day" src={day} alt="" loading="lazy" />
      <img className="character-scene-night" src={night} alt="" loading="lazy" />
    </div>
  );
}
