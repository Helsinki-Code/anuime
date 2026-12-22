"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import {
  AnuimeIcon,
  AnuimeSign,
  AnuimeStyle,
  anuimePart,
  anuimeToneWords,
  type AnuimeTone,
} from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeToastOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title: string;
  description?: ReactNode;
  status?: AnuimeTone;
  onDismiss?: () => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeToastProps = AnuimeToastOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeToastOwnProps>;

const css = `
.anuime-toast{display:flex;width:100%;max-width:23rem;align-items:center;gap:14px;color:var(--foreground);font-size:15px;line-height:1.4;box-shadow:var(--part-lift),var(--part-edge);transition:opacity var(--part-time) var(--part-settle),transform var(--part-time) var(--part-ease)}
.anuime-toast__text{min-width:0;flex:1;padding-block:4px}
.anuime-toast__title{display:block;font-weight:var(--part-weight)}
.anuime-toast__more{display:block;color:var(--part-mute)}
.anuime-toast__close{display:grid;width:44px;height:44px;flex:none;place-items:center;border:0;border-radius:var(--part-r);padding:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-toast__close:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-toast[data-character="kira"]{border-radius:8px;padding:12px 6px 12px 18px;background:var(--part-face)}
.anuime-toast[data-character="mochi"]{border-radius:30px;padding:10px 10px 10px 14px;background:var(--part-face)}
.anuime-toast[data-character="atlas"]{padding:10px 6px 10px 14px;background:var(--part-face);border-bottom:4px solid var(--part-live)}
.anuime-toasts{position:fixed;z-index:60;inset:auto 16px 16px auto;display:grid;width:min(23rem,calc(100% - 32px));gap:10px;overflow:visible;margin:0;border:0;padding:0;background:none;color:inherit;pointer-events:none}
.anuime-toasts[data-character="mochi"]{inset:16px 16px auto auto}
.anuime-toasts[data-character="atlas"]{gap:4px}
.anuime-toasts .anuime-toast{pointer-events:auto}
@starting-style{.anuime-toasts .anuime-toast{opacity:0;transform:translateY(14px)}}
`;

/** One notice. Use `AnuimeToaster` to raise them over a page. */
export function AnuimeToast({
  character = anuimeCharacter("kira"),
  recipe,
  title,
  description,
  status = "info",
  onDismiss,
  className = "",
  role = "status",
  ...props
}: AnuimeToastProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toast");
  return (
    <>
      <AnuimeStyle name="toast" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        role={role}
        data-anuime-component="toast"
        data-status={status}
        className={`anuime-part anuime-toast ${className}`}
      >
        <AnuimeSign character={resolved.structureSystem} tone={status} />
        <div className="anuime-toast__text">
          <span className="sr-only">{anuimeToneWords[status]}: </span>
          <span className="anuime-toast__title">{title}</span>
          {description ? <span className="anuime-toast__more">{description}</span> : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            className="anuime-toast__close"
            aria-label={`Dismiss: ${title}`}
            onClick={onDismiss}
          >
            <AnuimeIcon name="close" />
          </button>
        ) : null}
      </div>
    </>
  );
}

export type AnuimeToastMessage = {
  id: number;
  title: string;
  description?: ReactNode;
  status?: AnuimeTone;
};

/** The notices on screen now. Three at most: a fourth pushes out the oldest. */
export function useAnuimeToasts() {
  const [toasts, setToasts] = useState<AnuimeToastMessage[]>([]);
  const count = useRef(0);
  const dismiss = useCallback((id: number) => {
    setToasts((shown) => shown.filter((toast) => toast.id !== id));
  }, []);
  const push = useCallback((message: Omit<AnuimeToastMessage, "id">) => {
    count.current += 1;
    const id = count.current;
    setToasts((shown) => [...shown.slice(-2), { ...message, id }]);
    return id;
  }, []);
  return { toasts, push, dismiss };
}

/**
 * Raises notices in the corner of the page. They leave after five seconds, but wait while you point at
 * one or focus it. An error stays until it is dismissed.
 */
export function AnuimeToaster({
  character = anuimeCharacter("kira"),
  recipe,
  toasts,
  onDismiss,
  duration = 5000,
  className = "",
}: {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  toasts: AnuimeToastMessage[];
  onDismiss: (id: number) => void;
  duration?: number;
  className?: string;
}) {
  const [held, setHeld] = useState(false);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toast");
  const regionRef = useRef<HTMLElement>(null);

  // The browser's top layer keeps notices above sticky headers and stacked panels.
  useEffect(() => {
    const region = regionRef.current;
    if (region && !region.matches(":popover-open")) region.showPopover();
  }, []);

  const leaving = toasts.find((toast) => toast.status !== "error")?.id;

  useEffect(() => {
    if (held || leaving === undefined) return undefined;
    const timer = globalThis.setTimeout(() => onDismiss(leaving), duration);
    return () => globalThis.clearTimeout(timer);
  }, [held, leaving, duration, onDismiss]);

  return (
    <>
      <AnuimeStyle name="toast" css={css} />
      <section
        ref={regionRef}
        popover="manual"
        aria-label="Notifications"
        aria-live="polite"
        {...anuimePart(resolved)}
        className={`anuime-part anuime-toasts ${className}`}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {toasts.map(({ id, ...toast }) => (
          <AnuimeToast
            key={id}
            {...toast}
            role="group"
            aria-label={toast.title}
            character={character}
            recipe={recipe}
            onDismiss={() => {
              setHeld(false);
              onDismiss(id);
            }}
          />
        ))}
      </section>
    </>
  );
}
