import { IconExternalLink } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { post } from "@/account/client";
import {
  CopyButton,
  Empty,
  PageHead,
  Panel,
  Status,
  Time,
  fieldValue,
  useAction,
} from "@/components/account/ui";
import { MIN_PRICE_CENTS, STATUS_LABELS, type CreatorStatus } from "@/creators/catalog";

export const creatorsApi = <T,>(action: string, data: Record<string, unknown> = {}) =>
  post<T>("/api/creators", { action, ...data });

type Brief = Record<string, string> | null;
type CharacterRow = {
  id: string;
  name: string;
  slug: string | null;
  status: CreatorStatus;
  founding: boolean;
  feeCents: number | null;
  priceCents: number | null;
  notes: string | null;
  brief: Brief;
  hasRelease: boolean;
  published: string | null;
};
type Sale = {
  payment: string;
  character: string;
  currency: string;
  gross: number;
  net: number;
  share: number;
  amount: number;
  source: string;
  status: string;
  availableAt: string;
  created: string;
};
type Dashboard = {
  profile: {
    displayName: string;
    bio: string | null;
    country: string | null;
    connected: boolean;
    payoutsReady: boolean;
  } | null;
  characters: CharacterRow[];
  sales: Sale[];
  foundingLeft: number;
  countries: Record<string, string>;
  admin: boolean;
};

const money = (amount: number, currency = "usd") =>
  new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase() }).format(
    amount / 100,
  );

const TONE: Partial<Record<CreatorStatus, string>> = {
  live: "good",
  approved: "good",
  accepted: "warn",
  paid: "warn",
  rejected: "warn",
  delisted: "warn",
};

export function useCreatorData<T>(action: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    creatorsApi<T>(action)
      .then((value) => live && setData(value))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [action, version]);
  return { data, error, refresh: () => setVersion((v) => v + 1) };
}

export function CreatorDashboardPage() {
  const { data, error, refresh } = useCreatorData<Dashboard>("dashboard");
  return (
    <>
      <PageHead
        title="Creator"
        lead="Your characters, from application to sales, and the payouts Stripe sends you."
      >
        {data?.admin && (
          <Link className="acct-btn" to="/account/creator-review">
            Review queue
          </Link>
        )}
      </PageHead>
      <Status error={error} loading={!data && !error} />
      {data && !data.characters.length && (
        <Panel>
          <Empty
            title="No character yet"
            text={
              data.foundingLeft > 0
                ? `${data.foundingLeft} founding spots are still open at $699.`
                : "Apply and we'll invite you as places open."
            }
          >
            <a className="acct-btn primary" href="/creators#apply" style={{ marginTop: 12 }}>
              Apply for a character
            </a>
          </Empty>
        </Panel>
      )}
      {data?.characters.map((c) => (
        <CharacterPanel key={c.id} row={c} refresh={refresh} />
      ))}
      {data?.profile && <Payouts data={data} refresh={refresh} />}
      {data && data.sales.length > 0 && <Sales data={data} />}
    </>
  );
}

