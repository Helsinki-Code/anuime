import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import quality from "@/lib/anuime/component-quality.json";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/quality")({
  head: () =>
    getSeoHead({
      title: "Component quality dashboard",
      description:
        "Every AnUIme implementation assessed against ten criteria, with its status: Ready, Needs polish, Rebuild or Experimental.",
      path: "/quality",
    }),
  component: QualityPage,
});

const statuses = ["Ready", "Needs polish", "Rebuild", "Experimental"] as const;
type Status = (typeof statuses)[number];
const kinds = ["Component", "Advanced", "Block"] as const;
type Kind = (typeof kinds)[number];

function QualityPage() {
  const [status, setStatus] = useState<Status | "all">("all");
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [query, setQuery] = useState("");
  const visible = useMemo(
    () =>
      quality.items.filter(
        (item) =>
          (status === "all" || item.status === status) &&
          (kind === "all" || item.kind === kind) &&
          item.name.includes(query.trim().toLowerCase()),
      ),
    [status, kind, query],
  );

  return (
    <main className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
      <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">Quality</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        Component quality dashboard
      </h1>
      <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
        {quality.items.length} registry items ({quality.implementations} character implementations)
        are checked against ten criteria on every build. Automated checks flag likely gaps; a human
        review sets the final status. Regenerate with <code>node scripts/component-audit.mjs</code>.
      </p>

      <dl className="mt-8 grid grid-cols-2 gap-px border bg-border sm:grid-cols-4">
        {statuses.map((value) => (
          <div key={value} className="bg-background p-4">
            <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {value}
            </dt>
            <dd className="mt-1 text-3xl font-semibold">{quality.summary[value]}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase">Search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="button, dock, checkout…"
            className="min-h-10 border bg-background px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase">Status</span>
          <select
            value={status}
            onChange={(event) =>
              setStatus(statuses.find((value) => value === event.target.value) ?? "all")
            }
            className="min-h-10 border bg-background px-3"
          >
            <option value="all">All statuses</option>
            {statuses.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase">Kind</span>
          <select
            value={kind}
            onChange={(event) =>
              setKind(kinds.find((value) => value === event.target.value) ?? "all")
            }
            className="min-h-10 border bg-background px-3"
          >
            <option value="all">All kinds</option>
            {kinds.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <p className="ml-auto text-sm text-muted-foreground" aria-live="polite">
          {visible.length} shown
        </p>
      </div>

      <div className="mt-4 overflow-x-auto border">
        <table className="w-full min-w-[960px] text-sm">
          <caption className="sr-only">Quality checks per registry item</caption>
          <thead className="bg-muted/40 text-left">
            <tr>
              <th scope="col" className="p-3">
                Item
              </th>
              <th scope="col" className="p-3">
                Status
              </th>
              {quality.criteria.map((criterion) => (
                <th
                  key={criterion.key}
                  scope="col"
                  className="p-2 text-center font-mono text-[10px] font-normal tracking-[0.06em] uppercase"
                  title={criterion.label}
                >
                  <abbr title={criterion.label} className="no-underline">
                    {criterion.label.split(" ")[0]}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.name} className="border-t">
                <th scope="row" className="p-3 text-left font-normal">
                  <Link
                    to="/registry/$name"
                    params={{ name: item.name }}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {item.kind} · {item.characters.join(", ")}
                  </span>
                  {item.note ? (
                    <span className="block text-xs text-muted-foreground">{item.note}</span>
                  ) : null}
                </th>
                <td className="p-3">
                  <span className="quality-status" data-status={item.status}>
                    {item.status}
                  </span>
                </td>
                {quality.criteria.map((criterion) => {
                  const ok = new Map(Object.entries(item.checks)).get(criterion.key);
                  return (
                    <td key={criterion.key} className="p-2 text-center">
                      <span aria-hidden="true">{ok ? "✓" : "!"}</span>
                      <span className="sr-only">
                        {criterion.label}: {ok ? "passes" : "needs review"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
