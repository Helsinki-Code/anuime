"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCut, AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeInterruptedDialogProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** The panel is cut open while something is wrong, and whole once it isn't. */
  open?: boolean;
  title?: ReactNode;
  children?: ReactNode;
  /** The main way out, such as trying again. */
  actionLabel?: ReactNode;
  onAction?: () => void;
  /** A quieter way out. Leave it out and only the main one shows. */
  leaveLabel?: ReactNode;
  onLeave?: () => void;
  /** The picture seen through the cut. */
  image?: string;
  /** Describes the picture. Leave it empty when it is only decoration. */
  imageAlt?: string;
};

const css = `
.anuime-interrupted-dialog{width:100%;max-width:700px;container-type:inline-size;color:var(--foreground)}
.anuime-interrupted-dialog__plate{--face-at:73%;--face-slit:clamp(150px,30%,190px);position:relative;display:grid;grid-template-columns:minmax(0,1fr)}
.anuime-interrupted-dialog__scene{position:absolute;inset:1px;overflow:hidden;border-radius:8px}
.anuime-interrupted-dialog__scene>img{position:absolute;top:0;left:72%;width:auto;max-width:none;height:100%;translate:-44.5% 0}
.anuime-interrupted-dialog__cut{grid-area:1/1}
.anuime-interrupted-dialog__blank{height:100%;min-height:200px}
.anuime-interrupted-dialog__words{z-index:1;display:flex;grid-area:1/1;width:56%;min-height:300px;box-sizing:border-box;flex-direction:column;justify-content:center;padding:36px clamp(20px,4vw,40px)}
.anuime-interrupted-dialog__title{margin:0;font-size:clamp(26px,3.7vw,40px);font-weight:600;letter-spacing:-.03em;line-height:1.1}
.anuime-interrupted-dialog__text{margin:8px 0 22px;color:var(--part-mute);font-size:16px;line-height:1.5}
.anuime-interrupted-dialog__ways{display:flex;flex-wrap:wrap;gap:6px}
@container (max-width:520px){
.anuime-interrupted-dialog__plate{--face-at:50%;--face-slit:66%}
.anuime-interrupted-dialog__scene{bottom:auto;height:200px}
.anuime-interrupted-dialog__scene>img{left:50%}
.anuime-interrupted-dialog__words{grid-area:2/1;width:100%;min-height:0;padding:22px 4px 0}
}
`;

/** Kira's error panel. The surface is cut, and she is on the other side of it, already looking. */
export function AnuimeInterruptedDialog({
  open = true,
  title = "Interrupted.",
  children = "Trace it back. Cut once.",
  actionLabel = "Try again",
  onAction,
  leaveLabel,
  onLeave,
  image = "https://anuime.com/characters/scenes/kira-night.webp",
  imageAlt = "",
  className = "",
  ...props
}: AnuimeInterruptedDialogProps) {
  const id = useId();
  return (
    <>
      <AnuimeSpecialStyle name="interrupted-dialog" css={css} />
      <div
        {...props}
        {...anuimeOwn("kira")}
        role="group"
        aria-labelledby={`${id}-title`}
        data-anuime-component="interrupted-dialog"
        className={`anuime-part anuime-interrupted-dialog ${className}`}
      >
        <div className="anuime-interrupted-dialog__plate">
          <div className="anuime-interrupted-dialog__scene">
            <img src={image} alt={open ? imageAlt : ""} />
          </div>
          <AnuimeCut
            at="var(--face-at)"
            lit={open}
            slit={open ? "var(--face-slit)" : "0px"}
            className="anuime-interrupted-dialog__cut"
          >
            <div
              data-character="kira"
              className="anuime-lacquer anuime-interrupted-dialog__blank"
            />
          </AnuimeCut>
          <div className="anuime-interrupted-dialog__words" aria-live="polite">
            <h3 id={`${id}-title`} className="anuime-interrupted-dialog__title">
              {title}
            </h3>
            <p className="anuime-interrupted-dialog__text">{children}</p>
            <div className="anuime-interrupted-dialog__ways">
              <AnuimeButton character="kira" onClick={onAction}>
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
      </div>
    </>
  );
}
