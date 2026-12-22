import {
  IconCoins,
  IconKey,
  IconLayoutDashboard,
  IconLogout,
  IconPalette,
  IconPhoto,
  IconPlugConnected,
  IconReceipt,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import { Link, Outlet } from "@tanstack/react-router";
import { useEffect, type ComponentType } from "react";

import { auth, loginUrl, useSession } from "@/account/client";
import { useUniverse } from "@/components/universe/universe-provider";
import { conceptArt } from "@/lib/anuime/concept-art";

import "./account.css";

const NAV: { to: string; label: string; icon: ComponentType<{ "aria-hidden"?: boolean }> }[] = [
  { to: "/account", label: "Overview", icon: IconLayoutDashboard },
  { to: "/account/billing", label: "Credits & billing", icon: IconCoins },
  { to: "/account/purchases", label: "Purchases", icon: IconReceipt },
  { to: "/account/keys", label: "API keys", icon: IconKey },
  { to: "/account/connect", label: "Connect MCP", icon: IconPlugConnected },
  { to: "/account/mascots", label: "Mascots", icon: IconPhoto },
  { to: "/account/creator", label: "Creator", icon: IconPalette },
  { to: "/account/team", label: "Team", icon: IconUsers },
  { to: "/account/settings", label: "Settings", icon: IconSettings },
];

export async function signOut() {
  await auth().auth.signOut();
  location.assign("/");
}

export function AccountLayout() {
  const state = useSession();
  const { character } = useUniverse();
  useEffect(() => {
    if (state.status === "out") location.replace(loginUrl());
  }, [state.status]);

  if (state.status === "off")
    return (
      <main className="acct acct-shell">
        <div />
        <div className="acct-main">
          <div className="acct-panel">
            <p>{state.message}</p>
          </div>
        </div>
      </main>
    );

  const user = state.status === "in" ? state.session.user : undefined;
  const meta = (user?.user_metadata ?? {}) as {
    avatar_url?: string;
    full_name?: string;
    name?: string;
  };
  const name = meta.full_name || meta.name || user?.email?.split("@")[0] || "";

  return (
    <main className="acct acct-shell">
      <aside className="acct-side" aria-label="Account">
        <div className="acct-who">
          {meta.avatar_url ? (
            <img
              className="acct-avatar"
              src={meta.avatar_url}
              alt=""
              referrerPolicy="no-referrer"
            />
          ) : (
            <img className="acct-avatar" src={conceptArt[character].expressions[0].src} alt="" />
          )}
          <div style={{ minWidth: 0 }}>
            <b>{name || "Your account"}</b>
            <span>{user?.email ?? "Checking sign-in…"}</span>
          </div>
        </div>
        <nav className="acct-nav" aria-label="Account sections">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/account" }}>
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <button type="button" className="acct-btn acct-side-out" onClick={() => void signOut()}>
          <IconLogout size={18} aria-hidden />
          Sign out
        </button>
      </aside>
      <div className="acct-main">
        {state.status === "in" ? (
          <Outlet />
        ) : (
          <p className="acct-status acct-muted" role="status">
            Checking your sign-in…
          </p>
        )}
      </div>
    </main>
  );
}
