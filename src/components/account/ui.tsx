import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import { useUniverse } from "@/components/universe/universe-provider";
import { conceptArt } from "@/lib/anuime/concept-art";

import "./account.css";

export const BRAND_ICONS = {
  google: "/icons/brands/google-icon.svg",
  github: "/icons/brands/github-icon.svg",
  claude: "/icons/brands/claude-icon.svg",
  cursor: "/icons/brands/cursor-icon.svg",
  vscode: "/icons/brands/visual-studio-code.svg",
} as const;

export function BrandIcon({ name, size = 20 }: { name: keyof typeof BRAND_ICONS; size?: number }) {
  return <img src={BRAND_ICONS[name]} alt="" width={size} height={size} />;
}

export function Tile({ name }: { name: keyof typeof BRAND_ICONS }) {
  return (
    <span className="acct-tile">
      <BrandIcon name={name} size={18} />
    </span>
  );
}

const dateFormat = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
export function formatDate(value: string | null | undefined) {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormat.format(date);
}
export function Time({ value }: { value: string | null | undefined }) {
  return value ? <time dateTime={value}>{formatDate(value)}</time> : <span>Never</span>;
}

export function PageHead({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children?: ReactNode;
}) {
  return (
    <header className="acct-head">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"acct-panel " + className}>
      {title &&
        (action ? (
          <div className="acct-panel-head">
            <h2>{title}</h2>
            {action}
          </div>
        ) : (
          <h2>{title}</h2>
        ))}
      {children}
    </section>
  );
}

export function Status({ error, loading }: { error?: string; loading?: boolean }) {
  if (error)
    return (
      <p className="acct-status" role="alert" data-tone="error">
        {error}
      </p>
    );
  if (loading)
    return (
      <p className="acct-status acct-muted" role="status">
        Loading…
      </p>
    );
  return null;
}

/** An empty state that shows the active character instead of a blank box. */
export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  const { character } = useUniverse();
  return (
    <div className="acct-empty">
      <img src={conceptArt[character].companion.src} alt="" loading="lazy" />
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="acct-btn"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
      {copied ? "Copied" : label}
    </button>
  );
}

/** Runs one async action with a busy flag and a status line. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function run(work: () => Promise<string | void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const done = await work();
      if (done) setMessage(done);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const status = error ? (
    <p className="acct-status" role="alert" data-tone="error">
      {error}
    </p>
  ) : (
    <p className="acct-status" role="status">
      {message}
    </p>
  );
  return { busy, run, status };
}

/** A form field's text value; files and missing fields read as "". */
export function fieldValue(form: HTMLFormElement, name: string) {
  const value = new FormData(form).get(name);
  return typeof value === "string" ? value : "";
}
