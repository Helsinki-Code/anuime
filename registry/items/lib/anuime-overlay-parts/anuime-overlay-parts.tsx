"use client";

import { useCallback, useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeIcon, AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import type { AnuimeCharacter, AnuimeRecipeV2 } from "@/lib/anuime-recipe";

const css = `
.anuime-overlay{--lean:0px;position:fixed;max-width:none;max-height:none;border:0;padding:0;background:none;color:var(--foreground);font-size:16px;line-height:1.5;text-align:start;overscroll-behavior:contain;opacity:0;transition:opacity var(--part-time) var(--part-settle),transform var(--part-time) var(--part-settle),clip-path var(--part-time) var(--part-settle),overlay var(--part-time) allow-discrete,display var(--part-time) allow-discrete}
.anuime-overlay[open]{opacity:1}
.anuime-overlay::backdrop{background:color-mix(in oklab,black 66%,transparent)}
.anuime-overlay__in{position:relative;box-sizing:border-box;overflow-y:auto}
.anuime-overlay__title{margin:0;font-size:24px;font-weight:600;line-height:1.2;text-wrap:balance}
.anuime-overlay__title[data-character="mochi"]{font-size:26px;font-weight:700}
.anuime-overlay__title[data-character="atlas"]{font-family:var(--anuime-heading-font,inherit);font-size:30px;font-weight:700}
.anuime-overlay__more{margin:8px 0 0;color:var(--part-mute)}
.anuime-overlay__body{margin-top:20px}
.anuime-overlay__row{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px;margin-top:26px}
.anuime-overlay__head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.anuime-overlay__close{display:grid;width:44px;height:44px;flex:none;margin:-6px -8px 0 0;place-items:center;border:0;border-radius:var(--part-r);padding:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-overlay__close:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-overlay[data-place="center"]{width:min(28rem,calc(100% - 32px));margin:auto}
.anuime-overlay[data-place="top"]{width:min(33rem,calc(100% - 32px));margin:14vh auto auto}
.anuime-overlay:is([data-place="center"],[data-place="top"]) .anuime-overlay__in{max-height:calc(100dvh - 120px);background:var(--part-sheet);box-shadow:var(--part-lift)}
.anuime-overlay:is([data-place="left"],[data-place="right"]){width:min(27rem,94vw);height:100dvh}
.anuime-overlay[data-place="right"]{margin:0 0 0 auto;transform:translateX(100%)}
.anuime-overlay[data-place="left"]{margin:0 auto 0 0;transform:translateX(-100%)}
.anuime-overlay:is([data-place="left"],[data-place="right"]) .anuime-overlay__in{height:100%;background:var(--part-sheet)}
.anuime-overlay[data-place="bottom"]{width:100%;margin:auto 0 0;transform:translateY(100%)}
.anuime-overlay[data-place="bottom"] .anuime-overlay__in{max-height:85dvh;padding:28px max(24px,calc(50% - 22rem));background:var(--part-sheet)}
.anuime-overlay[data-place][open]{transform:none}
@starting-style{.anuime-overlay[open]{opacity:0}.anuime-overlay[data-place="right"][open]{transform:translateX(100%)}.anuime-overlay[data-place="left"][open]{transform:translateX(-100%)}.anuime-overlay[data-place="bottom"][open]{transform:translateY(100%)}}
.anuime-overlay[data-character="kira"]:is([data-place="center"],[data-place="top"]){clip-path:polygon(62% -20%,62% -20%,38% 120%,38% 120%)}
.anuime-overlay[data-character="kira"]:is([data-place="center"],[data-place="top"])[open]{clip-path:polygon(-60% -20%,160% -20%,160% 120%,-60% 120%)}
@starting-style{.anuime-overlay[data-character="kira"]:is([data-place="center"],[data-place="top"])[open]{clip-path:polygon(62% -20%,62% -20%,38% 120%,38% 120%)}}
.anuime-overlay[data-character="kira"]:is([data-place="center"],[data-place="top"]) .anuime-overlay__in{border:1.5px solid transparent;border-radius:8px;padding:28px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-overlay[data-character="kira"]:is([data-place="left"],[data-place="right"]){--lean:clamp(24px,8vw,76px)}
.anuime-overlay[data-character="kira"][data-place="right"] .anuime-overlay__in{padding:28px 28px 28px calc(var(--lean) + 20px);clip-path:polygon(var(--lean) 0,100% 0,100% 100%,0 100%)}
.anuime-overlay[data-character="kira"][data-place="left"] .anuime-overlay__in{padding:28px calc(var(--lean) + 20px) 28px 28px;clip-path:polygon(0 0,100% 0,calc(100% - var(--lean)) 100%,0 100%)}
.anuime-overlay[data-character="kira"][data-place="bottom"] .anuime-overlay__in{border-top:1.5px solid var(--input)}
.anuime-overlay[data-character="mochi"]::backdrop{backdrop-filter:blur(3px)}
.anuime-overlay[data-character="mochi"]:is([data-place="center"],[data-place="top"]){overflow:visible;transform:scale(.8,.6);transition-timing-function:var(--part-ease)}
.anuime-overlay[data-character="mochi"]:is([data-place="center"],[data-place="top"])[open]{transform:none}
@starting-style{.anuime-overlay[data-character="mochi"]:is([data-place="center"],[data-place="top"])[open]{transform:scale(.8,.6)}}
.anuime-overlay[data-character="mochi"][data-place="center"] .anuime-overlay__in{border-radius:30px;padding:60px 30px 32px;text-align:center}
.anuime-overlay[data-character="mochi"][data-place="center"] .anuime-overlay__row{justify-content:center}
.anuime-overlay[data-character="mochi"][data-place="top"] .anuime-overlay__in{border-radius:30px;padding:18px}
.anuime-overlay__bow{position:absolute;z-index:1;top:-42px;left:50%;width:144px;margin-left:-72px;overflow:visible;fill:var(--anuime-secondary-accent,var(--secondary));stroke:color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 55%,black);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
.anuime-overlay[data-character="mochi"]:is([data-place="left"],[data-place="right"]){background:var(--accent)}
.anuime-overlay[data-character="mochi"][data-place="right"],.anuime-overlay[data-character="mochi"][data-place="right"] .anuime-overlay__in{clip-path:ellipse(100% 82% at 100% 50%)}
.anuime-overlay[data-character="mochi"][data-place="left"],.anuime-overlay[data-character="mochi"][data-place="left"] .anuime-overlay__in{clip-path:ellipse(100% 82% at 0 50%)}
.anuime-overlay[data-character="mochi"][data-place="right"] .anuime-overlay__in{margin-left:14px;padding:44px 24px 44px clamp(48px,14vw,76px)}
.anuime-overlay[data-character="mochi"][data-place="left"] .anuime-overlay__in{margin-right:14px;padding:44px clamp(48px,14vw,76px) 44px 24px}
.anuime-overlay[data-character="mochi"][data-place="bottom"] .anuime-overlay__in{border-start-start-radius:30px;border-start-end-radius:30px;border-top:14px solid var(--accent)}
.anuime-overlay[data-character="atlas"]:is([data-place="center"],[data-place="top"]){overflow:hidden}
.anuime-overlay[data-character="atlas"][data-place="center"] .anuime-overlay__in{border-top:5px solid var(--part-live);padding:28px 30px 30px;background:none;box-shadow:none}
.anuime-overlay[data-character="atlas"][data-place="center"][role="alertdialog"] .anuime-overlay__in{border-top-color:var(--part-warn)}
.anuime-overlay[data-character="atlas"][data-place="center"]::before{content:"";position:absolute;inset:0 50% 0 0;background:var(--part-sheet);transform:translateX(-101%);transition:transform var(--part-time) var(--part-settle)}
.anuime-overlay[data-character="atlas"][data-place="center"]::after{content:"";position:absolute;z-index:-1;inset:0 0 0 50%;background:var(--part-sheet);transform:translateX(101%);transition:transform var(--part-time) var(--part-settle)}
.anuime-overlay[data-character="atlas"][data-place="center"][open]::before,.anuime-overlay[data-character="atlas"][data-place="center"][open]::after{transform:none}
@starting-style{.anuime-overlay[data-character="atlas"][data-place="center"][open]::before{transform:translateX(-101%)}.anuime-overlay[data-character="atlas"][data-place="center"][open]::after{transform:translateX(101%)}}
.anuime-overlay[data-character="atlas"][data-place="top"] .anuime-overlay__in{padding:14px}
.anuime-overlay[data-character="atlas"][data-place="right"] .anuime-overlay__in{border-left:14px solid var(--part-face);padding:28px}
.anuime-overlay[data-character="atlas"][data-place="left"] .anuime-overlay__in{border-right:14px solid var(--part-face);padding:28px}
.anuime-overlay[data-character="atlas"][data-place="bottom"] .anuime-overlay__in{border-top:14px solid var(--part-face)}
`;

const Bow = () => (
  <svg aria-hidden="true" viewBox="0 0 120 74" className="anuime-overlay__bow">
    <path d="M56 34C44 48 38 60 30 72L44 66 52 73C56 58 59 46 60 38ZM64 34C76 48 82 60 90 72L76 66 68 73C64 58 61 46 60 38Z" />
    <path d="M60 26C44 2 14 0 6 10C0 20 4 42 14 46C28 50 48 42 60 30C72 42 92 50 106 46C116 42 120 20 114 10C106 0 76 2 60 26Z" />
    <path d="M52 26C40 20 28 20 20 24M68 26C80 20 92 20 100 24" />
    <rect x="50" y="17" width="20" height="24" rx="9" />
  </svg>
);

export type AnuimeOverlayState = {
  /** Shown or hidden by your own code. Leave it out and the trigger looks after it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The button that opens it. Pass `null` when you open it yourself. */
  triggerLabel?: string | null;
};

/** Opens and closes the window, and keeps it in step with `open` when your code owns that. */
export function useAnuimeOverlay({
  open,
  onOpenChange,
}: Pick<AnuimeOverlayState, "open" | "onOpenChange">) {
  const ref = useRef<HTMLDialogElement>(null);
  const controlled = open !== undefined;
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !controlled) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [controlled, open]);
  const show = useCallback(() => {
    if (!controlled) ref.current?.showModal();
    onOpenChange?.(true);
  }, [controlled, onOpenChange]);
  const hide = useCallback(() => ref.current?.close(), []);
  return { ref, show, hide };
}

