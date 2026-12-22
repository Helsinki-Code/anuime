"use client";

import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeBox, typeInto, useAnuimeValue } from "@/lib/anuime-form-parts";
import { createAnuimeRecipe } from "@/lib/anuime-recipe";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeStillWaterProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "type"
> & {
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The endings people mean. A near miss is turned towards the closest one. */
  domains?: string[];
};

const css = `
.anuime-still-water{display:grid;width:100%;max-width:460px;gap:8px;color:var(--foreground);font-size:16px}
.anuime-still-water__label{font-size:15px;font-weight:var(--part-weight)}
.anuime-still-water__surface{width:100%;height:26px;overflow:hidden}
.anuime-still-water__surface>path{fill:none;stroke:var(--input);stroke-width:2;transform:scaleY(0);transform-origin:50% 50%;transition:transform .3s var(--part-ease)}
.anuime-still-water__surface[data-rough="true"]>path{stroke:var(--accent);transform:scaleY(1)}
.anuime-still-water__turn{display:grid;min-height:104px;align-content:start;gap:12px}
.anuime-still-water__words{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:20px}
.anuime-still-water__words>s{color:var(--part-mute);text-decoration-color:var(--accent);text-decoration-thickness:2px}
.anuime-still-water__choices{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
`;

const common = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me"];

/** How many letters are wrong, missing, extra or swapped. */
function slips(a: string, b: string) {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let cost = Math.min(
        (last[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, (before[j - 2] ?? 0) + 1);
      }
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

function nearest(typed: string, domains: string[]) {
  if (typed.length < 5 || domains.includes(typed)) return null;
  let best: { domain: string; off: number } | null = null;
  for (const domain of domains) {
    const off = slips(typed, domain);
    if (!best || off < best.off) best = { domain, off };
  }
  return best && best.off < 4 && best.off <= typed.length / 2.5 ? best.domain : null;
}

/** Kira's email field. A misspelt ending ripples the water, and she turns it aside. */
export function AnuimeStillWater({
  label = "Email",
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  onKeyDown,
  domains = common,
  id,
  className = "",
  ...props
}: AnuimeStillWaterProps) {
  const own = useId();
  const field = id ?? own;
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useAnuimeValue(value, defaultValue, onValueChange);
  const [meant, setMeant] = useState("");
  const [name = "", ending = ""] = typed.split("@");
  const domain = ending.trim().toLowerCase();
  const better = meant === domain ? null : nearest(domain, domains);
  const take = () => {
    if (!better || !input.current) return;
    typeInto(input.current, `${name}@${better}`);
    input.current.focus();
  };
  return (
    <>
      <AnuimeSpecialStyle name="still-water" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="still-water"
        className={`anuime-part anuime-still-water ${className}`}
      >
        <label htmlFor={field} className="anuime-still-water__label">
          {label}
        </label>
        <AnuimeBox recipe={createAnuimeRecipe("kira")}>
          <input
            autoComplete="email"
            spellCheck={false}
            {...props}
            ref={input}
            id={field}
            type="email"
            value={typed}
            aria-describedby={`${field}-turn`}
            className="anuime-box__input"
            onChange={(event) => {
              setTyped(event.target.value);
              onChange?.(event);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.key === "Enter" && better && !event.defaultPrevented) {
                event.preventDefault();
                take();
              }
            }}
          />
        </AnuimeBox>
        <svg
          aria-hidden="true"
          viewBox="0 0 400 30"
          preserveAspectRatio="none"
          data-rough={better !== null}
          className="anuime-still-water__surface"
        >
          <path d={`M-20 15q10 -13 20 0${"t20 0".repeat(21)}`} />
        </svg>
        <div id={`${field}-turn`} aria-live="polite" className="anuime-still-water__turn">
          {better ? (
            <>
              <p className="anuime-still-water__words">
                <s>{domain}</s>
                <b>{better}</b>
              </p>
              <div className="anuime-still-water__choices">
                <AnuimeButton character="kira" onClick={take}>
                  Take it
                </AnuimeButton>
                <button type="button" className="anuime-quiet" onClick={() => setMeant(domain)}>
                  I meant that
                </button>
              </div>
            </>
          ) : (
            <p className="anuime-status">
              {domain.includes(".") ? "Still. Nothing to correct." : "Type an address."}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
