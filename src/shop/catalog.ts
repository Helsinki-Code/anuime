export const collections = {
  authentication: ["Sign in", "Register", "Recover password", "Verify email"],
  onboarding: ["Welcome", "Profile setup", "Preferences", "Finish setup"],
  dashboard: ["Overview", "Statistics", "Activity", "Analytics"],
  billing: ["Pricing", "Checkout", "Subscription", "Invoices"],
  account: ["Profile", "Security", "Notifications", "Appearance"],
  workspace: ["New project", "Invite team", "Members", "Permissions"],
  states: ["Empty", "Loading", "Error", "Success"],
  ai: ["Chat", "Compose prompt", "Generating", "History"],
  commerce: ["Products", "Product details", "Cart", "Confirmation"],
  community: ["Member profile", "Leaderboard", "Achievements", "Activity feed"],
};
export const products = {
  pro: {
    name: "Pro",
    price: 49,
    summary: "One developer · 40 screens across 10 collections · Your own products",
  },
  kira: {
    name: "Creator portfolio",
    price: 79,
    summary: "Frontend · A project gallery, case studies, writing and a contact page.",
  },
  mochi: {
    name: "Community hub",
    price: 99,
    summary: "Frontend · A member feed, calendar, achievements and rankings.",
  },
  atlas: {
    name: "SaaS starter",
    price: 149,
    summary: "Full stack · Supabase authentication, workspaces and Stripe billing.",
  },
  agency: {
    name: "Agency",
    price: 299,
    summary: "10 seats · All Pro flows · Unlimited client projects · Templates sold separately",
  },
};
export type SKU = keyof typeof products;
export const themes = ["kira", "mochi", "atlas"] as const;
export function annual(id: string) {
  return id === "pro" || id === "agency";
}
export function permits(
  product: string,
  sku: string,
  expires: string | null,
  release: string,
  now = Date.now(),
) {
  if (product !== sku && !(product === "agency" && sku === "pro")) return false;
  if (!expires) return false;
  return new Date(expires).getTime() >= (annual(product) ? now : Date.parse(release));
}
