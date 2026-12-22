"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeRivetsRoundsService = {
  name: string;
  state: "working" | "broken";
};

export type AnuimeRivetsRoundsProps = {
  /** What he is checking, for screen readers. */
  label: string;
  services: AnuimeRivetsRoundsService[];
  /** Makes each service a button. */
  onSelect?: (name: string) => void;
  /** Runs when he has finished welding. Restart the service here, then set it to working. */
  onRepair?: (name: string) => void;
  /** Where rivet.webp and rivet-warn.webp are kept. */
  imageBase?: string;
  className?: string;
};

const css = `
.anuime-rivets-rounds{width:100%;max-width:640px;color:var(--foreground)}
.anuime-rivets-rounds__line{position:relative;display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:3px;padding-top:88px}
.anuime-rivets-rounds__rail{position:absolute;top:78px;right:0;left:0;height:7px;background:var(--input)}
.anuime-rivets-rounds__rivet{position:absolute;z-index:2;top:2px;left:calc((var(--at) + .5)*100%/var(--stops));translate:-50% 0;transition:left 1s cubic-bezier(.5,0,.3,1)}
.anuime-rivets-rounds__rivet>img{display:block;width:72px;height:72px;object-fit:contain}
.anuime-rivets-rounds__rivet[data-welding="true"]::after{content:"";position:absolute;bottom:-3px;left:50%;width:11px;height:11px;margin-left:-5px;background:var(--primary-foreground);box-shadow:0 0 0 5px var(--ring),0 0 26px 10px var(--ring);transform:rotate(45deg)}
.anuime-rivets-rounds__stop{display:grid;min-width:0;min-height:92px;align-content:center;justify-items:center;gap:12px;border:0;padding:6px 3px;background:var(--part-face);color:inherit;font:inherit;font-size:15px;font-weight:600;line-height:1.2;overflow-wrap:anywhere;text-align:center}
button.anuime-rivets-rounds__stop{cursor:pointer}
.anuime-rivets-rounds__stop>span:first-child{width:34px;height:9px;background:var(--ring)}
.anuime-rivets-rounds__stop[data-state="broken"]{background:oklch(.76 .16 52);color:oklch(.22 .05 45)}
.anuime-rivets-rounds__stop[data-state="broken"]>span:first-child{background:currentColor}
@container (max-width:420px){.anuime-rivets-rounds__stop{font-size:13px;letter-spacing:-.02em}}
`;

/** Atlas's live status. Rivet walks the line all day, and welds whatever he finds broken. */
export function AnuimeRivetsRounds({
  label,
  services,
  onSelect,
  onRepair,
  imageBase = "https://anuime.com/characters/cast/",
  className = "",
}: AnuimeRivetsRoundsProps) {
  const [stop, setStop] = useState(0);
  const [welding, setWelding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mended, setMended] = useState(0);
  const at = services.length > 0 ? stop % services.length : 0;
  const here = services[at];
  const broken = here?.state === "broken";
  const repair = useRef(onRepair);
  useEffect(() => {
    repair.current = onRepair;
  }, [onRepair]);
  const name = here?.name;
  const canMend = onRepair !== undefined;

  useEffect(() => {
    if (paused || !name) return undefined;
    const wait = broken && canMend ? (welding ? 1900 : 900) : 1500;
    const timer = setTimeout(() => {
      if (broken && canMend && !welding) {
        setWelding(true);
        return;
      }
      if (welding) {
        setWelding(false);
        setMended((count) => count + 1);
        repair.current?.(name);
        return;
      }
      setStop((last) => last + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [broken, canMend, name, paused, stop, welding]);

  const down = services.filter((service) => service.state === "broken").length;
  const say = welding
    ? `${name} was slow. Restarting it.`
    : broken
      ? `Hm. ${name}.`
      : `${name} is fine.${mended > 0 ? ` ${mended} fixed so far.` : ""}`;
  return (
    <>
      <AnuimeSpecialStyle name="rivets-rounds" css={css} />
      <div
        {...anuimeOwn("atlas")}
        role="group"
        aria-label={label}
        data-anuime-component="rivets-rounds"
        className={`anuime-part anuime-rivets-rounds ${className}`}
      >
        <div
          className="anuime-rivets-rounds__line"
          style={{ "--at": at, "--stops": Math.max(1, services.length) } as CSSProperties}
        >
          <span aria-hidden="true" data-welding={welding} className="anuime-rivets-rounds__rivet">
            <img src={`${imageBase}${broken ? "rivet-warn" : "rivet"}.webp`} alt="" />
          </span>
          <span aria-hidden="true" className="anuime-rivets-rounds__rail" />
          {services.map((service) => {
            const inside = (
              <>
                <span aria-hidden="true" />
                <span>
                  {service.name}
                  <span className="anuime-unseen">
                    {service.state === "broken" ? ", broken" : ", working"}
                  </span>
                </span>
              </>
            );
            return onSelect ? (
              <button
                key={service.name}
                type="button"
                data-state={service.state}
                className="anuime-rivets-rounds__stop"
                onClick={() => onSelect(service.name)}
              >
                {inside}
              </button>
            ) : (
              <div
                key={service.name}
                data-state={service.state}
                className="anuime-rivets-rounds__stop"
              >
                {inside}
              </div>
            );
          })}
        </div>
        <div className="anuime-foot" style={{ marginTop: 10 }}>
          <span aria-hidden="true" className="anuime-status">
            {say}
          </span>
          <span role="status" className="anuime-unseen">
            {down > 0 ? `${down} of ${services.length} broken.` : "Everything is working."}
          </span>
          <button
            type="button"
            aria-pressed={paused}
            className="anuime-quiet"
            onClick={() => setPaused(!paused)}
          >
            {paused ? "Send him round" : "Let him rest"}
          </button>
        </div>
      </div>
    </>
  );
}
