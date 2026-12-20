import { useState, type FormEvent } from "react";

import { PageHead, Panel, Status, Time, fieldValue, useAction } from "@/components/account/ui";
import { STATUS_LABELS, type CreatorPage, type CreatorStatus } from "@/creators/catalog";

import { creatorsApi, useCreatorData } from "./dashboard";

type Review = {
  id: number;
  checks: Record<string, boolean>;
  passed: boolean;
  notes: string | null;
  created: string;
};
type Report = { id: number; reason: string; created: string };
type Row = {
  id: string;
  name: string;
  slug: string | null;
  status: CreatorStatus;
  founding: boolean;
  fee_cents: number | null;
  price_cents: number | null;
  application: Record<string, string>;
  brief: Record<string, string> | null;
  page: CreatorPage;
  featured: boolean;
  notes: string | null;
  email: string;
  created: string;
  creator: { display_name: string; country: string | null; payouts_ready: boolean } | null;
  reviews: Review[];
  reports: Report[];
};
type Queue = { characters: Row[]; checks: Record<string, string>; foundingTaken: number };

const ORDER: CreatorStatus[] = [
  "applied",
  "briefed",
  "review",
  "production",
  "accepted",
  "paid",
  "approved",
  "live",
  "delisted",
  "rejected",
];

const MOVES: Partial<Record<CreatorStatus, [CreatorStatus, string][]>> = {
  briefed: [["production", "Start production"]],
  production: [["review", "Send to review"]],
  review: [["production", "Back to production"]],
  approved: [["production", "Back to production"]],
  live: [["delisted", "Take down"]],
  delisted: [["live", "Put back live"]],
};

export function CreatorReviewPage() {
  const { data, error, refresh } = useCreatorData<Queue>("queue");
  const payouts = useAction();
  const [filter, setFilter] = useState<CreatorStatus | "all">("all");
  const rows = (data?.characters ?? [])
    .filter((c) => filter === "all" || c.status === filter)
    .toSorted((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  return (
    <>
      <PageHead
        title="Creator review"
        lead={
          data
            ? `${data.foundingTaken} of 10 founding spots taken. Nothing goes live without passing every check.`
            : undefined
        }
      >
        <button
          type="button"
          className="acct-btn"
          disabled={payouts.busy}
          onClick={() =>
            void payouts.run(async () => {
              const { sent } = await creatorsApi<{ sent: number }>("release-payouts");
              return `${sent} payouts sent.`;
            })
          }
        >
          Send due payouts
        </button>
      </PageHead>
      {payouts.status}
      <Status error={error} loading={!data && !error} />
      {data && (
        <div className="acct-field" style={{ maxWidth: 280, marginBottom: 16 }}>
          <label htmlFor="queue-filter">Show</label>
          <select
            id="queue-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as CreatorStatus | "all")}
          >
            <option value="all">Everything</option>
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      )}
      {data && !rows.length && <Panel>Nothing here.</Panel>}
      {data &&
        rows.map((row) => <Item key={row.id} row={row} checks={data.checks} refresh={refresh} />)}
    </>
  );
}

function Fields({ value }: { value: Record<string, string> | null }) {
  if (!value) return null;
  return (
    <dl style={{ display: "grid", gap: 8 }}>
      {Object.entries(value)
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k}>
            <dt className="acct-muted" style={{ fontSize: 12, textTransform: "uppercase" }}>
              {k}
            </dt>
            <dd style={{ whiteSpace: "pre-line" }}>{v}</dd>
          </div>
        ))}
    </dl>
  );
}

