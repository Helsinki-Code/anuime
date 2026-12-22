"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { AnuimeIconButton } from "@/components/ui/anuime-icon-button";
import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSlide = { id: string; title: string; detail?: ReactNode; media?: ReactNode };
type AnuimeCarouselOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** What the row holds, such as "Reviews". */
  label: string;
  slides: readonly AnuimeSlide[];
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeCarouselProps = AnuimeCarouselOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeCarouselOwnProps>;

const css = `
.anuime-carousel{display:grid;width:100%;min-width:0;gap:16px;color:var(--foreground)}
.anuime-carousel__track{display:flex;margin:0;gap:16px;overflow-x:auto;padding:12px 4px;list-style:none;overscroll-behavior-x:contain;scroll-padding-inline:4px;scroll-snap-type:x mandatory;scrollbar-width:none}
.anuime-carousel__track::-webkit-scrollbar{display:none}
.anuime-carousel__track:focus-visible{outline-offset:-2px}
.anuime-carousel__slide{position:relative;display:flex;min-height:172px;flex:0 0 min(280px,82%);flex-direction:column;scroll-snap-align:start}
.anuime-carousel__title{margin:0;font-size:21px;font-weight:600;line-height:1.2}
.anuime-carousel__detail{margin:6px 0 0;color:var(--part-mute);font-size:15px}
.anuime-carousel__media{margin-bottom:14px}
.anuime-carousel__row{display:flex;align-items:center;gap:10px}
.anuime-carousel__row [aria-disabled="true"]{opacity:.42;cursor:not-allowed}
.anuime-carousel__count{margin-inline-start:6px;color:var(--part-mute);font-size:15px}
.anuime-carousel[data-character="kira"] .anuime-carousel__slide{justify-content:space-between;overflow:hidden;border:1.5px solid transparent;border-radius:8px;padding:24px 72px 24px 24px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-carousel[data-character="kira"] .anuime-carousel__slide::after{content:"";position:absolute;inset:-2px auto -2px calc(100% - 52px);width:2px;background:var(--input);transform:skewX(-17deg);transition:width var(--part-quick),background var(--part-quick)}
.anuime-carousel[data-character="kira"] .anuime-carousel__slide:hover::after{width:6px;background:var(--anuime-accent,var(--accent))}
.anuime-carousel[data-character="mochi"] .anuime-carousel__track{padding-bottom:26px}
.anuime-carousel[data-character="mochi"] .anuime-carousel__slide{border-radius:30px;padding:24px 26px 26px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-carousel[data-character="mochi"] .anuime-carousel__title{font-weight:700}
.anuime-carousel[data-character="mochi"] .anuime-carousel__slide::after{content:"";position:absolute;right:22px;bottom:18px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,white,var(--accent) 66%);transition:transform var(--part-time) var(--part-ease)}
.anuime-carousel[data-character="mochi"] .anuime-carousel__slide:nth-child(even)::after{border-radius:50%;background:radial-gradient(circle at 35% 30%,white,var(--anuime-secondary-accent,var(--accent)) 66%)}
.anuime-carousel[data-character="mochi"] .anuime-carousel__slide:hover::after{transform:translateY(-9px)}
.anuime-carousel[data-character="mochi"] .anuime-carousel__detail{padding-inline-end:28px}
.anuime-carousel[data-character="atlas"] .anuime-carousel__track{gap:3px;padding-inline:0;scroll-padding-inline:0}
.anuime-carousel[data-character="atlas"] .anuime-carousel__slide{border-top:5px solid var(--input);padding:18px 20px 24px;background:var(--part-face);transition:border-color var(--part-quick)}
.anuime-carousel[data-character="atlas"] .anuime-carousel__slide:hover{border-top-color:var(--part-live)}
.anuime-carousel[data-character="atlas"] .anuime-carousel__title{font-family:var(--anuime-heading-font,inherit);font-size:25px;font-weight:700}
`;

/** A row of cards you swipe, scroll, or move with the buttons and the arrow keys. */
export function AnuimeCarousel({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  slides,
  className = "",
  ...props
}: AnuimeCarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [place, setPlace] = useState({ first: 0, start: true, end: false });
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "carousel");

  const look = useCallback(() => {
    const list = track.current;
    if (!list) return;
    const step = stepOf(list);
    setPlace({
      first: Math.round(list.scrollLeft / step),
      start: list.scrollLeft < 4,
      end: list.scrollLeft + list.clientWidth > list.scrollWidth - 4,
    });
  }, []);
  useEffect(() => {
    look();
    const list = track.current;
    if (!list) return undefined;
    const watch = new ResizeObserver(look);
    watch.observe(list);
    return () => watch.disconnect();
  }, [look, slides.length]);

  const go = (way: number) => {
    const list = track.current;
    if (!list) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: way * stepOf(list), behavior: still ? "auto" : "smooth" });
  };
  const move = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    go(way);
  };

  return (
    <>
      <AnuimeStyle name="carousel" css={css} />
      <section
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="carousel"
        aria-label={label}
        aria-roledescription="carousel"
        className={`anuime-part anuime-carousel ${className}`}
      >
        <ul
          ref={track}
          // The row scrolls, so the keyboard has to be able to reach it.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={`${label}, ${slides.length} cards`}
          className="anuime-carousel__track"
          onScroll={look}
          onKeyDown={move}
        >
          {slides.map((slide) => (
            <li key={slide.id} className="anuime-carousel__slide">
              {slide.media ? <div className="anuime-carousel__media">{slide.media}</div> : null}
              <h3 className="anuime-carousel__title">{slide.title}</h3>
              {slide.detail ? <div className="anuime-carousel__detail">{slide.detail}</div> : null}
            </li>
          ))}
        </ul>
        <div className="anuime-carousel__row">
          <AnuimeIconButton
            character={character}
            recipe={recipe}
            icon="left"
            label="Previous"
            aria-disabled={place.start}
            onClick={() => go(-1)}
          />
          <AnuimeIconButton
            character={character}
            recipe={recipe}
            icon="right"
            label="Next"
            aria-disabled={place.end}
            onClick={() => go(1)}
          />
          <span aria-live="polite" className="anuime-carousel__count">
            {Math.min(place.first + 1, slides.length)} of {slides.length}
          </span>
        </div>
      </section>
    </>
  );
}

/** How far one card is from the next. */
function stepOf(list: HTMLUListElement) {
  const [first, second] = list.children;
  if (!(first instanceof HTMLElement) || !(second instanceof HTMLElement)) return list.clientWidth;
  return second.offsetLeft - first.offsetLeft || list.clientWidth;
}
