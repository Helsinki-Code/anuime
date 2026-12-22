import { IconCheck, IconMail } from "@tabler/icons-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { accessToken, auth, loginUrl, safeNext, useSession } from "@/account/client";
import { CharacterScene } from "@/components/universe/character-scene";
import { useUniverse } from "@/components/universe/universe-provider";
import { signInProviders, type SignInProviders } from "@/shop/auth-settings";

import { BrandIcon, fieldValue, useAction } from "./ui";

import "./account.css";

/** The split screen shared by sign-in, the callback and the MCP consent page. */
function Split({ children }: { children: ReactNode }) {
  const { character } = useUniverse();
  return (
    <main className="acct acct-split">
      <div className="acct-split-form">
        <div data-acct-enter>{children}</div>
      </div>
      <div className="acct-split-art" aria-hidden>
        <CharacterScene character={character} />
      </div>
    </main>
  );
}

function callbackUrl(next: string) {
  return location.origin + "/auth/callback?next=" + encodeURIComponent(next);
}

// ── /login ────────────────────────────────────────────────────────────────────────

export function SignInPage() {
  const session = useSession();
  const [providers, setProviders] = useState<SignInProviders>();
  const [sentTo, setSentTo] = useState("");
  const [next, setNext] = useState("/account");
  const social = useAction();
  const email = useAction();

  useEffect(() => {
    setNext(safeNext(new URLSearchParams(location.search).get("next")));
    const controller = new AbortController();
    void signInProviders(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      controller.signal,
    ).then((p) => !controller.signal.aborted && setProviders(p));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (session.status === "in") location.replace(next);
  }, [session.status, next]);

  const withProvider = (provider: "google" | "github") =>
    void social.run(async () => {
      const { error } = await auth().auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl(next) },
      });
      if (error) throw error;
    });

  function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = fieldValue(event.currentTarget, "email").trim();
    void email.run(async () => {
      const { error } = await auth().auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: callbackUrl(next) },
      });
      if (error) throw error;
      setSentTo(address);
    });
  }

  const forMcp = next.startsWith("/oauth/authorize");

  return (
    <Split>
      <h1>{forMcp ? "Sign in to connect your editor" : "Sign in to AnUIme"}</h1>
      <p className="acct-lead">
        {forMcp
          ? "Then you choose whether the app may use your AnUIme account."
          : "One account for mascot credits, API keys, Pro downloads and the MCP connector. New here? Signing in creates it."}
      </p>
      {session.status === "off" ? (
        <p className="acct-note">{session.message}</p>
      ) : sentTo ? (
        <div className="acct-note" role="status">
          <b>Check your inbox.</b> We sent a sign-in link to {sentTo}. It works once, for an hour,
          in this browser.
          <p style={{ marginTop: 10 }}>
            <button type="button" className="acct-btn" onClick={() => setSentTo("")}>
              Use another email
            </button>
          </p>
        </div>
      ) : (
        <>
          {(providers?.google ?? true) && (
            <button
              type="button"
              className="acct-btn wide"
              disabled={social.busy}
              onClick={() => withProvider("google")}
            >
              <BrandIcon name="google" />
              Continue with Google
            </button>
          )}
          {(providers?.github ?? true) && (
            <button
              type="button"
              className="acct-btn wide"
              disabled={social.busy}
              onClick={() => withProvider("github")}
            >
              <span className="acct-tile" style={{ width: 22, height: 22 }}>
                <BrandIcon name="github" size={16} />
              </span>
              Continue with GitHub
            </button>
          )}
          {social.status}
          <div className="acct-or">or</div>
          <form onSubmit={sendLink} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="acct-field">
              <label htmlFor="signin-email">Email</label>
              <input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={200}
              />
            </div>
            <button type="submit" className="acct-btn primary wide" disabled={email.busy}>
              <IconMail size={18} aria-hidden />
              {email.busy ? "Sending…" : "Email me a sign-in link"}
            </button>
            {email.status}
          </form>
        </>
      )}
      <p className="acct-fine">
        By signing in you agree to the <a href="/license">licence and billing terms</a>.
      </p>
    </Split>
  );
}

// ── /auth/callback ────────────────────────────────────────────────────────────────

