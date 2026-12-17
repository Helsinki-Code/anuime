import { useState } from "react";
import type { FormEvent } from "react";

import { AnuimeAtlasAssemblyButton } from "../../../registry/items/components/anuime-atlas-assembly-button/anuime-atlas-assembly-button";
import { AnuimeAtlasAssemblyReveal } from "../../../registry/items/components/anuime-atlas-assembly-reveal/anuime-atlas-assembly-reveal";
import { AnuimeAtlasDiagnosticInput } from "../../../registry/items/components/anuime-atlas-diagnostic-input/anuime-atlas-diagnostic-input";
import { AnuimeAtlasDockNavigation } from "../../../registry/items/components/anuime-atlas-dock-navigation/anuime-atlas-dock-navigation";
import { AnuimeAtlasEmptyState } from "../../../registry/items/components/anuime-atlas-empty-state/anuime-atlas-empty-state";
import { AnuimeAtlasEngineeringHud } from "../../../registry/items/components/anuime-atlas-engineering-hud/anuime-atlas-engineering-hud";
import { AnuimeAtlasGridLoader } from "../../../registry/items/components/anuime-atlas-grid-loader/anuime-atlas-grid-loader";
import { AnuimeAtlasStructuralDivider } from "../../../registry/items/components/anuime-atlas-structural-divider/anuime-atlas-structural-divider";
import { AnuimeAtlasSuccess } from "../../../registry/items/components/anuime-atlas-success/anuime-atlas-success";
import { AnuimeAtlasSystemToast } from "../../../registry/items/components/anuime-atlas-system-toast/anuime-atlas-system-toast";
import { oneOf, PremiumFrame, useToast } from "./premium-frame";