function CharacterPanel({ row, refresh }: { row: CharacterRow; refresh: () => void }) {
  const pay = useAction();
  const save = useAction();
  return (
    <Panel
      title={row.name}
      action={
        <span className="acct-pill" data-tone={TONE[row.status]}>
          {STATUS_LABELS[row.status]}
        </span>
      }
    >
      {row.founding && <p className="acct-muted">Founding creator</p>}
      {row.notes && <p className="acct-note">{row.notes}</p>}

      {row.status === "applied" && (
        <p className="acct-muted">We read every application and reply by email within a week.</p>
      )}

      {row.status === "accepted" && row.feeCents && (
        <div className="acct-actions">
          <button
            type="button"
            className="acct-btn primary"
            disabled={pay.busy}
            onClick={() =>
              void pay.run(async () => {
                const { url } = await creatorsApi<{ url: string }>("payFee", { id: row.id });
                location.assign(url);
              })
            }
          >
            Pay {money(row.feeCents)} and start
          </button>
          {pay.status}
        </div>
      )}

      {(row.status === "paid" || row.status === "briefed") && (
        <BriefForm row={row} refresh={refresh} />
      )}

      {(row.status === "production" || row.status === "review") && (
        <p className="acct-muted">
          {row.status === "production"
            ? "We're building your character. We'll send reference sheets for your approval."
            : "Your character is in our review and originality check."}
        </p>
      )}

      {(row.status === "approved" || row.status === "live") && (
        <>
          <form
            className="acct-inline"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const price = fieldValue(event.currentTarget, "price");
              void save.run(async () => {
                await creatorsApi("listing", { id: row.id, price });
                refresh();
                return "Price saved.";
              });
            }}
          >
            <div className="acct-field">
              <label htmlFor={`price-${row.id}`}>
                Price in US dollars (from ${MIN_PRICE_CENTS / 100})
              </label>
              <input
                id={`price-${row.id}`}
                name="price"
                inputMode="numeric"
                defaultValue={row.priceCents ? row.priceCents / 100 : ""}
                required
              />
            </div>
            <button type="submit" className="acct-btn" disabled={save.busy}>
              Save price
            </button>
          </form>
          {row.status === "approved" && (
            <div className="acct-actions" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="acct-btn primary"
                disabled={save.busy || !row.priceCents}
                onClick={() =>
                  void save.run(async () => {
                    await creatorsApi("publish", { id: row.id });
                    refresh();
                    return "Published.";
                  })
                }
              >
                Publish {row.name}
              </button>
              {!row.hasRelease && (
                <span className="acct-muted">We're uploading your kit; publishing opens then.</span>
              )}
            </div>
          )}
          {row.status === "live" && row.slug && (
            <div className="acct-actions" style={{ marginTop: 12 }}>
              <a className="acct-btn" href={`/creators/${row.slug}`}>
                View page <IconExternalLink size={16} aria-hidden />
              </a>
              <CopyButton
                value={`https://anuime.com/creators/${row.slug}?ref=${row.slug}`}
                label="Copy your sales link"
              />
            </div>
          )}
          {save.status}
        </>
      )}
    </Panel>
  );
}

const BRIEF_FIELDS: [string, string, string][] = [
  ["look", "Look", "Face, hair, eyes, build, outfit, colours"],
  ["personality", "Personality", "How they think, talk and react"],
  ["world", "World and backstory", "Where they come from and what they want"],
  ["voice", "Voice", "How they sound"],
  ["signature", "Signature moves and props", "A weapon, a tool, a gesture"],
  ["components", "Components", "What the kit should feel like in a product"],
  ["references", "References", "Links to your sketches or mood images"],
  ["avoid", "Avoid", "Anything the character must never be"],
];

function BriefForm({ row, refresh }: { row: CharacterRow; refresh: () => void }) {
  const send = useAction();
  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(BRIEF_FIELDS.map(([k]) => [k, fieldValue(form, k)]));
        void send.run(async () => {
          await creatorsApi("brief", { id: row.id, ...values });
          refresh();
          return "Brief sent. We'll start on the reference sheets.";
        });
      }}
      style={{ display: "grid", gap: 14 }}
    >
      <p className="acct-muted">
        {row.status === "briefed"
          ? "Brief received. You can still change it until production starts."
          : "Paid, thank you. Write the brief so we can start."}
      </p>
      {BRIEF_FIELDS.map(([key, label, hint]) => (
        <div className="acct-field" key={key}>
          <label htmlFor={`${key}-${row.id}`}>
            {label} <span className="acct-muted">· {hint}</span>
          </label>
          <textarea
            id={`${key}-${row.id}`}
            name={key}
            rows={key === "look" || key === "personality" ? 4 : 2}
            defaultValue={row.brief?.[key] ?? ""}
            required={key === "look" || key === "personality"}
            maxLength={3000}
          />
        </div>
      ))}
      <button type="submit" className="acct-btn primary" disabled={send.busy}>
        {row.status === "briefed" ? "Update brief" : "Send brief"}
      </button>
      {send.status}
    </form>
  );
}

