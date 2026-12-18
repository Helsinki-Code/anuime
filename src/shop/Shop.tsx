import { ProCollection, proVariantCount } from "@/components/premium/pro-collection";
import { AnuimeButton as Button } from "@/components/ui/anuime-button";
import { AnuimeInput as Input } from "@/components/ui/anuime-input";
import { AnuimeSelect as Select } from "@/components/ui/anuime-select";
import { AnuimeTextarea as Textarea } from "@/components/ui/anuime-textarea";
import type { CharacterId } from "@/lib/anuime/characters";

import { TemplatePreview } from "./TemplatePreview";
function characterFor(id: string | undefined): CharacterId {
  return id === "mochi" || id === "atlas" ? id : "kira";
}
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";

import { githubEnabled } from "./auth-settings";
import { annual, collections, products, themes, type SKU } from "./catalog";

import "./shop.css";

let client: ReturnType<typeof createClient> | undefined;
function auth() {
  const url = import.meta.env.VITE_SUPABASE_URL,
    key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw Error("Account setup is pending. You can still explore all previews.");
  return (client ??= createClient(url, key));
}
type Row = Record<string, string>;
type Result = { url?: string; message?: string; token?: string; rows?: Record<string, Row[]> };
async function call(action: string, data: Row = {}): Promise<Result> {
  const token = (await auth().auth.getSession()).data.session?.access_token;
  if (!token) {
    location.assign("/login?next=" + encodeURIComponent(location.pathname));
    return {};
  }
  const r = await fetch("/api/shop", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Request failed");
  return result;
}
function Action({
  label,
  action,
  data = {},
  fields = [],
  done,
}: {
  label: string;
  action: string;
  data?: Row;
  fields?: string[];
  done?: () => void;
}) {
  const character = characterFor(data.sku);
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = { ...data, ...Object.fromEntries(new FormData(e.currentTarget)) } as Row;
    wait(true);
    set("");
    try {
      if (action === "email" || action === "github") {
        const redirectTo =
          location.origin +
          "/login?next=" +
          encodeURIComponent(new URLSearchParams(location.search).get("next") || "/account");
        const { error } =
          action === "email"
            ? await auth().auth.signInWithOtp({
                email: values.email,
                options: { emailRedirectTo: redirectTo },
              })
            : await auth().auth.signInWithOAuth({ provider: "github", options: { redirectTo } });
        if (error) throw error;
        set(action === "email" ? "Check your inbox to finish signing in." : "Opening GitHub…");
      } else if (action === "signout") {
        await auth().auth.signOut();
        location.assign("/");
      } else {
        const r = await call(action, values);
        if (r.url) location.assign(r.url);
        else {
          set(r.token || r.message || "Saved");
          done?.();
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Please try again.";
      set(
        message === "Failed to fetch"
          ? "Could not reach the service. Check your connection and try again."
          : message,
      );
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      {fields.map((f) =>
        f === "description" ? (
          <Textarea key={f} label={f} character={character} name={f} required maxLength={4000} />
        ) : (
          <Input
            key={f}
            label={f}
            character={character}
            type={f === "email" ? "email" : "text"}
            name={f}
            required={!["website", "references"].includes(f)}
            maxLength={300}
          />
        ),
      )}
      <Button character={character} type="submit" disabled={busy}>
        {busy ? "Working…" : label}
      </Button>
      <output>{msg}</output>
    </form>
  );
}
function Nav() {
  return (
    <nav aria-label="Store">
      {["Pro", "Templates", "Pricing", "Agency", "Custom", "Showcase", "Account"].map((n) => (
        <a key={n} href={"/" + n.toLowerCase()}>
          {n}
        </a>
      ))}
    </nav>
  );
}
function Card({ id }: { id: SKU }) {
  const p = products[id];
  return (
    <article className={"anuime-system anuime-system-" + characterFor(id)}>
      {!annual(id) && <img loading="lazy" src={"/characters/" + id + "-key-art.webp"} alt="" />}
      <small>{annual(id) ? "Annual membership" : id + " / Template"}</small>
      <h2>{p.name}</h2>
      <p>{p.summary}</p>
      <a href={annual(id) ? "/" + id : "/templates/" + id}>
        Explore · ${p.price}
        {annual(id) ? "/yr" : ""} →
      </a>
    </article>
  );
}
function Gallery({ sku }: { sku: SKU }) {
  const id = sku === "agency" ? "pro" : sku;
  const [mobile, setMobile] = useState(false);
  return (
    <section className="demo">
      <div className="bar">
        <small>Application preview</small>
        <Button variant="secondary" aria-pressed={!mobile} onClick={() => setMobile(false)}>
          Desktop
        </Button>
        <Button variant="secondary" aria-pressed={mobile} onClick={() => setMobile(true)}>
          Phone
        </Button>
      </div>
      <img
        loading="lazy"
        style={{ margin: "auto", maxWidth: "100%", borderRadius: 10 }}
        src={"/store/" + id + "-" + (mobile ? 390 : 1280) + ".png"}
        alt={products[id].name + " application screen"}
      />
    </section>
  );
}
function Templates() {
  return (
    <div className="shelf">
      {themes.map((id) => (
        <Card key={id} id={id} />
      ))}
    </div>
  );
}
function Demo({
  initial = "kira",
  character,
  choose,
  screens = ["New project", "Invite team", "Ready"],
}: {
  initial?: CharacterId;
  character?: CharacterId;
  choose?: (value: CharacterId) => void;
  screens?: string[];
}) {
  const [local, setLocal] = useState(initial),
    theme = character ?? local,
    pick = choose ?? setLocal,
    [step, go] = useState(0),
    [width, size] = useState("100%"),
    [title, name] = useState("Orbit Studio");
  return (
    <section className={"demo anuime-system anuime-system-" + theme + " " + theme}>
      <div className="bar">
        {themes.map((t) => (
          <Button
            character={theme}
            variant="secondary"
            key={t}
            aria-pressed={theme === t}
            onClick={() => pick(t)}
          >
            {t}
          </Button>
        ))}
        <Select
          character={theme}
          label="Viewport"
          options={[
            { value: "100%", label: "Desktop" },
            { value: "680px", label: "Tablet" },
            { value: "340px", label: "Mobile" },
          ]}
          value={width}
          onChange={(e) => size(e.target.value)}
        />
      </div>
      <div className="scene" style={{ maxWidth: width }}>
        <img src={"/characters/" + theme + "-key-art.webp"} alt="" />
        <section>
          <small>
            {theme} · {step + 1} / {screens.length}
          </small>
          <h2>{screens[step]}</h2>
          <p>{title}</p>
          {!step ? (
            <Input
              character={theme}
              label="Demo project"
              value={title}
              onChange={(e) => name(e.target.value)}
            />
          ) : (
            <progress max={screens.length} value={step + 1} />
          )}
          <Button character={theme} onClick={() => go((step + 1) % screens.length)}>
            {step === screens.length - 1 ? "Replay" : "Next state →"}
          </Button>
        </section>
      </div>
      <small>Interactive concept preview · Sample data stays on this page</small>
    </section>
  );
}
export function StoreIntro({
  character,
  choose,
}: {
  character: CharacterId;
  choose: (value: CharacterId) => void;
}) {
  return (
    <div className="shop">
      <small>Product flows / 01</small>
      <h2>One workflow, three characters.</h2>
      <Demo character={character} choose={choose} />
      <a href="/pro">Explore all 40 screens →</a>
    </div>
  );
}
export function StoreEnd() {
  return (
    <div className="shop">
      <h2>Start with an application.</h2>
      <Templates />
      <h2>Building for clients?</h2>
      <p>Bring ten seats and unlimited client projects into one workspace.</p>
      <Nav />
      <details>
        <summary>Can I keep my projects after cancellation?</summary>Maintain shipped projects.
        Renew to start new ones. Standalone templates stay in your library.
      </details>
      <details>
        <summary>Can you design a new character?</summary>
        <a href="/custom">Request a custom system from $1,500.</a>
      </details>
    </div>
  );
}
function Account({ page }: { page: string }) {
  const [showGithub, setShowGithub] = useState(false);
  useEffect(() => {
    if (page !== "login") return;
    const controller = new AbortController();
    void githubEnabled(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      controller.signal,
    ).then((enabled) => {
      if (!controller.signal.aborted) setShowGithub(enabled);
    });
    return () => controller.abort();
  }, [page]);
  const [tables, update] = useState<Result["rows"]>(),
    [error, fail] = useState(""),
    [version, refresh] = useState(0);
  const done = () => refresh((v) => v + 1);
  useEffect(() => {
    if (page === "login") {
      try {
        const { data } = auth().auth.onAuthStateChange((_e, s) => {
          if (s) {
            const next = new URLSearchParams(location.search).get("next") || "";
            location.replace(
              /^\/[a-z0-9/-]+$/.test(next) && !next.startsWith("//") ? next : "/account",
            );
          }
        });
        return () => data.subscription.unsubscribe();
      } catch {
        return;
      }
    }
    call(page === "admin" ? "admin" : "account")
      .then((r) => update(r.rows))
      .catch((e) => fail(e.message));
  }, [version, page]);
  if (page === "login")
    return (
      <>
        <Action label="Send sign-in link" action="email" fields={["email"]} />
        {showGithub && <Action label="Continue with GitHub" action="github" />}
      </>
    );
  return (
    <>
      <nav>
        {["library", "team", "billing"].map((x) => (
          <a key={x} href={"/account/" + x}>
            {x}
          </a>
        ))}
      </nav>
      {page === "billing" && (
        <>
          <Action label="Manage billing" action="portal" />
          <Action
            label="Buy 20 Make Mascot credits · $9"
            action="checkout"
            data={{ sku: "credits20" }}
          />
          <Action
            label="Buy 60 Make Mascot credits · $24"
            action="checkout"
            data={{ sku: "credits60" }}
          />
          <Action
            label="Buy 150 Make Mascot credits · $54"
            action="checkout"
            data={{ sku: "credits150" }}
          />
          <p>One credit is one delivered mascot image. Off-model retries are free.</p>
        </>
      )}
      {page === "team" && (
        <>
          <Action label="Invite member" action="invite" fields={["email"]} done={done} />
          <Action
            label="Accept email invitation"
            action="accept"
            fields={["invitation"]}
            done={done}
          />
        </>
      )}
      {page === "library" && (
        <>
          <Action label="Generate or replace registry token" action="token" />
          <Action label="Revoke registry token" action="revoke" />
          <p>
            Use a bearer token with /api/premium/pro. The same token is your API key for the Make
            Mascot MCP tools. Keep it outside source control.
          </p>
        </>
      )}
      {page === "admin" && (
        <>
          <Action label="Block access" action="block" fields={["owner", "sku"]} done={done} />
          <Action label="Restore access" action="restore" fields={["owner", "sku"]} done={done} />
          <Action label="Update brief" action="status" fields={["id", "status"]} done={done} />
        </>
      )}
      <p role="status">{error || (!tables ? "Loading your account…" : "")}</p>
      {Object.entries(tables || {}).map(([key, rows]) => (
        <section key={key}>
          <h2>{key}</h2>
          {!rows.length && <p>Nothing here yet.</p>}
          {rows.map((row, i) => (
            <article key={i}>
              {Object.entries(row).map(([k, v]) => (
                <div key={k}>
                  <b>{k}</b> · {typeof v === "object" ? JSON.stringify(v) : String(v)}
                </div>
              ))}
              {key === "Downloads" && (
                <Action action="download" label="Download ZIP" data={{ id: row.id }} />
              )}
              {key === "Team" && (
                <Action action="remove" label="Remove" data={{ email: row.email }} done={done} />
              )}
            </article>
          ))}
        </section>
      ))}
      <Button onClick={done}>Refresh</Button>
      <Action action="signout" label="Sign out" />
    </>
  );
}

export function Shop({ page, slug }: { page: string; slug?: string }) {
  const sku = (slug || page) as SKU;
  const p = Object.hasOwn(products, sku) ? products[sku] : null;
  const screens =
    slug && Object.hasOwn(collections, slug) ? collections[slug as keyof typeof collections] : null;
  const titles: Record<string, string> = {
    pricing: "Choose your starting point.",
    pro: "From first login to checkout.",
    templates: "Three worlds. Three applications.",
    custom: "Create your own character.",
    agency: "One studio, ten seats.",
    license: "Usage & billing",
    showcase: "Explore the collection.",
  };
  return (
    <main
      className={"shop anuime-system anuime-system-" + characterFor(sku)}
      data-store={characterFor(sku)}
    >
      <Nav />
      <small>AnUIme / {page}</small>
      <h1>{slug ? (screens ? slug : p?.name || "Page unavailable") : titles[page] || page}</h1>
      {page === "pricing" && (
        <div className="shelf">
          <article>
            <small>Open source</small>
            <h2>Free · $0</h2>
            <p>51 controls, 12 expressive moments, Studio and MCP.</p>
            <a href="/components">Browse components →</a>
          </article>
          <Card id="pro" />
          <article>
            <h2>Templates</h2>
            <p>One purchase for one end product.</p>
            <a href="/templates">$79 to $149 →</a>
          </article>
          <Card id="agency" />
          <article>
            <h2>Custom</h2>
            <p>Original character systems built to your brief.</p>
            <a href="/custom">From $1,500 →</a>
          </article>
        </div>
      )}
      {((page === "templates" && !slug) || page === "showcase") && <Templates />}
      {p && (
        <>
          <p>{p.summary}</p>
          {annual(sku) ? <Gallery sku={sku} /> : <TemplatePreview character={characterFor(sku)} />}
          <Action
            label={"Get " + p.name + " · $" + p.price + (annual(sku) ? "/year" : " once")}
            action="checkout"
            data={{ sku }}
          />
          <p>
            {annual(sku)
              ? "Renews annually until canceled. Updates while subscribed."
              : "One end product · 12 months of updates · Keep your purchased version."}
          </p>
          {!annual(sku) && (
            <>
              <Gallery sku={sku} />
              <h2>Inside the package</h2>
              <p>
                React, TypeScript, source, setup guide and tests.{" "}
                {sku === "atlas"
                  ? "Includes database migrations and Stripe setup."
                  : "Includes local interactions and sample data. Connect your own backend."}
              </p>
            </>
          )}
        </>
      )}
      {page === "agency" && (
        <p>
          Owner plus nine collaborators. Manage seats, share Pro collections and get priority email
          support. Purchase a separate license for each template project.
        </p>
      )}
      {((page === "pro" && !slug) || page === "agency") && (
        <>
          <p>
            {Object.keys(collections).length} collections ·{" "}
            {Object.values(collections).flat().length} screens · {proVariantCount} themed variants
            across Kira, Mochi and Atlas.
          </p>
          <ProCollection collection="authentication" />
          <div className="shelf">
            {Object.entries(collections).map(([key, items]) => (
              <article key={key}>
                <h2>
                  <a href={"/pro/" + key}>{key} →</a>
                </h2>
                <p>{items.join(" · ")}</p>
              </article>
            ))}
          </div>
        </>
      )}
      {screens && (
        <>
          <ProCollection collection={slug ?? ""} />
          <p>{screens.join(" · ")} / Includes source and interaction tests.</p>
          <a href="/pro">Get Pro · $49/year →</a>
        </>
      )}
      {page === "custom" && (
        <>
          <p>
            Character identity · $1,500+ / 10 controls and typography
            <br />
            Product system · $3,500+ / 25 controls and five screens
            <br />
            Enterprise · $7,500+ / integration, documentation and training
          </p>
          <p>
            Sign in before submitting. We review the brief, agree on scope and send a Stripe invoice
            after approval.
          </p>
          <a href="/login?next=/custom">Sign in →</a>
          <Action
            label="Submit project brief"
            action="brief"
            fields={[
              "company",
              "contact",
              "website",
              "audience",
              "character",
              "components",
              "budget",
              "timeline",
              "references",
              "description",
            ]}
          />
        </>
      )}
      {page === "license" && (
        <>
          <h2>Free</h2>
          <p>Existing open-source licenses continue to apply.</p>
          <h2>Annual plans</h2>
          <p>
            Pro covers one developer’s own products. Agency includes ten seats and unlimited client
            end products. After expiration maintain shipped projects only. Renew for new projects,
            downloads and updates.
          </p>
          <h2>Templates</h2>
          <p>
            Each purchase covers one end product, including a client project. Keep the purchased
            release and receive updates for twelve months. No standalone redistribution of premium
            source. Custom engagements use separate agreements.
          </p>
          <h2>Privacy and cancellations</h2>
          <p>
            Manage renewals in Billing. Contact support with your order number for refund review. We
            store email, order records, submitted briefs and download logs to provide your account.
            Stripe processes payments.
          </p>
        </>
      )}
      {["login", "library", "billing", "team", "account", "admin"].includes(page) && (
        <Account page={page} />
      )}
      <footer>
        <a href="/license">Licensing and billing</a> · <a href="/account/library">Your library</a>
      </footer>
    </main>
  );
}