export const roles = ["owner", "admin", "member", "viewer"] as const;
export type Role = (typeof roles)[number];
export const permissions = {
  "View dashboards": ["owner", "admin", "member", "viewer"],
  "Edit projects": ["owner", "admin", "member"],
  "Invite people": ["owner", "admin"],
  "Manage billing": ["owner"],
  "Delete workspace": ["owner"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof permissions;

export function can(role: Role, permission: Permission) {
  return (permissions[permission] as readonly Role[]).includes(role);
}

export interface TeamMember {
  email: string;
  name: string;
  role: Role;
}
export function inviteError(email: string, team: TeamMember[], pending: string[], seats: number) {
  const value = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid work email.";
  if (team.some((m) => m.email === value)) return "This person is already on the team.";
  if (pending.includes(value)) return "An invitation is already pending.";
  if (team.length + pending.length >= seats)
    return "No seats left. Upgrade the plan to invite more.";
  return null;
}
/** A workspace always keeps at least one owner. */
export function changeRole(team: TeamMember[], email: string, role: Role): TeamMember[] | null {
  const owners = team.filter((m) => m.role === "owner");
  const target = team.find((m) => m.email === email);
  if (!target) return null;
  if (target.role === "owner" && role !== "owner" && owners.length === 1) return null;
  return team.map((m) => (m.email === email ? { ...m, role } : m));
}

export const plans = [
  {
    id: "starter",
    name: "Starter",
    price: 0,
    seats: 3,
    features: ["1 workspace", "7-day history"],
  },
  {
    id: "team",
    name: "Team",
    price: 29,
    seats: 10,
    features: ["5 workspaces", "90-day history", "Roles"],
  },
  {
    id: "scale",
    name: "Scale",
    price: 99,
    seats: 50,
    features: ["Unlimited workspaces", "Audit log", "SSO"],
  },
] as const;
export type PlanId = (typeof plans)[number]["id"];

const analytics = {
  "7d": [42, 51, 47, 63, 58, 71, 69],
  "30d": [
    38, 40, 44, 41, 47, 52, 49, 55, 58, 54, 60, 63, 61, 66, 70, 68, 72, 69, 74, 78, 75, 80, 83, 79,
    85, 88, 86, 90, 93, 91,
  ],
} as const;
type Range = keyof typeof analytics;
const pages = ["dashboard", "workspaces", "team", "billing", "settings"] as const;
type Page = (typeof pages)[number];
const viewStates = ["live", "loading", "empty", "error"] as const;
type ViewState = (typeof viewStates)[number];
const permissionNames = Object.keys(permissions).filter(
  (key): key is Permission => key in permissions,
);

function SignIn({ onSignedIn }: { onSignedIn: (email: string) => void }) {
  const [email, setEmail] = useState("ada@orbit.studio");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [magic, setMagic] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: typeof error = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email.";
    if (!magic && password.length < 8) next.password = "Passwords have at least 8 characters.";
    setError(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (!magic && password === "wrong-password") {
        setError({ form: "Email or password is incorrect. Try again or use a magic link." });
        return;
      }
      onSignedIn(email);
    }, 700);
  };
  return (
    <form className="as-signin" onSubmit={submit} noValidate>
      <p className="as-eyebrow">Atlas Ops · sign in</p>
      <h2>Welcome back</h2>
      {error.form && (
        <AnuimeAtlasSystemToast
          title="Sign-in failed"
          description={error.form}
          tone="error"
          code="AUTH-401"
        />
      )}
      <AnuimeAtlasDiagnosticInput
        label="Work email"
        type="email"
        autoComplete="email"
        value={email}
        error={error.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {!magic && (
        <AnuimeAtlasDiagnosticInput
          label="Password"
          type="password"
          autoComplete="current-password"
          hint="Use any 8 characters. Type wrong-password to see the error state."
          value={password}
          error={error.password}
          onChange={(event) => setPassword(event.target.value)}
        />
      )}
      <AnuimeAtlasAssemblyButton type="submit" loading={busy}>
        {magic ? "Send magic link" : "Sign in"}
      </AnuimeAtlasAssemblyButton>
      <button type="button" className="as-link" onClick={() => setMagic(!magic)}>
        {magic ? "Use a password instead" : "Email me a magic link"}
      </button>
      <p className="as-note">
        The package signs in with Supabase Auth. This preview keeps everything in memory.
      </p>
    </form>
  );
}

function Chart({ range }: { range: Range }) {
  const data = analytics[range];
  const max = Math.max(...data);
  const [table, setTable] = useState(false);
  return (
    <figure className="as-chart">
      <figcaption>
        Active sessions, last {range === "7d" ? "7 days" : "30 days"}
        <button type="button" className="as-link" onClick={() => setTable(!table)}>
          {table ? "Show chart" : "Show as table"}
        </button>
      </figcaption>
      {table ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Sessions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((value, i) => (
              <tr key={i}>
                <td>Day {i + 1}</td>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <svg
          viewBox={`0 0 ${data.length * 10} 100`}
          role="img"
          aria-label={`Sessions rose from ${data[0]} to ${data.at(-1)}`}
          preserveAspectRatio="none"
        >
          {data.map((value, i) => (
            <rect
              key={i}
              x={i * 10 + 1.5}
              width={7}
              y={100 - (value / max) * 92}
              height={(value / max) * 92}
              rx={1}
            />
          ))}
        </svg>
      )}
    </figure>
  );
}

export function AtlasSaas() {
  const [user, setUser] = useState<string | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [view, setView] = useState<ViewState>("live");
  const [range, setRange] = useState<Range>("7d");
  const [workspaces, setWorkspaces] = useState(["Orbit Studio", "Field research"]);
  const [active, setActive] = useState("Orbit Studio");
  const [workspaceName, setWorkspaceName] = useState("");
  const [team, setTeam] = useState<TeamMember[]>([
    { email: "ada@orbit.studio", name: "Ada", role: "owner" },
    { email: "lin@orbit.studio", name: "Lin", role: "admin" },
  ]);
  const [pending, setPending] = useState<string[]>(["sam@orbit.studio"]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("member");
  const [inviteProblem, setInviteProblem] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanId>("starter");
  const [checkout, setCheckout] = useState<PlanId | null>(null);
  const [paying, setPaying] = useState(false);
  const [cancelAt, setCancelAt] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<{ id: string; amount: number; date: string }[]>([]);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [toast, showToast, dismiss] = useToast<{
    title: string;
    tone: "success" | "error" | "info";
    code?: string;
  }>();

  const current = plans.find((p) => p.id === plan)!;
  const myRole = team.find((m) => m.email === user)?.role ?? "owner";
  const duplicate = workspaces.some((w) => w.toLowerCase() === workspaceName.trim().toLowerCase());

  if (!user)
    return (
      <PremiumFrame character="atlas" title="Atlas SaaS platform">
        <SignIn
          onSignedIn={(email) => {
            setUser(email.toLowerCase());
            if (!team.some((m) => m.email === email.toLowerCase()))
              setTeam((t) => [
                { email: email.toLowerCase(), name: email.split("@")[0], role: "owner" },
                ...t.map((m) => (m.role === "owner" ? { ...m, role: "admin" as Role } : m)),
              ]);
          }}
        />
      </PremiumFrame>
    );

  const body = () => {
    if (view === "loading") return <AnuimeAtlasGridLoader label={`Loading ${page}`} />;
    if (view === "error")
      return (
        <div className="as-state">
          <AnuimeAtlasSystemToast
            title="Could not reach the workspace service"
            description="Your data is safe. Retry, or check the status page."
            tone="error"
            code="NET-503"
          />
          <AnuimeAtlasAssemblyButton onClick={() => setView("live")}>
            Retry
          </AnuimeAtlasAssemblyButton>
        </div>
      );
    if (view === "empty")
      return (
        <AnuimeAtlasEmptyState
          title={`No ${page === "team" ? "teammates" : page} data yet`}
          description="Connect a data source or invite your team to fill this view."
          action={
            <AnuimeAtlasAssemblyButton onClick={() => setView("live")}>
              Load sample data
            </AnuimeAtlasAssemblyButton>
          }
        />
      );
    switch (page) {
      default:
      case "dashboard":
        return (
          <>
            <div className="as-row">
              <h2>{active}</h2>
              <div role="group" aria-label="Range" className="as-seg">
                {(["7d", "30d"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={range === r}
                    onClick={() => setRange(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <dl className="as-kpis">
              <div>
                <dt>Active sessions</dt>
                <dd>{analytics[range].at(-1)}</dd>
              </div>
              <div>
                <dt>Conversion</dt>
                <dd>{range === "7d" ? "4.2%" : "3.9%"}</dd>
              </div>
              <div>
                <dt>Seats used</dt>
                <dd>
                  {team.length + pending.length} / {current.seats}
                </dd>
              </div>
            </dl>
            <Chart key={range} range={range} />
            <AnuimeAtlasEngineeringHud
              title="Service health"
              load={range === "7d" ? 62 : 71}
              systems={[
                { label: "Auth", status: "nominal", reading: "99.99%" },
                { label: "Database", status: "nominal", reading: "38 ms" },
                { label: "Webhooks", status: "degraded", reading: "Retrying 2" },
              ]}
            />
          </>
        );
      case "workspaces":
        return (
          <>
            <h2>Workspaces</h2>
            <ul className="as-list">
              {workspaces.map((w) => (
                <li key={w}>
                  <strong>{w}</strong>
                  {w === active ? (
                    <span className="as-badge">Current</span>
                  ) : (
                    <AnuimeAtlasAssemblyButton
                      variant="outline"
                      onClick={() => {
                        setActive(w);
                        showToast({ title: `Switched to ${w}`, tone: "info" });
                      }}
                    >
                      Switch
                    </AnuimeAtlasAssemblyButton>
                  )}
                </li>
              ))}
            </ul>
            <form
              className="as-inline"
              onSubmit={(event) => {
                event.preventDefault();
                const name = workspaceName.trim();
                if (!name || duplicate) return;
                if (plan === "starter" && workspaces.length >= 2) {
                  showToast({
                    title: "Starter includes two workspaces here. Upgrade for more.",
                    tone: "error",
                    code: "PLAN-402",
                  });
                  return;
                }
                setWorkspaces([...workspaces, name]);
                setActive(name);
                setWorkspaceName("");
                showToast({ title: `Created ${name}`, tone: "success" });
              }}
            >
              <AnuimeAtlasDiagnosticInput
                label="New workspace"
                value={workspaceName}
                maxLength={48}
                error={duplicate ? "Choose a unique name." : undefined}
                onChange={(event) => setWorkspaceName(event.target.value)}
              />
              <AnuimeAtlasAssemblyButton
                type="submit"
                disabled={!workspaceName.trim() || duplicate}
              >
                Create
              </AnuimeAtlasAssemblyButton>
            </form>
          </>
        );
      case "team":
        return (
          <>
            <h2>Team</h2>
            <table className="as-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => (
                  <tr key={m.email}>
                    <td>
                      {m.name}
                      <small>{m.email}</small>
                    </td>
                    <td>
                      <select
                        aria-label={`Role for ${m.name}`}
                        value={m.role}
                        disabled={!can(myRole, "Invite people")}
                        onChange={(event) => {
                          const role = oneOf(roles, event.target.value);
                          const next = role ? changeRole(team, m.email, role) : null;
                          if (next) setTeam(next);
                          else
                            showToast({
                              title: "A workspace needs at least one owner.",
                              tone: "error",
                              code: "ROLE-409",
                            });
                        }}
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {pending.map((email) => (
                  <tr key={email}>
                    <td>
                      {email}
                      <small>Invitation pending</small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="as-link"
                        onClick={() =>
                          showToast({ title: `Invitation resent to ${email}`, tone: "info" })
                        }
                      >
                        Resend
                      </button>{" "}
                      <button
                        type="button"
                        className="as-link"
                        onClick={() => setPending(pending.filter((p) => p !== email))}
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <form
              className="as-inline"
              onSubmit={(event) => {
                event.preventDefault();
                const problem = inviteError(inviteEmail, team, pending, current.seats);
                setInviteProblem(problem);
                if (problem) return;
                setPending([...pending, inviteEmail.trim().toLowerCase()]);
                showToast({
                  title: `Invited ${inviteEmail.trim()} as ${inviteRole}`,
                  tone: "success",
                });
                setInviteEmail("");
              }}
            >
              <AnuimeAtlasDiagnosticInput
                label="Invite by email"
                type="email"
                value={inviteEmail}
                error={inviteProblem ?? undefined}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
              <label className="as-select">
                Role
                <select
                  value={inviteRole}
                  onChange={(event) => setInviteRole(oneOf(roles, event.target.value) ?? "member")}
                >
                  {roles
                    .filter((r) => r !== "owner")
                    .map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                </select>
              </label>
              <AnuimeAtlasAssemblyButton type="submit" disabled={!can(myRole, "Invite people")}>
                Send invite
              </AnuimeAtlasAssemblyButton>
            </form>
            <AnuimeAtlasStructuralDivider label="Permissions" />
            <table className="as-table as-matrix">
              <thead>
                <tr>
                  <th scope="col">Action</th>
                  {roles.map((r) => (
                    <th key={r} scope="col">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permissionNames.map((p) => (
                  <tr key={p}>
                    <th scope="row">{p}</th>
                    {roles.map((r) => (
                      <td key={r} aria-label={can(r, p) ? "Allowed" : "Not allowed"}>
                        {can(r, p) ? "●" : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        );
      case "billing":
        return (
          <>
            <h2>Billing</h2>
            <p>
              {current.name} plan · ${current.price}/month · {current.seats} seats
              {cancelAt && <> · Cancels on {cancelAt}</>}
            </p>
            <ul className="as-plans">
              {plans.map((p) => (
                <li key={p.id} data-current={p.id === plan || undefined}>
                  <h3>{p.name}</h3>
                  <p className="as-price">
                    ${p.price}
                    <small>/mo</small>
                  </p>
                  <ul>
                    {p.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  {p.id === plan ? (
                    <span className="as-badge">Current plan</span>
                  ) : (
                    <AnuimeAtlasAssemblyButton
                      variant={p.price > current.price ? "solid" : "outline"}
                      disabled={!can(myRole, "Manage billing")}
                      onClick={() => setCheckout(p.id)}
                    >
                      {p.price > current.price ? "Upgrade" : "Downgrade"}
                    </AnuimeAtlasAssemblyButton>
                  )}
                </li>
              ))}
            </ul>
            {checkout && (
              <AnuimeAtlasAssemblyReveal>
                <div
                  className="as-dialog"
                  role="dialog"
                  aria-modal="false"
                  aria-labelledby="as-checkout-title"
                >
                  <h3 id="as-checkout-title">
                    Confirm change to {plans.find((p) => p.id === checkout)!.name}
                  </h3>
                  <p>
                    The package opens Stripe Checkout here. This preview simulates a test-mode
                    payment with card 4242 4242 4242 4242.
                  </p>
                  <div className="as-row">
                    <AnuimeAtlasAssemblyButton variant="outline" onClick={() => setCheckout(null)}>
                      Cancel
                    </AnuimeAtlasAssemblyButton>
                    <AnuimeAtlasAssemblyButton
                      loading={paying}
                      onClick={() => {
                        setPaying(true);
                        window.setTimeout(() => {
                          const next = plans.find((p) => p.id === checkout)!;
                          setPaying(false);
                          setPlan(next.id);
                          setCancelAt(null);
                          setCheckout(null);
                          if (next.price > 0)
                            setInvoices((list) => [
                              {
                                id: `INV-${1040 + list.length}`,
                                amount: next.price,
                                date: "Today",
                              },
                              ...list,
                            ]);
                          showToast({
                            title: `Now on ${next.name}`,
                            tone: "success",
                            code: "STRIPE-TEST",
                          });
                        }, 900);
                      }}
                    >
                      Confirm
                    </AnuimeAtlasAssemblyButton>
                  </div>
                </div>
              </AnuimeAtlasAssemblyReveal>
            )}
            {plan !== "starter" && (
              <AnuimeAtlasAssemblyButton
                variant="outline"
                onClick={() => {
                  setCancelAt(cancelAt ? null : "the end of this period");
                  showToast({
                    title: cancelAt
                      ? "Subscription resumed"
                      : "Subscription will cancel at period end",
                    tone: "info",
                  });
                }}
              >
                {cancelAt ? "Resume subscription" : "Cancel subscription"}
              </AnuimeAtlasAssemblyButton>
            )}
            <AnuimeAtlasStructuralDivider label="Invoices" />
            {invoices.length === 0 ? (
              <AnuimeAtlasEmptyState
                title="No invoices yet"
                description="Invoices appear here after your first paid month."
              />
            ) : (
              <ul className="as-list">
                {invoices.map((i) => (
                  <li key={i.id}>
                    <strong>{i.id}</strong> <span>{i.date}</span> <span>${i.amount}.00 · Paid</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      case "settings":
        return (
          <>
            <h2>Settings</h2>
            <form
              className="as-stack"
              onSubmit={(event) => {
                event.preventDefault();
                showToast({ title: "Profile saved", tone: "success" });
              }}
            >
              <AnuimeAtlasDiagnosticInput
                label="Display name"
                defaultValue={team.find((m) => m.email === user)?.name}
              />
              <AnuimeAtlasDiagnosticInput
                label="Email"
                type="email"
                defaultValue={user}
                hint="Changing email sends a confirmation link."
              />
              <AnuimeAtlasAssemblyButton type="submit">Save profile</AnuimeAtlasAssemblyButton>
            </form>
            <AnuimeAtlasStructuralDivider label="Danger zone" />
            <form
              className="as-stack as-danger"
              onSubmit={(event) => {
                event.preventDefault();
                if (confirmDelete !== active) return;
                const rest = workspaces.filter((w) => w !== active);
                setWorkspaces(rest);
                setActive(rest[0] ?? "");
                setConfirmDelete("");
                showToast({ title: `Deleted ${active}`, tone: "info" });
              }}
            >
              <AnuimeAtlasDiagnosticInput
                label={`Type ${active} to delete this workspace`}
                value={confirmDelete}
                onChange={(event) => setConfirmDelete(event.target.value)}
              />
              <AnuimeAtlasAssemblyButton
                type="submit"
                variant="outline"
                disabled={!active || confirmDelete !== active || !can(myRole, "Delete workspace")}
              >
                Delete workspace
              </AnuimeAtlasAssemblyButton>
            </form>
            <AnuimeAtlasAssemblyButton variant="outline" onClick={() => setUser(null)}>
              Sign out
            </AnuimeAtlasAssemblyButton>
          </>
        );
    }
  };

  return (
    <PremiumFrame character="atlas" title="Atlas SaaS platform">
      <div className="as">
        <header className="as-header">
          <strong>Atlas Ops</strong>
          <label className="as-select">
            Workspace
            <select value={active} onChange={(event) => setActive(event.target.value)}>
              {workspaces.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <label className="as-select">
            Preview state
            <select
              value={view}
              onChange={(event) => setView(oneOf(viewStates, event.target.value) ?? "live")}
            >
              <option value="live">Live data</option>
              <option value="loading">Loading</option>
              <option value="empty">Empty</option>
              <option value="error">Error</option>
            </select>
          </label>
        </header>
        <AnuimeAtlasDockNavigation
          aria-label="Application"
          value={page}
          onValueChange={(value) => setPage(oneOf(pages, value) ?? "dashboard")}
          items={[
            { value: "dashboard", label: "Dashboard" },
            { value: "workspaces", label: "Workspaces" },
            { value: "team", label: "Team" },
            { value: "billing", label: "Billing" },
            { value: "settings", label: "Settings" },
          ]}
        />
        <main className="as-main">
          {active || page !== "dashboard" ? (
            body()
          ) : (
            <AnuimeAtlasEmptyState
              title="No workspace"
              description="Create a workspace to get started."
            />
          )}
        </main>
        {toast?.tone === "success" && toast.code === "STRIPE-TEST" && (
          <AnuimeAtlasSuccess label="Subscription active" />
        )}
        {toast && (
          <div className="premium-toast">
            <AnuimeAtlasSystemToast
              title={toast.title}
              tone={toast.tone}
              code={toast.code}
              onDismiss={dismiss}
            />
          </div>
        )}
      </div>
    </PremiumFrame>
  );
}
