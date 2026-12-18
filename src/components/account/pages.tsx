import { IconDownload, IconExternalLink, IconTrash } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { accountApi, auth, shopApi, useAccountData } from "@/account/client";

import { signOut } from "./shell";
import {
  BrandIcon,
  CopyButton,
  Empty,
  PageHead,
  Panel,
  Status,
  Tile,
  Time,
  formatDate,
  fieldValue,
  useAction,
} from "./ui";

// ── Shared shapes ──────────────────────────────────────────────────────────────────

type LedgerRow = { credits: number; reason: string; created: string; kind: string };
type Plan = { sku: string; status: string; ends: string; canceling: boolean } | null;
type MascotSlot = {
  id: string;
  status: string;
  where: string;
  kind: string;
  png: string | null;
  webp: string | null;
  alt: string;
};
type MascotSite = {
  id: string;
  site: string;
  character: string;
  status: string;
  created: string;
  slotCount: number;
  job: { id: string; status: string; created: string } | null;
  slots: MascotSlot[];
};

const PLAN_NAMES: Record<string, string> = { pro: "Pro", agency: "Agency" };
const usd = (cents: number) =>
  new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).format(cents / 100);

const Cap = ({ children }: { children: string }) => (
  <span style={{ textTransform: "capitalize" }}>{children}</span>
);

function Amount({ credits }: { credits: number }) {
  return (
    <span className="acct-amount" data-sign={credits > 0 ? "plus" : "minus"}>
      {credits > 0 ? "+" : "−"}
      {Math.abs(credits)} {Math.abs(credits) === 1 ? "credit" : "credits"}
    </span>
  );
}

function LedgerList({ rows }: { rows: LedgerRow[] }) {
  return (
    <div className="acct-rows">
      {rows.map((row, i) => (
        <div className="acct-row" key={i}>
          <div className="acct-row-main">
            <b>{row.reason}</b>
            <Time value={row.created} />
          </div>
          <Amount credits={row.credits} />
        </div>
      ))}
    </div>
  );
}

function planLabel(plan: Plan) {
  if (!plan) return "Free";
  return PLAN_NAMES[plan.sku] ?? plan.sku;
}

// ── Overview ──────────────────────────────────────────────────────────────────────

