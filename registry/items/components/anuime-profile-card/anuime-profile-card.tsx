"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeProfileCardOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  name: string;
  detail?: ReactNode;
  src: string;
  /** What the picture shows. */
  alt: string;
  /** `cover` fills the space and may trim the edges. `contain` always shows the whole picture. */
  fit?: "cover" | "contain";
  followLabel?: string;
  followingLabel?: string;
  following?: boolean;
  defaultFollowing?: boolean;
  onFollowingChange?: (following: boolean) => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeProfileCardProps = AnuimeProfileCardOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeProfileCardOwnProps>;

const css = `
.anuime-profile{width:100%;max-width:280px;overflow:hidden;color:var(--foreground)}
.anuime-profile__picture{display:block;width:100%;height:210px;object-fit:cover;object-position:50% 20%;background:var(--part-well)}
.anuime-profile__picture[data-fit="contain"]{object-fit:contain;object-position:50% 100%;padding-top:12px}
.anuime-profile__text{display:grid;gap:2px;padding:18px 20px 20px}
.anuime-profile__name{margin:0;font-size:18px;font-weight:600;line-height:1.3}
.anuime-profile__detail{margin:0 0 14px;color:var(--part-mute);font-size:15px}
.anuime-profile__text .anuime-button{width:100%}
.anuime-profile[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-profile[data-character="kira"] .anuime-profile__picture{background:color-mix(in oklab,var(--foreground) 24%,var(--popover))}
.anuime-profile[data-character="atlas"] .anuime-profile__picture{background:color-mix(in oklab,var(--foreground) 22%,var(--popover))}
.anuime-profile[data-character="mochi"]{border-radius:30px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-profile[data-character="mochi"] .anuime-profile__picture{background:color-mix(in oklab,var(--accent) 26%,var(--popover))}
.anuime-profile[data-character="mochi"] .anuime-profile__name{font-size:21px;font-weight:700}
.anuime-profile[data-character="atlas"]{background:var(--part-face)}
.anuime-profile[data-character="atlas"] .anuime-profile__name{font-family:var(--anuime-heading-font,inherit);font-size:26px;font-weight:700;line-height:1.1}
`;

/** Who someone is, with one button that stays pressed. */
export function AnuimeProfileCard({
  character = anuimeCharacter("kira"),
  recipe,
  name,
  detail,
  src,
  alt,
  fit = "cover",
  followLabel = "Follow",
  followingLabel = "Following",
  following,
  defaultFollowing = false,
  onFollowingChange,
  className = "",
  ...props
}: AnuimeProfileCardProps) {
  const [on, setOn] = useAnuimeValue(following, defaultFollowing, onFollowingChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "profile-card");
  return (
    <>
      <AnuimeStyle name="profile-card" css={css} />
      <article
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="profile-card"
        className={`anuime-part anuime-profile ${className}`}
      >
        <img src={src} alt={alt} data-fit={fit} className="anuime-profile__picture" />
        <div className="anuime-profile__text">
          <h3 className="anuime-profile__name">{name}</h3>
          {detail ? <p className="anuime-profile__detail">{detail}</p> : null}
          <AnuimeButton
            character={character}
            recipe={recipe}
            variant={on ? "secondary" : "primary"}
            aria-pressed={on}
            aria-label={`${followLabel} ${name}`}
            className="w-full"
            onClick={() => setOn(!on)}
          >
            {on ? followingLabel : followLabel}
          </AnuimeButton>
        </div>
      </article>
    </>
  );
}