export function AuthCallbackPage() {
  const session = useSession();
  const [error, setError] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.slice(1));
    const problem = params.get("error_description") || hash.get("error_description");
    if (problem) setError(problem.replace(/\+/g, " "));
  }, []);
  useEffect(() => {
    if (session.status === "in")
      location.replace(safeNext(new URLSearchParams(location.search).get("next")));
  }, [session.status]);
  useEffect(() => {
    // Give the Supabase client time to read the code from the URL before calling it a failure.
    const timer = setTimeout(() => {
      if (session.status !== "in")
        setError((e) => e || "The sign-in link did not work. It may have expired or been used.");
    }, 8000);
    return () => clearTimeout(timer);
  }, [session.status]);
  return (
    <Split>
      <h1>{error ? "Sign-in did not finish" : "Signing you in…"}</h1>
      {error ? (
        <>
          <p className="acct-lead" role="alert">
            {error}
          </p>
          <a className="acct-btn primary" href="/login">
            Try signing in again
          </a>
        </>
      ) : (
        <p className="acct-lead" role="status">
          One moment while we open your account.
        </p>
      )}
    </Split>
  );
}

// ── /oauth/authorize (MCP consent) ────────────────────────────────────────────────

const PARAMS = [
  "response_type",
  "client_id",
  "redirect_uri",
  "code_challenge",
  "code_challenge_method",
  "state",
  "scope",
  "resource",
];

async function consentCall(body: Record<string, string>) {
  const token = await accessToken().catch(() => undefined);
  const response = await fetch("/api/oauth/consent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
    redirect?: string;
    client?: string;
    host?: string;
  };
  if (!response.ok) throw Error(result.error || "Sign-in is unavailable right now.");
  return result;
}

export function ConsentPage() {
  const session = useSession();
  const [request, setRequest] = useState<Record<string, string>>();
  const [app, setApp] = useState<{ client: string; host: string }>();
  const [problem, setProblem] = useState("");
  const decide = useAction();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const values = Object.fromEntries(
      PARAMS.flatMap((k) => (params.get(k) ? [[k, params.get(k) as string]] : [])),
    );
    setRequest(values);
    consentCall({ action: "describe", ...values })
      .then((r) => {
        if (r.redirect) location.replace(r.redirect);
        else if (r.client && r.host) setApp({ client: r.client, host: r.host });
      })
      .catch((e: Error) => setProblem(e.message));
  }, []);

  useEffect(() => {
    if (session.status === "out") location.replace(loginUrl());
  }, [session.status]);

  const answer = (action: "approve" | "deny") =>
    void decide.run(async () => {
      const r = await consentCall({ action, ...request });
      if (r.redirect) location.assign(r.redirect);
      return action === "approve"
        ? "Allowed. Returning you to the app…"
        : "Returning you to the app…";
    });

  const email = session.status === "in" ? session.session.user.email : "";

  return (
    <Split>
      {session.status === "off" ? (
        <>
          <h1>Sign-in is not switched on yet</h1>
          <p className="acct-lead">{session.message}</p>
        </>
      ) : problem ? (
        <>
          <h1>This connection request is not valid</h1>
          <p className="acct-lead" role="alert">
            {problem}
          </p>
          <a className="acct-btn" href="/account/connect">
            See how to connect
          </a>
        </>
      ) : !app || session.status !== "in" ? (
        <>
          <h1>Connecting…</h1>
          <p className="acct-lead" role="status">
            Checking the request.
          </p>
        </>
      ) : (
        <>
          <h1>Allow {app.client} to use your AnUIme account?</h1>
          <div className="acct-consent-app">
            <span className="acct-tile" style={{ width: 40, height: 40 }}>
              <img src="/favicon-32x32.png" alt="" width={22} height={22} />
            </span>
            <div>
              <b>{app.client}</b>
              <span>Returns to {app.host}</span>
            </div>
          </div>
          <ul className="acct-checks">
            <li>
              <IconCheck aria-hidden />
              Plan mascots for your sites and quote them, free.
            </li>
            <li>
              <IconCheck aria-hidden />
              Generate mascot images and motion plans, spending your credits.
            </li>
            <li>
              <IconCheck aria-hidden />
              See your credit balance. It cannot see cards or change your plan.
            </li>
          </ul>
          <div className="acct-actions">
            <button
              type="button"
              className="acct-btn"
              disabled={decide.busy}
              onClick={() => answer("deny")}
            >
              Cancel
            </button>
            <button
              type="button"
              className="acct-btn primary"
              disabled={decide.busy}
              onClick={() => answer("approve")}
            >
              Allow
            </button>
          </div>
          {decide.status}
          <p className="acct-fine">
            Signed in as {email}.{" "}
            <a
              href={loginUrl()}
              onClick={(e) => {
                e.preventDefault();
                void auth()
                  .auth.signOut()
                  .then(() => location.assign(loginUrl()));
              }}
            >
              Use another account
            </a>
            . Disconnect it any time under API keys.
          </p>
        </>
      )}
    </Split>
  );
}
