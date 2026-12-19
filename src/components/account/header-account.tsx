import { Link } from "@tanstack/react-router";

import { useSession } from "@/account/client";

/** Header entry to the account: "Sign in" when signed out, the person's avatar when signed in. */
export function HeaderAccount() {
  const state = useSession();
  if (state.status === "in") {
    const user = state.session.user;
    const meta = (user.user_metadata ?? {}) as { avatar_url?: string; full_name?: string };
    const label = meta.full_name || user.email || "Account";
    return (
      <Link
        to="/account"
        title={`Account · ${label}`}
        className="inline-flex h-9 items-center gap-2 rounded-md border px-2 text-sm font-semibold transition-[transform,background-color] duration-150 hover:-translate-y-px hover:bg-muted active:translate-y-0 active:scale-[0.98]"
      >
        {meta.avatar_url ? (
          <img
            src={meta.avatar_url}
            alt=""
            referrerPolicy="no-referrer"
            className="size-6 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground"
          >
            {label.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="hidden md:inline">Account</span>
      </Link>
    );
  }
  return (
    <a
      href="/login"
      className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-semibold transition-[transform,background-color] duration-150 hover:-translate-y-px hover:bg-muted active:translate-y-0 active:scale-[0.98]"
    >
      Sign in
    </a>
  );
}
