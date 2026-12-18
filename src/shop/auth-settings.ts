// Restrict external connections to the configured project's Auth API.
export function authEndpoint(url: string | undefined) {
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) return "";
  return new URL("/auth/v1/", url).href;
}

export type SignInProviders = { google: boolean; github: boolean; checked: boolean };

/**
 * Which social sign-ins the Supabase project has switched on. When the lookup fails both
 * buttons stay visible (checked: false): a missing button would hide a working provider, and
 * email sign-in is always offered.
 */
export async function signInProviders(
  url: string | undefined,
  key: string | undefined,
  signal: AbortSignal,
): Promise<SignInProviders> {
  const fallback = { google: true, github: true, checked: false };
  const endpoint = authEndpoint(url);
  if (!endpoint || !key) return fallback;
  try {
    const response = await fetch(endpoint + "settings", {
      headers: { apikey: key },
      cache: "no-store",
      signal,
    });
    if (!response.ok) return fallback;
    const settings: unknown = await response.json();
    if (!settings || typeof settings !== "object" || !("external" in settings)) return fallback;
    const external = settings.external as Record<string, unknown> | null;
    if (!external || typeof external !== "object") return fallback;
    return { google: external.google === true, github: external.github === true, checked: true };
  } catch {
    return fallback;
  }
}