function Item({
  row,
  checks,
  refresh,
}: {
  row: Row;
  checks: Record<string, string>;
  refresh: () => void;
}) {
  const act = useAction();
  const run = (action: string, data: Record<string, unknown>, done: string) =>
    void act.run(async () => {
      await creatorsApi(action, { id: row.id, ...data });
      refresh();
      return done;
    });

  return (
    <Panel
      title={`${row.name} · ${row.creator?.display_name ?? row.email}`}
      action={<span className="acct-pill">{STATUS_LABELS[row.status]}</span>}
    >
      <p className="acct-muted" style={{ marginBottom: 12 }}>
        {row.email} · applied <Time value={row.created} />
        {row.founding ? " · founding" : ""}
        {row.fee_cents ? ` · fee $${row.fee_cents / 100}` : ""}
        {row.price_cents ? ` · price $${row.price_cents / 100}` : ""}
        {row.creator ? ` · payouts ${row.creator.payouts_ready ? "ready" : "not ready"}` : ""}
        {row.slug ? ` · /creators/${row.slug}` : ""}
      </p>
      {row.reports.length > 0 && (
        <div className="acct-note" data-tone="warn" style={{ marginBottom: 12 }}>
          <b>{row.reports.length} report(s)</b>
          {row.reports.map((r) => (
            <p key={r.id}>
              <Time value={r.created} />: {r.reason}
            </p>
          ))}
        </div>
      )}
      <details>
        <summary>Application</summary>
        <Fields value={row.application} />
      </details>
      {row.brief && (
        <details>
          <summary>Brief</summary>
          <Fields value={row.brief} />
        </details>
      )}

      {row.status === "applied" && (
        <form
          className="acct-inline"
          style={{ marginTop: 12 }}
          onSubmit={(e: FormEvent<HTMLFormElement>) => e.preventDefault()}
        >
          <div className="acct-field">
            <label htmlFor={`notes-${row.id}`}>Note to the creator (optional)</label>
            <input id={`notes-${row.id}`} name="notes" maxLength={2000} />
          </div>
          <button
            type="button"
            className="acct-btn primary"
            disabled={act.busy}
            onClick={(e) =>
              run(
                "decide",
                { accept: true, notes: fieldValue(e.currentTarget.form!, "notes") },
                "Accepted. The creator was emailed.",
              )
            }
          >
            Accept
          </button>
          <button
            type="button"
            className="acct-btn danger"
            disabled={act.busy}
            onClick={(e) =>
              run(
                "decide",
                { accept: false, notes: fieldValue(e.currentTarget.form!, "notes") },
                "Turned down.",
              )
            }
          >
            Turn down
          </button>
        </form>
      )}

      {MOVES[row.status] && (
        <div className="acct-actions" style={{ marginTop: 12 }}>
          {MOVES[row.status]!.map(([to, label]) => (
            <button
              key={to}
              type="button"
              className={to === "delisted" ? "acct-btn danger" : "acct-btn"}
              disabled={act.busy}
              onClick={() => run("move", { status: to }, "Moved.")}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {row.status === "review" && (
        <ReviewForm row={row} checks={checks} run={run} busy={act.busy} />
      )}

      {["production", "review", "approved", "live", "delisted"].includes(row.status) && (
        <>
          <PageForm row={row} run={run} busy={act.busy} />
          <ReleaseForm row={row} run={run} busy={act.busy} />
        </>
      )}

      {row.reviews.length > 0 && (
        <details>
          <summary>Review history</summary>
          {row.reviews.map((r) => (
            <p key={r.id}>
              <Time value={r.created} /> · {r.passed ? "passed" : "failed"}
              {r.notes ? ` · ${r.notes}` : ""}
            </p>
          ))}
        </details>
      )}
      {act.status}
    </Panel>
  );
}

type Run = (action: string, data: Record<string, unknown>, done: string) => void;

function ReviewForm({
  row,
  checks,
  run,
  busy,
}: {
  row: Row;
  checks: Record<string, string>;
  run: Run;
  busy: boolean;
}) {
  return (
    <form
      style={{ display: "grid", gap: 8, marginTop: 16 }}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const given = Object.fromEntries(Object.keys(checks).map((k) => [k, form.get(k) === "on"]));
        run(
          "review",
          { checks: given, notes: fieldValue(event.currentTarget, "notes") },
          "Review saved.",
        );
      }}
    >
      <b>Review and IP check</b>
      {Object.entries(checks).map(([key, label]) => (
        <label key={key} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <input type="checkbox" name={key} style={{ marginTop: 4 }} />
          {label}
        </label>
      ))}
      <div className="acct-field">
        <label htmlFor={`review-notes-${row.id}`}>Notes for the creator</label>
        <textarea id={`review-notes-${row.id}`} name="notes" rows={2} maxLength={3000} />
      </div>
      <button type="submit" className="acct-btn primary" disabled={busy}>
        Save review (all checks = approve)
      </button>
    </form>
  );
}

function PageForm({ row, run, busy }: { row: Row; run: Run; busy: boolean }) {
  const p = row.page ?? {};
  const text: [keyof CreatorPage, string, number][] = [
    ["tagline", "Tagline", 1],
    ["story", "Story", 5],
    ["personality", "Personality", 3],
    ["world", "World", 3],
    ["voice", "Voice", 2],
  ];
  return (
    <details style={{ marginTop: 16 }}>
      <summary>Character page</summary>
      <form
        style={{ display: "grid", gap: 10, marginTop: 10 }}
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const f = event.currentTarget;
          const lines = (name: string) =>
            fieldValue(f, name)
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean);
          run(
            "page",
            {
              slug: fieldValue(f, "slug"),
              featured: new FormData(f).get("featured") === "on",
              page: {
                ...Object.fromEntries(text.map(([k]) => [k, fieldValue(f, k)])),
                accent: fieldValue(f, "accent"),
                hero: fieldValue(f, "hero"),
                gallery: lines("gallery"),
                includes: lines("includes"),
              },
            },
            "Page saved.",
          );
        }}
      >
        <div className="acct-field">
          <label htmlFor={`slug-${row.id}`}>Page address (/creators/…)</label>
          <input id={`slug-${row.id}`} name="slug" defaultValue={row.slug ?? ""} maxLength={40} />
        </div>
        {text.map(([key, label, rows]) => (
          <div className="acct-field" key={key}>
            <label htmlFor={`${key}-${row.id}-page`}>{label}</label>
            <textarea
              id={`${key}-${row.id}-page`}
              name={key}
              rows={rows}
              defaultValue={(p[key] as string | undefined) ?? ""}
            />
          </div>
        ))}
        <div className="acct-field">
          <label htmlFor={`accent-${row.id}`}>Accent colour (#rrggbb)</label>
          <input
            id={`accent-${row.id}`}
            name="accent"
            defaultValue={p.accent ?? ""}
            maxLength={7}
          />
        </div>
        <div className="acct-field">
          <label htmlFor={`hero-${row.id}`}>
            Hero image (a /path on anuime.com or a Vercel Blob https link)
          </label>
          <input id={`hero-${row.id}`} name="hero" defaultValue={p.hero ?? ""} maxLength={300} />
        </div>
        <div className="acct-field">
          <label htmlFor={`gallery-${row.id}`}>Reference sheet images, one per line</label>
          <textarea
            id={`gallery-${row.id}`}
            name="gallery"
            rows={3}
            defaultValue={(p.gallery ?? []).join("\n")}
          />
        </div>
        <div className="acct-field">
          <label htmlFor={`includes-${row.id}`}>What's in the kit, one per line</label>
          <textarea
            id={`includes-${row.id}`}
            name="includes"
            rows={3}
            defaultValue={(p.includes ?? []).join("\n")}
          />
        </div>
        <label style={{ display: "flex", gap: 8 }}>
          <input type="checkbox" name="featured" defaultChecked={row.featured} /> Feature first on
          /creators
        </label>
        <button type="submit" className="acct-btn" disabled={busy}>
          Save page
        </button>
      </form>
    </details>
  );
}

function ReleaseForm({ row, run, busy }: { row: Row; run: Run; busy: boolean }) {
  return (
    <details style={{ marginTop: 12 }}>
      <summary>Kit release (buyers' download)</summary>
      <form
        className="acct-inline"
        style={{ marginTop: 10 }}
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const f = event.currentTarget;
          run(
            "release",
            { path: fieldValue(f, "path"), version: fieldValue(f, "version") },
            "Release added.",
          );
        }}
      >
        <div className="acct-field">
          <label htmlFor={`path-${row.id}`}>Zip path in the premium bucket</label>
          <input
            id={`path-${row.id}`}
            name="path"
            placeholder={`creators/${row.slug ?? "slug"}/1.0.0.zip`}
            required
          />
        </div>
        <div className="acct-field">
          <label htmlFor={`version-${row.id}`}>Version</label>
          <input id={`version-${row.id}`} name="version" defaultValue="1.0.0" maxLength={20} />
        </div>
        <button type="submit" className="acct-btn" disabled={busy}>
          Add release
        </button>
      </form>
    </details>
  );
}
