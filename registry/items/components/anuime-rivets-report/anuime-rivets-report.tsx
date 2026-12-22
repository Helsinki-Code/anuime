"use client";

import { useId, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeBolt } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeRivetsReportProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Broken, being mended, or mended. */
  state?: "fault" | "fixing" | "fixed";
  title?: ReactNode;
  children?: ReactNode;
  actionLabel?: ReactNode;
  onAction?: () => void;
  /** A quieter way out. Leave it out and only the main one shows. */
  leaveLabel?: ReactNode;
  onLeave?: () => void;
  /** Which of the four joints has the fault. */
  joint?: 1 | 2 | 3 | 4;
  /** The folder Rivet's three pictures are served from. */
  imageBase?: string;
};

const words = {
  fault: ["There's a fault in this joint.", "Small fix. Nothing fell. Rivet can close it now."],
  fixing: ["Hold still.", "Rivet is on it."],
  fixed: ["System locked.", "All four joints are carrying load again."],
} as const;
const pictures = { fault: "rivet-warn", fixing: "rivet", fixed: "rivet-ok" } as const;

const css = `
.anuime-rivets-report{width:100%;max-width:560px;color:var(--foreground)}
.anuime-rivets-report__joints{position:relative;display:flex;height:158px;align-items:flex-end;gap:3px}
.anuime-rivets-report__joint{display:grid;height:46px;flex:1;place-items:center end;padding-right:10px;background:var(--part-face)}
.anuime-rivets-report[data-character="atlas"] .anuime-rivets-report__joint{transition:transform .45s var(--part-settle),background-color .3s linear}
.anuime-rivets-report__joint:nth-child(4){clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)}
.anuime-rivets-report__joint[data-fault="true"]{background:color-mix(in oklab,oklch(.7 .19 45) 62%,var(--part-face));transform:translate(-3px,12px) rotate(5deg)}
.anuime-rivets-report[data-character="atlas"][data-state="fixed"] .anuime-rivets-report__joint{background:color-mix(in oklab,var(--part-live) 40%,var(--part-face))}
.anuime-rivets-report__rivet{position:absolute;bottom:42px;left:calc((var(--joint) - .5)*25%);width:104px;margin-left:-52px}
.anuime-rivets-report[data-character="atlas"] .anuime-rivets-report__rivet{transition:transform .45s var(--part-settle)}
.anuime-rivets-report[data-state="fixing"] .anuime-rivets-report__rivet{transform:translate(-8px,6px) rotate(-7deg)}
.anuime-rivets-report__rivet>img{display:block;width:100%;height:auto}
.anuime-rivets-report__title{margin:22px 0 0;font-family:var(--anuime-heading-font,inherit);font-size:30px;font-weight:700;line-height:1.05}
.anuime-rivets-report__text{margin:6px 0 16px;color:var(--part-mute);font-size:16px;line-height:1.5}
.anuime-rivets-report__ways{display:flex;flex-wrap:wrap;gap:12px}
`;

/** Atlas's error panel. One joint has slipped, and Rivet is already standing over it. */
export function AnuimeRivetsReport({
  state = "fault",
  title,
  children,
  actionLabel = "Close the joint",
  onAction,
  leaveLabel,
  onLeave,
  joint = 3,
  imageBase = "https://anuime.com/characters/cast/",
  className = "",
  style,
  ...props
}: AnuimeRivetsReportProps) {
  const id = useId();
  return (
    <>
      <AnuimeSpecialStyle name="rivets-report" css={css} />
      <div
        {...props}
        {...anuimeOwn("atlas")}
        role="group"
        aria-labelledby={`${id}-title`}
        data-anuime-component="rivets-report"
        data-state={state}
        className={`anuime-part anuime-rivets-report ${className}`}
        style={{ ...style, "--joint": joint } as CSSProperties}
      >
        <div aria-hidden="true" className="anuime-rivets-report__joints">
          {[1, 2, 3, 4].map((place) => (
            <span
              key={place}
              data-fault={(place === joint && state === "fault") || undefined}
              className="anuime-rivets-report__joint"
            >
              <AnuimeBolt seated={place !== joint || state === "fixed"} size={18} />
            </span>
          ))}
          <span className="anuime-rivets-report__rivet">
            <img src={`${imageBase}${pictures[state]}.webp`} alt="" />
          </span>
        </div>
        <div aria-live="polite">
          <h3 id={`${id}-title`} className="anuime-rivets-report__title">
            {title ?? words[state][0]}
          </h3>
          <p className="anuime-rivets-report__text">{children ?? words[state][1]}</p>
        </div>
        <div className="anuime-rivets-report__ways">
          <AnuimeButton character="atlas" busy={state === "fixing"} onClick={onAction}>
            {actionLabel}
          </AnuimeButton>
          {leaveLabel ? (
            <button type="button" className="anuime-quiet" onClick={onLeave}>
              {leaveLabel}
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