function Payouts({ data, refresh }: { data: Dashboard; refresh: () => void }) {
  const connect = useAction();
  const profile = data.profile!;
  return (
    <Panel
      title="Payouts"
      action={
        <span className="acct-pill" data-tone={profile.payoutsReady ? "good" : "warn"}>
          {profile.payoutsReady ? "Ready" : profile.connected ? "Finish setup" : "Not set up"}
        </span>
      }
    >
      <p className="acct-muted" style={{ marginBottom: 12 }}>
        Stripe checks your identity and bank, then pays your share of each sale after the refund
        window. If your country isn't listed, email us and we'll arrange payouts with you.
      </p>
      {profile.payoutsReady ? (
        <button
          type="button"
          className="acct-btn"
          disabled={connect.busy}
          onClick={() =>
            void connect.run(async () => {
              const { url } = await creatorsApi<{ url: string }>("payouts");
              window.open(url, "_blank", "noopener");
            })
          }
        >
          Open Stripe payouts <IconExternalLink size={16} aria-hidden />
        </button>
      ) : (
        <form
          className="acct-inline"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const country = fieldValue(event.currentTarget, "country");
            void connect.run(async () => {
              const { url } = await creatorsApi<{ url: string }>("connect", { country });
              location.assign(url);
            });
          }}
        >
          {!profile.connected && (
            <div className="acct-field">
              <label htmlFor="payout-country">Country you're paid in</label>
              <select id="payout-country" name="country" required defaultValue="">
                <option value="" disabled>
                  Choose a country
                </option>
                {Object.entries(data.countries).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button type="submit" className="acct-btn primary" disabled={connect.busy}>
            {profile.connected ? "Continue setup with Stripe" : "Set up payouts with Stripe"}
          </button>
        </form>
      )}
      {connect.status}
      <button type="button" className="acct-link" onClick={refresh} style={{ marginTop: 10 }}>
        Check again
      </button>
    </Panel>
  );
}

function Sales({ data }: { data: Dashboard }) {
  const name = (id: string) => data.characters.find((c) => c.id === id)?.name ?? "Character";
  const sum = (status: string) =>
    data.sales.filter((s) => s.status === status).reduce((t, s) => t + s.amount, 0);
  const currency = data.sales[0]?.currency ?? "usd";
  return (
    <Panel title="Sales">
      <div className="acct-grid" style={{ marginBottom: 16 }}>
        <div className="acct-stat">
          <span>Waiting for payout</span>
          <b>{money(sum("held"), currency)}</b>
        </div>
        <div className="acct-stat">
          <span>Paid to you</span>
          <b>{money(sum("transferred"), currency)}</b>
        </div>
        <div className="acct-stat">
          <span>Sales</span>
          <b>
            {data.sales.filter((s) => s.status !== "refunded" && s.status !== "reversed").length}
          </b>
        </div>
      </div>
      <div className="acct-rows">
        {data.sales.map((s) => (
          <div className="acct-row" key={s.payment}>
            <div className="acct-row-main">
              <b>
                {name(s.character)} · {money(s.amount, s.currency)}
              </b>
              <span>
                <Time value={s.created} /> · {s.share}% of {money(s.net, s.currency)} after Stripe
                fees ·{" "}
                {s.source === "anuime"
                  ? "buyer came from AnUIme marketing"
                  : s.source === "creator"
                    ? "buyer came from your link"
                    : "direct"}
              </span>
            </div>
            <span
              className="acct-pill"
              data-tone={
                s.status === "transferred" ? "good" : s.status === "held" ? undefined : "warn"
              }
            >
              {s.status === "held" ? (
                <>
                  Pays <Time value={s.availableAt} />
                </>
              ) : s.status === "transferred" ? (
                "Paid out"
              ) : (
                "Refunded"
              )}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
