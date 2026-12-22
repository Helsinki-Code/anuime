"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";
import { AnuimeSpecialStyle, anuimeNames } from "@/lib/anuime-special-parts";

export type AnuimeTheLatticeAccount = { name: string; connected: boolean };

export type AnuimeTheLatticeProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** What the accounts are, for screen readers. */
  label: string;
  /** Three to six reads best. */
  accounts: AnuimeTheLatticeAccount[];
  /** Runs at once when a bridge is broken, and after the reforge when it is mended. */
  onConnectedChange: (name: string, connected: boolean) => void;
  /** What stands in the middle. */
  center?: ReactNode;
  className?: string;
};

const css = `
.anuime-the-lattice{--kira:oklch(.62 .2 292);--mochi:oklch(.74 .13 355);--atlas:oklch(.68 .11 220);width:100%;max-width:440px;color:var(--foreground)}
.anuime-the-lattice__web{position:relative;aspect-ratio:1}
.anuime-the-lattice__lines{position:absolute;inset:0;width:100%;height:100%}
.anuime-the-lattice__bridge>path{fill:none;stroke:var(--atlas);stroke-width:1.1;stroke-dasharray:100;transition:stroke .3s linear}
.anuime-the-lattice__bridge>path:nth-child(2){stroke-width:.7}
.anuime-the-lattice__bridge[data-state="down"]>path{stroke:var(--part-mute);stroke-dasharray:1.5 4}
.anuime-the-lattice__bridge[data-state="mending"]>path{stroke:var(--mochi);animation:anuime-reforge 1.3s linear}
.anuime-the-lattice__center,.anuime-the-lattice__account{position:absolute;display:grid;place-items:center;translate:-50% -50%;font-weight:600;text-align:center}
.anuime-the-lattice__center{top:50%;left:50%;width:21%;aspect-ratio:1;border-radius:50%;background:var(--foreground);color:var(--background);font-size:17px}
.anuime-the-lattice__account{top:var(--y);left:var(--x);min-width:92px;min-height:50px;border:0;border-radius:var(--part-r-row);padding:4px 12px;background:var(--secondary);box-shadow:inset 0 0 0 1.5px var(--input);color:var(--secondary-foreground);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.anuime-the-lattice__account:hover:not(:disabled){box-shadow:inset 0 0 0 2.5px var(--ring)}
.anuime-the-lattice__account[data-state="down"]{background:var(--card);color:var(--part-mute);text-decoration:line-through}
.anuime-the-lattice__account[data-state="mending"]{box-shadow:0 0 0 3px var(--mochi);cursor:progress}
.anuime-the-lattice__say{margin-top:12px;text-align:center}
@keyframes anuime-reforge{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
`;

const reforge = 1300;

/** All three, one web. Press a bridge to break it. Press again, and it is reforged. */
export function AnuimeTheLattice({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  accounts,
  onConnectedChange,
  center = "You",
  className = "",
}: AnuimeTheLatticeProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character);
  const [mending, setMending] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = (account: AnuimeTheLatticeAccount) => {
    if (mending) return;
    if (account.connected) {
      onConnectedChange(account.name, false);
      return;
    }
    setMending(account.name);
    timer.current = setTimeout(() => {
      setMending(null);
      onConnectedChange(account.name, true);
    }, reforge);
  };
  const state = (account: AnuimeTheLatticeAccount) =>
    mending === account.name ? "mending" : account.connected ? "up" : "down";
  const points = accounts.map((account, index) => {
    const turn = ((index * 360) / accounts.length - 90) * (Math.PI / 180);
    const [ux, uy] = [Math.cos(turn), Math.sin(turn)];
    return { account, ux, uy, x: 50 + ux * 37, y: 50 + uy * 37 };
  });
  const down = accounts.filter((account) => !account.connected).map((account) => account.name);
  return (
    <>
      <AnuimeSpecialStyle name="the-lattice" css={css} />
      <div
        {...anuimePart(resolved)}
        role="group"
        aria-label={label}
        data-anuime-component="the-lattice"
        className={`anuime-part anuime-the-lattice ${className}`}
      >
        <div className="anuime-the-lattice__web">
          <svg aria-hidden="true" viewBox="0 0 100 100" className="anuime-the-lattice__lines">
            {points.map(({ account, ux, uy, x, y }) => {
              const [ax, ay, bx, by] = [50 + ux * 12, 50 + uy * 12, x - ux * 9, y - uy * 9];
              const [px, py] = [-uy * 2.6, ux * 2.6];
              const at = (value: number) => value.toFixed(2);
              const web = Array.from({ length: 5 }, (_, knot) => {
                const side = knot % 2 ? -1 : 1;
                return `${at(ax + ((bx - ax) * knot) / 4 + px * side)} ${at(ay + ((by - ay) * knot) / 4 + py * side)}`;
              }).join("L");
              return (
                <g
                  key={account.name}
                  data-state={state(account)}
                  className="anuime-the-lattice__bridge"
                >
                  <path
                    pathLength="100"
                    d={`M${at(ax + px)} ${at(ay + py)}L${at(bx + px)} ${at(by + py)}M${at(ax - px)} ${at(ay - py)}L${at(bx - px)} ${at(by - py)}`}
                  />
                  <path pathLength="100" d={`M${web}`} />
                </g>
              );
            })}
          </svg>
          <span className="anuime-the-lattice__center">{center}</span>
          {points.map(({ account, x, y }) => (
            <button
              key={account.name}
              type="button"
              aria-pressed={account.connected}
              aria-disabled={mending !== null || undefined}
              data-state={state(account)}
              className="anuime-the-lattice__account"
              style={{ "--x": `${x.toFixed(2)}%`, "--y": `${y.toFixed(2)}%` } as CSSProperties}
              onClick={() => press(account)}
            >
              {account.name}
            </button>
          ))}
        </div>
        <p role="status" className="anuime-status anuime-the-lattice__say">
          {mending
            ? `Reforging ${mending}.`
            : down.length > 0
              ? `${anuimeNames(down)} ${down.length > 1 ? "have" : "has"} gone to static. Press to reforge.`
              : "Every bridge is up."}
        </p>
      </div>
    </>
  );
}
