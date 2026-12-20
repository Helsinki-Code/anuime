import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import type { PublicCreatorCharacter } from "@/creators/public.server";

export function CreatorCard({ character }: { character: PublicCreatorCharacter }) {
  return (
    <Link
      to="/creators/$slug"
      params={{ slug: character.slug }}
      className="cr-card"
      style={{ "--card-accent": character.page.accent } as CSSProperties}
    >
      <img src={character.page.hero} alt={character.name} loading="lazy" />
      <span>
        <b>{character.name}</b>
        <small>
          by {character.creator} · ${character.priceCents / 100}
        </small>
      </span>
    </Link>
  );
}