type AnuimeOverlayProps = Omit<HTMLAttributes<HTMLDialogElement>, "title" | "part"> &
  AnuimeOverlayState & {
    /** The recipe the caller resolved. */
    part: AnuimeRecipeV2;
    character: AnuimeCharacter;
    recipe?: AnuimeRecipeV2;
    name: string;
    place: "center" | "top" | "left" | "right" | "bottom";
    window: ReturnType<typeof useAnuimeOverlay>;
    /** A press on the page behind closes it. */
    dismissible?: boolean;
    triggerVariant?: "primary" | "secondary";
    triggerExtra?: ReactNode;
    children: ReactNode;
  };

/** The window itself, with the button that opens it. */
export function AnuimeOverlay({
  part,
  character,
  recipe,
  name,
  place,
  window: { ref, show, hide },
  dismissible = true,
  triggerLabel,
  triggerVariant = "primary",
  triggerExtra,
  open: _open,
  onOpenChange,
  className = "",
  children,
  ...props
}: AnuimeOverlayProps) {
  return (
    <>
      <AnuimeStyle name="overlay-parts" css={css} />
      {triggerLabel === null ? null : (
        <AnuimeButton
          character={character}
          recipe={recipe}
          variant={triggerVariant}
          aria-haspopup="dialog"
          onClick={show}
        >
          {triggerLabel}
          {triggerExtra}
        </AnuimeButton>
      )}
      <dialog
        {...props}
        {...anuimePart(part)}
        ref={ref}
        data-anuime-component={name}
        data-place={place}
        className={`anuime-part anuime-overlay ${className}`}
        onClose={(event) => {
          if (event.target === event.currentTarget) onOpenChange?.(false);
        }}
        onPointerDown={(event) => {
          if (dismissible && event.target === event.currentTarget) hide();
        }}
      >
        {part.structureSystem === "mochi" && place === "center" ? <Bow /> : null}
        <div className="anuime-overlay__in">{children}</div>
      </dialog>
    </>
  );
}

/** The heading, the line under it, and the close button for the windows that slide in. */
export function AnuimeOverlayHead({
  part,
  id,
  title,
  description,
  onClose,
}: {
  part: AnuimeRecipeV2;
  id: string;
  title: ReactNode;
  description?: ReactNode;
  onClose?: () => void;
}) {
  const text = (
    <div>
      <h2
        id={`${id}-title`}
        data-character={part.structureSystem}
        className="anuime-overlay__title"
      >
        {title}
      </h2>
      {description ? (
        <div id={`${id}-more`} className="anuime-overlay__more">
          {description}
        </div>
      ) : null}
    </div>
  );
  if (!onClose) return text;
  return (
    <div className="anuime-overlay__head">
      {text}
      <button type="button" aria-label="Close" className="anuime-overlay__close" onClick={onClose}>
        <AnuimeIcon name="close" />
      </button>
    </div>
  );
}
