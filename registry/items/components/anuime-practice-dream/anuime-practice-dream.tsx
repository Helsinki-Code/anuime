"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimePracticeDreamProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title?: ReactNode;
  children?: ReactNode;
  actionLabel?: ReactNode;
  onAction?: () => void;
  /** A quieter way out. Leave it out and only the main one shows. */
  leaveLabel?: ReactNode;
  onLeave?: () => void;
  /** The face over the edge of the panel. Change it as the mood changes. */
  image?: string;
  /** Describes the face. Leave it empty when it is only decoration. */
  imageAlt?: string;
};

const css = `
.anuime-practice-dream{position:relative;width:100%;max-width:570px;padding-top:112px;color:var(--foreground)}
.anuime-practice-dream[data-character="mochi"] .anuime-practice-dream__face{position:absolute;top:0;right:9%;z-index:1;width:156px;height:156px;overflow:hidden;border-radius:50%;background:var(--accent);box-shadow:0 0 0 6px var(--popover),0 12px 26px color-mix(in oklab,black 20%,transparent)}
.anuime-practice-dream__face>img{display:block;width:100%;height:100%;object-fit:cover}
.anuime-practice-dream__puff{padding:30px 34px 28px}
.anuime-practice-dream__title{max-width:calc(100% - 170px);margin:0;font-size:clamp(23px,2.6vw,30px);font-weight:900;letter-spacing:-.01em;line-height:1.2}
.anuime-practice-dream__text{max-width:29em;margin:12px 0 20px;color:var(--part-mute);font-size:16px;line-height:1.55}
.anuime-practice-dream__ways{display:flex;flex-wrap:wrap;gap:8px}
@media (max-width:520px){.anuime-practice-dream{padding-top:128px}.anuime-practice-dream__puff{padding:44px 22px 22px}.anuime-practice-dream__title{max-width:none}}
`;

/** Mochi's error panel. She leans in over the top of it, and the mistake was only a practice dream. */
export function AnuimePracticeDream({
  title = "Oops, that was a practice dream.",
  children = "Your page wandered off for a second. Want to try the real one?",
  actionLabel = "Try again",
  onAction,
  leaveLabel,
  onLeave,
  image = "https://anuime.com/characters/concepts/mochi-face-curious.webp",
  imageAlt = "",
  className = "",
  ...props
}: AnuimePracticeDreamProps) {
  const id = useId();
  return (
    <>
      <AnuimeSpecialStyle name="practice-dream" css={css} />
      <div
        {...props}
        {...anuimeOwn("mochi")}
        role="group"
        aria-labelledby={`${id}-title`}
        data-anuime-component="practice-dream"
        className={`anuime-part anuime-practice-dream ${className}`}
      >
        <div className="anuime-practice-dream__face">
          <img src={image} alt={imageAlt} />
        </div>
        <div data-character="mochi" className="anuime-panel anuime-practice-dream__puff">
          <div aria-live="polite">
            <h3 id={`${id}-title`} className="anuime-practice-dream__title">
              {title}
            </h3>
            <p className="anuime-practice-dream__text">{children}</p>
          </div>
          <div className="anuime-practice-dream__ways">
            <AnuimeButton character="mochi" onClick={onAction}>
              {actionLabel}
            </AnuimeButton>
            {leaveLabel ? (
              <button type="button" className="anuime-quiet" onClick={onLeave}>
                {leaveLabel}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
