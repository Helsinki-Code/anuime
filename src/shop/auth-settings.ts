// Restrict external connections to the configured project's Auth API.
export function authEndpoint(url: string | undefined) {
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) return "";
  return new URL("/auth/v1/", url).href;
}

export async function githubEnabled(
  url: string | undefined,
  key: string | undefined,
  signal: AbortSignal,
) {
  const endpoint = authEndpoint(url);
  if (!endpoint || !key) return false;
  try {
    const response = await fetch(endpoint + "settings", {
      headers: { apikey: key },
      cache: "no-store",
      signal,
    });
    if (!response.ok) return false;
    const settings: unknown = await response.json();
    if (!settings || typeof settings !== "object" || !("external" in settings)) return false;
    const { external } = settings;
    return (
      !!external && typeof external === "object" && "github" in external && external.github === true
    );
  } catch {
    // A failed provider lookup must never prevent passwordless email login.
    return false;
  }
}