export function OverviewPage() {
  const { data, error } = useAccountData<{
    email: string;
    credits: number;
    ledger: LedgerRow[];
    plan: Plan;
    keyCount: number;
    connections: number;
    mascots: MascotSite[];
  }>("overview");
  return (
    <>
      <PageHead
        title="Your AnUIme account"
        lead="Credits, keys and mascot jobs for the Make Mascot MCP tools. The free components and tools need none of this."
      />
      <Status error={error} loading={!data && !error} />
      {data && (
        <>
          <div className="acct-grid">
            <Panel className="acct-stat">
              <small>Mascot credits</small>
              <strong>{data.credits}</strong>
              <Link className="acct-link" to="/account/billing">
                Buy credits
              </Link>
            </Panel>
            <Panel className="acct-stat">
              <small>Plan</small>
              <strong>{planLabel(data.plan)}</strong>
              {data.plan ? (
                <span className="acct-muted">
                  {data.plan.canceling ? "Ends" : "Renews"} {formatDate(data.plan.ends)}
                </span>
              ) : (
                <a className="acct-link" href="/pricing">
                  See Pro and Agency prices
                </a>
              )}
            </Panel>
            <Panel className="acct-stat">
              <small>MCP access</small>
              <strong>{data.keyCount + data.connections}</strong>
              <span className="acct-muted">
                {data.connections} signed-in {data.connections === 1 ? "app" : "apps"} ·{" "}
                {data.keyCount} API {data.keyCount === 1 ? "key" : "keys"}
              </span>
            </Panel>
          </div>

          <div className="acct-grid two">
            <Link to="/account/connect" className="acct-panel acct-card">
              <div className="acct-panel-head">
                <h2>Connect your editor</h2>
                <span style={{ display: "flex", gap: 6 }}>
                  <Tile name="claude" />
                  <Tile name="cursor" />
                  <Tile name="vscode" />
                </span>
              </div>
              <p className="acct-muted">
                Add https://anuime.com/mcp/account in Claude, Cursor or VS Code and sign in once in
                the browser.
              </p>
            </Link>
            <Link to="/account/keys" className="acct-panel acct-card">
              <div className="acct-panel-head">
                <h2>Create an API key</h2>
              </div>
              <p className="acct-muted">
                For CI, scripts and tools without browser sign-in. Shown once, revoke any time.
              </p>
            </Link>
          </div>

          <Panel
            title="Recent mascot jobs"
            action={
              data.mascots.length ? (
                <Link className="acct-link" to="/account/mascots">
                  See all mascots
                </Link>
              ) : undefined
            }
          >
            {data.mascots.length ? (
              <MascotRows sites={data.mascots} />
            ) : (
              <Empty
                title="No mascot plans yet"
                text="Ask your agent to run anuime_scan_site on your project. Plans and images show up here."
              >
                <Link className="acct-btn" to="/account/connect">
                  Set up the MCP connector
                </Link>
              </Empty>
            )}
          </Panel>

          <Panel
            title="Credit history"
            action={
              <Link className="acct-link" to="/account/billing">
                Open billing
              </Link>
            }
          >
            {data.ledger.length ? (
              <LedgerList rows={data.ledger} />
            ) : (
              <p className="acct-muted">
                No credits bought or spent yet. One credit is one delivered mascot image.
              </p>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

// ── Credits & billing ─────────────────────────────────────────────────────────────

export function BillingPage() {
  const { data, error } = useAccountData<{
    credits: number;
    ledger: LedgerRow[];
    packs: { sku: string; name: string; credits: number; price: number }[];
    hasCustomer: boolean;
  }>("billing");
  const buy = useAction();
  const portal = useAction();
  const [paid, setPaid] = useState(false);
  useEffect(() => setPaid(new URLSearchParams(location.search).has("paid")), []);
  const best = data?.packs.reduce((a, b) => (b.price / b.credits < a.price / a.credits ? b : a));

  return (
    <>
      <PageHead
        title="Credits and billing"
        lead="Make Mascot runs on prepaid credits. One credit is one delivered image; off-model retries are free and credits do not expire."
      >
        {data?.hasCustomer && (
          <button
            type="button"
            className="acct-btn"
            disabled={portal.busy}
            onClick={() =>
              void portal.run(async () => {
                const r = await shopApi<{ url?: string }>("portal");
                if (r.url) location.assign(r.url);
              })
            }
          >
            <IconExternalLink size={16} aria-hidden />
            Open invoices and cards
          </button>
        )}
      </PageHead>
      {portal.status}
      {paid && (
        <p className="acct-note" role="status">
          Payment received. Credits appear here as soon as Stripe confirms it, usually within a
          minute.
        </p>
      )}
      <Status error={error} loading={!data && !error} />
      {data && (
        <>
          <Panel className="acct-stat">
            <small>Balance</small>
            <strong>
              {data.credits} {data.credits === 1 ? "credit" : "credits"}
            </strong>
          </Panel>
          <div className="acct-grid">
            {data.packs.map((pack) => (
              <Panel
                key={pack.sku}
                className="acct-pack"
                {...(pack.sku === best?.sku ? { "data-best": "" } : {})}
              >
                <small className="acct-muted">{pack.credits} credits</small>
                <strong>${pack.price}</strong>
                <span className="acct-muted">
                  ${(pack.price / pack.credits).toFixed(2)} per image
                </span>
                <button
                  type="button"
                  className={"acct-btn" + (pack.sku === best?.sku ? " primary" : "")}
                  disabled={buy.busy}
                  onClick={() =>
                    void buy.run(async () => {
                      const r = await shopApi<{ url?: string }>("checkout", { sku: pack.sku });
                      if (r.url) location.assign(r.url);
                    })
                  }
                >
                  Buy {pack.credits} credits
                </button>
              </Panel>
            ))}
          </div>
          {buy.status}
          <Panel title="Credit history">
            {data.ledger.length ? (
              <LedgerList rows={data.ledger} />
            ) : (
              <p className="acct-muted">
                Nothing yet. Bought, spent and refunded credits list here.
              </p>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

// ── Purchases ─────────────────────────────────────────────────────────────────────

export function PurchasesPage() {
  const { data, error } = useAccountData<{
    subscriptions: { sku: string; status: string; ends: string; canceling: boolean }[];
    orders: { sku: string; cents: number; paid_at: string; refunded: boolean }[];
    exclusives: { character: string; status: string; created: string }[];
    exclusivePrice: number;
    downloads: { id: string; sku: string; version: string; published: string }[];
  }>("purchases");
  const download = useAction();
  const nothing =
    data &&
    !data.subscriptions.length &&
    !data.orders.length &&
    !data.exclusives.length &&
    !data.downloads.length;

  return (
    <>
      <PageHead
        title="Purchases"
        lead="Plans, templates and exclusive mascot variants on this account, with their downloads."
      />
      <Status error={error} loading={!data && !error} />
      {nothing && (
        <Panel>
          <Empty
            title="No purchases yet"
            text="Pro is $49 a year for 40 themed screens. Templates start at $79 for one end product."
          >
            <a className="acct-btn primary" href="/pricing">
              See prices
            </a>
          </Empty>
        </Panel>
      )}
      {data && !nothing && (
        <>
          {!!data.subscriptions.length && (
            <Panel title="Plans">
              <div className="acct-rows">
                {data.subscriptions.map((s, i) => (
                  <div className="acct-row" key={i}>
                    <div className="acct-row-main">
                      <b>{PLAN_NAMES[s.sku] ?? s.sku}</b>
                      <span>
                        {s.canceling ? "Ends" : "Renews"} {formatDate(s.ends)}
                      </span>
                    </div>
                    <span className="acct-pill" data-tone={s.status === "active" ? "good" : "warn"}>
                      {s.status === "active" ? "Active" : s.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {!!data.orders.length && (
            <Panel title="Templates">
              <div className="acct-rows">
                {data.orders.map((o, i) => (
                  <div className="acct-row" key={i}>
                    <div className="acct-row-main">
                      <b style={{ textTransform: "capitalize" }}>{o.sku} template</b>
                      <Time value={o.paid_at} />
                    </div>
                    <div className="acct-row-end">
                      <span className="acct-amount">{usd(o.cents)}</span>
                      {o.refunded && <span className="acct-pill">Refunded</span>}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {!!data.exclusives.length && (
            <Panel title="Exclusive mascot variants">
              <div className="acct-rows">
                {data.exclusives.map((x) => (
                  <div className="acct-row" key={x.character}>
                    <div className="acct-row-main">
                      <b style={{ textTransform: "capitalize" }}>{x.character} variant</b>
                      <Time value={x.created} />
                    </div>
                    <span
                      className="acct-pill"
                      data-tone={x.status === "approved" ? "good" : "warn"}
                    >
                      {x.status === "approved" ? "Ready" : "In review"}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {!!data.downloads.length && (
            <Panel title="Downloads">
              <div className="acct-rows">
                {data.downloads.map((d) => (
                  <div className="acct-row" key={d.id}>
                    <div className="acct-row-main">
                      <b style={{ textTransform: "capitalize" }}>
                        {d.sku} {d.version}
                      </b>
                      <Time value={d.published} />
                    </div>
                    <button
                      type="button"
                      className="acct-btn"
                      disabled={download.busy}
                      onClick={() =>
                        void download.run(async () => {
                          const r = await shopApi<{ url?: string }>("download", { id: d.id });
                          if (r.url) location.assign(r.url);
                        })
                      }
                    >
                      <IconDownload size={16} aria-hidden />
                      Download ZIP
                    </button>
                  </div>
                ))}
              </div>
              {download.status}
            </Panel>
          )}
        </>
      )}
    </>
  );
}

// ── API keys and connected apps ───────────────────────────────────────────────────

type KeyRow = {
  id: string;
  name: string;
  prefix: string;
  created: string;
  last_used: string | null;
};
type AppRow = { id: string; app: string; created: string; last_used: string | null };

export function KeysPage() {
  const { data, error, refresh } = useAccountData<{ keys: KeyRow[]; connections: AppRow[] }>(
    "keys",
  );
  const create = useAction();
  const revoke = useAction();
  const [secret, setSecret] = useState<{ secret: string; name: string }>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = fieldValue(form, "name");
    void create.run(async () => {
      const r = await accountApi<{ secret: string; name: string }>("createKey", { name });
      setSecret(r);
      form.reset();
      refresh();
    });
  }

  return (
    <>
      <PageHead
        title="API keys"
        lead="Keys let scripts, CI and MCP clients without browser sign-in use your account. Each key can spend your mascot credits and download your Pro releases."
      />
      <Panel title="Create a key">
        <form className="acct-inline" onSubmit={submit}>
          <div className="acct-field">
            <label htmlFor="key-name">Key name</label>
            <input
              id="key-name"
              name="name"
              required
              maxLength={60}
              placeholder="Cursor on my laptop"
            />
          </div>
          <button type="submit" className="acct-btn primary" disabled={create.busy}>
            Create key
          </button>
        </form>
        {create.status}
        {secret && (
          <div className="acct-note" role="status">
            <b>Copy “{secret.name}” now.</b> AnUIme stores only a fingerprint, so this is the only
            time the key is shown.
            <div className="acct-secret">
              <code>{secret.secret}</code>
              <CopyButton value={secret.secret} label="Copy key" />
            </div>
          </div>
        )}
      </Panel>

      <Status error={error} loading={!data && !error} />
      {data && (
        <>
          <Panel title="Your keys">
            {data.keys.length ? (
              <div className="acct-rows">
                {data.keys.map((k) => (
                  <div className="acct-row" key={k.id}>
                    <div className="acct-row-main">
                      <b>{k.name}</b>
                      <span>
                        <code>{k.prefix === "legacy" ? "registry token" : k.prefix + "…"}</code> ·
                        created {formatDate(k.created)} · last used {formatDate(k.last_used)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="acct-btn danger"
                      disabled={revoke.busy}
                      onClick={() => {
                        if (
                          !confirm(`Revoke “${k.name}”? Anything using it stops working at once.`)
                        )
                          return;
                        void revoke.run(async () => {
                          await accountApi("revokeKey", { id: k.id });
                          refresh();
                          return `Revoked “${k.name}”.`;
                        });
                      }}
                    >
                      <IconTrash size={16} aria-hidden />
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="acct-muted">No keys yet. Browser sign-in needs none.</p>
            )}
            {revoke.status}
          </Panel>
          <ConnectedApps rows={data.connections} refresh={refresh} />
        </>
      )}
    </>
  );
}

function ConnectedApps({ rows, refresh }: { rows: AppRow[]; refresh: () => void }) {
  const disconnect = useAction();
  return (
    <Panel title="Signed-in apps">
      {rows.length ? (
        <div className="acct-rows">
          {rows.map((g) => (
            <div className="acct-row" key={g.id}>
              <div className="acct-row-main">
                <b>{g.app}</b>
                <span>
                  Connected {formatDate(g.created)} · last used {formatDate(g.last_used)}
                </span>
              </div>
              <button
                type="button"
                className="acct-btn danger"
                disabled={disconnect.busy}
                onClick={() =>
                  void disconnect.run(async () => {
                    await accountApi("disconnect", { id: g.id });
                    refresh();
                    return `Disconnected ${g.app}.`;
                  })
                }
              >
                Disconnect
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="acct-muted">
          Apps you allow through browser sign-in list here.{" "}
          <Link className="acct-link" to="/account/connect">
            Connect one
          </Link>
        </p>
      )}
      {disconnect.status}
    </Panel>
  );
}

// ── Connect MCP ───────────────────────────────────────────────────────────────────

const SIGNED_IN = "https://anuime.com/mcp/account";
const FREE = "https://anuime.com/mcp";

const CLIENTS = {
  claude: {
    label: "Claude",
    icon: "claude",
    steps: [
      "Open Settings, then Connectors, and choose Add custom connector.",
      `Name it AnUIme and paste ${SIGNED_IN} as the URL.`,
      "Choose Connect. A browser tab opens on anuime.com: sign in and choose Allow.",
    ],
    code: null,
  },
  "claude-code": {
    label: "Claude Code",
    icon: "claude",
    steps: [
      "Run this in your project, then type /mcp and choose AnUIme to sign in in the browser.",
    ],
    code: `claude mcp add --transport http anuime ${SIGNED_IN}`,
  },
  cursor: {
    label: "Cursor",
    icon: "cursor",
    steps: [
      "Add this to .cursor/mcp.json (or Settings → MCP → Add new server).",
      "Cursor shows Needs login next to AnUIme: choose it, sign in, choose Allow.",
    ],
    code: JSON.stringify({ mcpServers: { anuime: { url: SIGNED_IN } } }, null, 2),
  },
  vscode: {
    label: "VS Code",
    icon: "vscode",
    steps: [
      "Add this to .vscode/mcp.json, then choose Start above the server name.",
      "VS Code asks to sign in to anuime.com: allow it, sign in, choose Allow.",
    ],
    code: JSON.stringify({ servers: { anuime: { type: "http", url: SIGNED_IN } } }, null, 2),
  },
} as const;

export function ConnectPage() {
  const [client, setClient] = useState<keyof typeof CLIENTS>("claude");
  const chosen = CLIENTS[client];
  return (
    <>
      <PageHead
        title="Connect the AnUIme MCP"
        lead="Two addresses, one server. The free tools work on either; Make Mascot needs to know which account to charge."
      />
      <div className="acct-grid two">
        <Panel title="Signed in (recommended)">
          <p className="acct-muted" style={{ marginBottom: 12 }}>
            Your editor opens anuime.com once, you choose Allow, and every tool runs on your
            account. No key to copy.
          </p>
          <div className="acct-secret">
            <code>{SIGNED_IN}</code>
            <CopyButton value={SIGNED_IN} />
          </div>
        </Panel>
        <Panel title="Free tools, no account">
          <p className="acct-muted" style={{ marginBottom: 12 }}>
            Components, themes, characters and anuime_review. Mascot tools here ask for an API key.
          </p>
          <div className="acct-secret">
            <code>{FREE}</code>
            <CopyButton value={FREE} />
          </div>
        </Panel>
      </div>

      <Panel title="Set it up in your tool">
        <div className="acct-tools" role="group" aria-label="Choose your tool">
          {(Object.keys(CLIENTS) as (keyof typeof CLIENTS)[]).map((id) => (
            <button
              key={id}
              type="button"
              className="acct-btn"
              aria-pressed={client === id}
              onClick={() => setClient(id)}
            >
              <BrandIcon name={CLIENTS[id].icon} />
              {CLIENTS[id].label}
            </button>
          ))}
        </div>
        <ol className="acct-steps">
          {chosen.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {chosen.code && (
          <div className="acct-secret">
            <code className="acct-code">{chosen.code}</code>
            <CopyButton value={chosen.code} />
          </div>
        )}
      </Panel>

      <Panel title="With an API key instead">
        <p className="acct-muted" style={{ marginBottom: 12 }}>
          For CI, scripts or a client without browser sign-in, send a key from{" "}
          <Link className="acct-link" to="/account/keys">
            API keys
          </Link>{" "}
          as a header on either address.
        </p>
        <code className="acct-code">Authorization: Bearer anu_sk_…</code>
      </Panel>
    </>
  );
}

// ── Mascots ───────────────────────────────────────────────────────────────────────

const STATUS: Record<string, string> = {
  draft: "Planned",
  quoted: "Quoted",
  generating: "Generating",
  done: "Delivered",
};

function MascotRows({ sites }: { sites: MascotSite[] }) {
  return (
    <div className="acct-rows">
      {sites.map((s) => (
        <div className="acct-row" key={s.id}>
          <div className="acct-row-main">
            <b>{s.site}</b>
            <span>
              <Cap>{s.character}</Cap> · {s.slotCount} {s.slotCount === 1 ? "image" : "images"} ·{" "}
              {formatDate(s.created)}
            </span>
          </div>
          <span className="acct-pill" data-tone={s.status === "done" ? "good" : undefined}>
            {STATUS[s.status] ?? s.status}
          </span>
        </div>
      ))}
    </div>
  );
}

export function MascotsPage() {
  const { data, error } = useAccountData<{ sites: MascotSite[] }>("mascots");
  return (
    <>
      <PageHead
        title="Mascots"
        lead="Every Make Mascot plan your agents made, with the delivered images to download as WebP or PNG."
      />
      <Status error={error} loading={!data && !error} />
      {data && !data.sites.length && (
        <Panel>
          <Empty
            title="No mascot plans yet"
            text="Connect the MCP and ask your agent to plan a mascot for your site with anuime_scan_site. Scans and quotes are free."
          >
            <Link className="acct-btn primary" to="/account/connect">
              Set up the MCP connector
            </Link>
          </Empty>
        </Panel>
      )}
      {data?.sites.map((site) => (
        <Panel
          key={site.id}
          title={site.site}
          action={
            <span className="acct-pill" data-tone={site.status === "done" ? "good" : undefined}>
              {STATUS[site.status] ?? site.status}
            </span>
          }
        >
          <p className="acct-muted">
            <Cap>{site.character}</Cap> · {site.slotCount} {site.slotCount === 1 ? "slot" : "slots"}{" "}
            · planned {formatDate(site.created)}
          </p>
          {site.slots.length ? (
            <div className="acct-shots">
              {site.slots.map((slot) => (
                <div className="acct-shot" key={slot.id}>
                  {slot.png ? (
                    <a
                      className="acct-frame"
                      href={slot.webp ?? slot.png}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img src={slot.webp ?? slot.png} alt={slot.alt} loading="lazy" />
                    </a>
                  ) : (
                    <div className="acct-frame" data-empty>
                      {slot.status === "failed" ? "Not delivered" : "In progress"}
                    </div>
                  )}
                  <span>{slot.where || slot.kind}</span>
                  {slot.png && (
                    <span>
                      <a className="acct-link" href={slot.png} download>
                        PNG
                      </a>
                      {slot.webp && (
                        <>
                          {" · "}
                          <a className="acct-link" href={slot.webp} download>
                            WebP
                          </a>
                        </>
                      )}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="acct-muted" style={{ marginTop: 8 }}>
              Not generated yet. Ask your agent to run anuime_quote, then anuime_generate_mascot.
            </p>
          )}
        </Panel>
      ))}
    </>
  );
}

// ── Team (Agency) ─────────────────────────────────────────────────────────────────

export function TeamPage() {
  const invite = useAction();
  const accept = useAction();
  const formRun =
    (action: ReturnType<typeof useAction>, name: string, field: string) =>
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const value = fieldValue(form, field);
      void action.run(async () => {
        const r = await shopApi<{ message?: string }>(name, { [field]: value });
        form.reset();
        return r.message || "Done.";
      });
    };
  return (
    <>
      <PageHead
        title="Team"
        lead="Agency includes you and nine teammates, who share the Pro collection. Teammates sign in with the invited email."
      />
      <Panel title="Invite a teammate">
        <form className="acct-inline" onSubmit={formRun(invite, "invite", "email")}>
          <div className="acct-field">
            <label htmlFor="invite-email">Teammate's email</label>
            <input id="invite-email" name="email" type="email" required maxLength={200} />
          </div>
          <button type="submit" className="acct-btn primary" disabled={invite.busy}>
            Send invite
          </button>
        </form>
        {invite.status}
      </Panel>
      <Panel title="Join a team">
        <form className="acct-inline" onSubmit={formRun(accept, "accept", "invitation")}>
          <div className="acct-field">
            <label htmlFor="invite-code">Invitation code from the email</label>
            <input id="invite-code" name="invitation" required maxLength={60} />
          </div>
          <button type="submit" className="acct-btn" disabled={accept.busy}>
            Join team
          </button>
        </form>
        {accept.status}
      </Panel>
    </>
  );
}

// ── Settings ──────────────────────────────────────────────────────────────────────

type Identity = { provider: string; identity_id: string; identity_data?: { email?: string } };

export function SettingsPage() {
  const [identities, setIdentities] = useState<Identity[]>();
  const [email, setEmail] = useState("");
  const [loadError, setLoadError] = useState("");
  const link = useAction();
  const remove = useAction();
  useEffect(() => {
    void (async () => {
      try {
        const client = auth();
        const { data } = await client.auth.getUser();
        setEmail(data.user?.email ?? "");
        const result = await client.auth.getUserIdentities();
        if (result.error) throw result.error;
        setIdentities(result.data.identities as Identity[]);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Could not load your sign-in methods.");
      }
    })();
  }, []);
  const has = (provider: string) => identities?.some((i) => i.provider === provider);

  return (
    <>
      <PageHead title="Settings" lead={email ? `Signed in as ${email}.` : undefined} />
      <Panel title="Sign-in methods">
        <Status error={loadError} loading={!identities && !loadError} />
        {identities && (
          <div className="acct-rows">
            {(["google", "github"] as const).map((provider) => (
              <div className="acct-row" key={provider}>
                <div
                  className="acct-row-main"
                  style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
                >
                  <Tile name={provider} />
                  <b>{provider === "google" ? "Google" : "GitHub"}</b>
                </div>
                {has(provider) ? (
                  <span className="acct-pill" data-tone="good">
                    Linked
                  </span>
                ) : (
                  <button
                    type="button"
                    className="acct-btn"
                    disabled={link.busy}
                    onClick={() =>
                      void link.run(async () => {
                        const { error } = await auth().auth.linkIdentity({
                          provider,
                          options: {
                            redirectTo: location.origin + "/auth/callback?next=/account/settings",
                          },
                        });
                        if (error)
                          throw Error(
                            /manual linking/i.test(error.message)
                              ? "Linking is switched off for this project. Sign out and sign in with that method: accounts with the same verified email join up."
                              : error.message,
                          );
                      })
                    }
                  >
                    Link {provider === "google" ? "Google" : "GitHub"}
                  </button>
                )}
              </div>
            ))}
            <div className="acct-row">
              <div className="acct-row-main">
                <b>Email link</b>
                <span>{email}</span>
              </div>
              <span className="acct-pill" data-tone="good">
                Always on
              </span>
            </div>
          </div>
        )}
        {link.status}
      </Panel>

      <Panel title="Sign out">
        <p className="acct-muted" style={{ marginBottom: 12 }}>
          Signs out this browser. Apps connected through MCP stay connected until you disconnect
          them under API keys.
        </p>
        <button type="button" className="acct-btn" onClick={() => void signOut()}>
          Sign out
        </button>
      </Panel>

      <Panel title="Delete account">
        <p className="acct-muted" style={{ marginBottom: 12 }}>
          We delete your profile, keys, plans and images, and keep only the payment records the law
          asks us to keep. Unused credits are not refunded. Type your email to confirm.
        </p>
        <form
          className="acct-inline"
          onSubmit={(event) => {
            event.preventDefault();
            const confirmEmail = fieldValue(event.currentTarget, "confirm");
            void remove.run(async () => {
              await accountApi("requestDeletion", { confirm: confirmEmail.trim().toLowerCase() });
              return "Request sent. We email you when the account is deleted.";
            });
          }}
        >
          <div className="acct-field">
            <label htmlFor="delete-confirm">Your email</label>
            <input id="delete-confirm" name="confirm" type="email" required autoComplete="off" />
          </div>
          <button type="submit" className="acct-btn danger" disabled={remove.busy}>
            Request deletion
          </button>
        </form>
        {remove.status}
      </Panel>
    </>
  );
}
