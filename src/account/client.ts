/** Browser side of accounts: one Supabase client, the session, and calls to /api/account. */
import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const connect = (url: string, key: string) => createClient(url, key);
let client: ReturnType<typeof connect> | undefined;

export function auth() {
  const url = import.meta.env.VITE_SUPABASE_URL,
    key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw Error("Accounts are not switched on yet. You can still use every free page.");
  return (client ??= connect(url, key));
}

/** Only same-site paths may be a post-sign-in destination; anything else lands on /account. */
export function safeNext(value: string | null | undefined, fallback = "/account") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return fallback;
  try {
    const url = new URL(value, "https://anuime.invalid");
    if (url.origin !== "https://anuime.invalid") return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}

export function loginUrl(next = location.pathname + location.search) {
  return "/login?next=" + encodeURIComponent(next);
}

export type SessionState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; session: Session }
  | { status: "off"; message: string };

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  useEffect(() => {
    let supabase: ReturnType<typeof auth>;
    try {
      supabase = auth();
    } catch (error) {
      setState({ status: "off", message: (error as Error).message });
      return;
    }
    void supabase.auth
      .getSession()
      .then(({ data }) =>
        setState(data.session ? { status: "in", session: data.session } : { status: "out" }),
      );
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState(session ? { status: "in", session } : { status: "out" }),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}

export async function accessToken() {
  return (await auth().auth.getSession()).data.session?.access_token;
}

export async function post<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const token = await accessToken();
  if (!token) {
    location.assign(loginUrl());
    throw Error("Sign in to continue.");
  }
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(body),
    });
  } catch {
    throw Error("Could not reach AnUIme. Check your connection and try again.");
  }
  const result = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (response.status === 401) {
    location.assign(loginUrl());
  }
  if (!response.ok) throw Error(result.error || "Something went wrong. Try again.");
  return result;
}

export const accountApi = <T>(action: string, data: Record<string, unknown> = {}) =>
  post<T>("/api/account", { action, ...data });
export const shopApi = <T>(action: string, data: Record<string, unknown> = {}) =>
  post<T>("/api/shop", { action, ...data });

/** Load once on mount and again when `refresh` is called. */
export function useAccountData<T>(action: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    accountApi<T>(action)
      .then((value) => live && setData(value))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [action, version]);
  return { data, error, refresh: () => setVersion((v) => v + 1) };
}
