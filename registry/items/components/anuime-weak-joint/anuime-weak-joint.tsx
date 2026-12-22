"use client";

import { useId, useState, type InputHTMLAttributes } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeBolt, AnuimeBox, AnuimeNote } from "@/lib/anuime-form-parts";
import { createAnuimeRecipe } from "@/lib/anuime-recipe";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimePhases } from "@/lib/anuime-special-parts";

export type AnuimeWeakJointField = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange"
> & {
  name: string;
  label: string;
  /** What is wrong with it, or nothing when it holds. */
  check: (value: string) => string | undefined;
  defaultValue?: string;
};

export type AnuimeWeakJointProps = {
  /** What the form is for, for screen readers. */
  label: string;
  fields: AnuimeWeakJointField[];
  /** Runs once every field holds. */
  onPass?: (values: Record<string, string>) => void;
  className?: string;
};

const css = `
.anuime-weak-joint{width:100%;max-width:480px;color:var(--foreground)}
.anuime-weak-joint__fields{position:relative;display:grid;gap:10px;margin-bottom:12px;overflow:hidden;padding:4px}
.anuime-weak-joint__field{display:grid;grid-template-columns:26px 80px 1fr;align-items:center;gap:4px 10px}
.anuime-weak-joint__field>label{font-size:16px;font-weight:600}
.anuime-weak-joint__field>.anuime-field__note{grid-column:3}
.anuime-weak-joint__beam{position:absolute;top:0;right:0;left:0;height:44px;border-bottom:3px solid var(--ring);background:color-mix(in oklab,var(--ring) 22%,transparent);opacity:0;transform:translateY(-60px);pointer-events:none}
.anuime-weak-joint[data-phase="scan"] .anuime-weak-joint__beam{opacity:1;transform:translateY(420px);transition:transform 1s linear}
`;

/** Atlas's form check. It finds the first joint that will fail, before you send anything. */
export function AnuimeWeakJoint({ label, fields, onPass, className = "" }: AnuimeWeakJointProps) {
  const id = useId();
  const [phase, run] = useAnuimePhases<"rest" | "scan" | "seen">("rest");
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? ""])),
  );
  const faults = fields.map((field) => field.check(values[field.name] ?? ""));
  const first = faults.findIndex(Boolean);
  const left = faults.filter(Boolean).length;
  const scan = () =>
    run(
      ["scan", 0],
      [
        "seen",
        1000,
        () => {
          const weak = fields[first];
          if (weak) document.getElementById(`${id}-${weak.name}`)?.focus();
          else onPass?.(values);
        },
      ],
    );
  const seen = phase === "seen";
  return (
    <>
      <AnuimeSpecialStyle name="weak-joint" css={css} />
      <form
        {...anuimeOwn("atlas")}
        noValidate
        aria-label={label}
        data-phase={phase}
        data-anuime-component="weak-joint"
        className={`anuime-part anuime-weak-joint ${className}`}
        onSubmit={(event) => {
          event.preventDefault();
          if (phase !== "scan") scan();
        }}
      >
        <div className="anuime-weak-joint__fields">
          {fields.map(
            ({ name, label: words, check: _check, defaultValue: _start, ...input }, index) => {
              const weak = seen && index === first;
              const field = `${id}-${name}`;
              return (
                <div key={name} className="anuime-weak-joint__field">
                  <AnuimeBolt seated={seen && !faults[index]} />
                  <label htmlFor={field}>{words}</label>
                  <AnuimeBox recipe={createAnuimeRecipe("atlas")} error={weak}>
                    <input
                      {...input}
                      id={field}
                      name={name}
                      value={values[name] ?? ""}
                      aria-invalid={weak || undefined}
                      aria-describedby={weak ? `${field}-note` : undefined}
                      className="anuime-box__input"
                      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                    />
                  </AnuimeBox>
                  {weak ? <AnuimeNote id={`${field}-note`} error={faults[index]} /> : null}
                </div>
              );
            },
          )}
          <span aria-hidden="true" className="anuime-weak-joint__beam" />
        </div>
        <div className="anuime-foot">
          <span aria-live="polite" className="anuime-status">
            {!seen
              ? "Scan it before you send it."
              : left > 0
                ? `It will fail at ${fields[first]?.label}.${left > 1 ? ` ${left - 1} more after that.` : ""}`
                : `All ${fields.length} hold. Send it.`}
          </span>
          <AnuimeButton
            type="submit"
            character="atlas"
            busy={phase === "scan"}
            busyLabel="Scanning"
          >
            {seen && left === 0 ? "Scan again" : "Find the weak joint"}
          </AnuimeButton>
        </div>
      </form>
    </>
  );
}
