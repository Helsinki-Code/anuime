import { collections } from "@/shop/catalog";

/**
 * The Pro collection (AnUIme 2.5, section 10): 40 screens as data. Each renders in all three
 * character systems, so the collection ships 120 themed variants from one definition.
 */
export type ProField = {
  label: string;
  type?: "text" | "email" | "password" | "number" | "search";
  value?: string;
  hint?: string;
  textarea?: boolean;
};
export type ProBlock =
  | { kind: "heading"; eyebrow?: string; title: string; text?: string }
  | { kind: "form"; fields: ProField[]; submit: string; secondary?: string; success: string }
  | { kind: "stats"; items: { label: string; value: string; trend?: string }[] }
  | {
      kind: "list";
      items: {
        title: string;
        meta?: string;
        badge?: string;
        tone?: "neutral" | "success" | "warning" | "danger";
      }[];
    }
  | {
      kind: "cards";
      items: { eyebrow?: string; title: string; description: string; action?: string }[];
    }
  | { kind: "toggles"; items: { label: string; description?: string; on: boolean }[] }
  | { kind: "choices"; label: string; options: string[]; selected: number }
  | { kind: "progress"; label: string; value: number }
  | { kind: "alert"; tone: "info" | "success" | "warning" | "error"; title: string; text: string }
  | { kind: "empty"; title: string; text: string; action: string }
  | { kind: "skeleton"; label: string; lines: number }
  | { kind: "chat"; messages: { from: "you" | "assistant"; text: string }[]; placeholder: string }
  | { kind: "actions"; primary: string; secondary?: string }
  | {
      kind: "people";
      items: { name: string; role: string; status?: "online" | "busy" | "offline" }[];
    };

export interface ProScreen {
  collection: keyof typeof collections;
  title: string;
  blocks: ProBlock[];
}

const s = (collection: keyof typeof collections, title: string, blocks: ProBlock[]): ProScreen => ({
  collection,
  title,
  blocks,
});

export const proScreens: ProScreen[] = [
  s("authentication", "Sign in", [
    { kind: "heading", eyebrow: "Welcome back", title: "Sign in to your workspace" },
    {
      kind: "form",
      fields: [
        { label: "Email", type: "email", value: "ada@orbit.studio" },
        { label: "Password", type: "password", hint: "At least 8 characters." },
      ],
      submit: "Sign in",
      secondary: "Use a magic link",
      success: "Signed in. Redirecting to your dashboard.",
    },
  ]),
  s("authentication", "Register", [
    { kind: "heading", eyebrow: "Create account", title: "Start in under a minute" },
    {
      kind: "form",
      fields: [
        { label: "Name" },
        { label: "Work email", type: "email" },
        { label: "Password", type: "password", hint: "Use 8 or more characters." },
      ],
      submit: "Create account",
      success: "Account created. Check your inbox to verify.",
    },
  ]),
  s("authentication", "Recover password", [
    { kind: "heading", title: "Reset your password", text: "We will email you a secure link." },
    {
      kind: "form",
      fields: [{ label: "Email", type: "email" }],
      submit: "Send reset link",
      secondary: "Back to sign in",
      success: "If that address has an account, a link is on its way.",
    },
  ]),
  s("authentication", "Verify email", [
    { kind: "heading", title: "Check your inbox", text: "Enter the six-digit code we sent." },
    {
      kind: "form",
      fields: [
        { label: "Verification code", type: "number", hint: "Codes expire after 10 minutes." },
      ],
      submit: "Verify",
      secondary: "Resend code",
      success: "Email verified.",
    },
  ]),
  s("onboarding", "Welcome", [
    {
      kind: "heading",
      eyebrow: "Step 1 of 4",
      title: "Welcome aboard",
      text: "Let's set up your space.",
    },
    { kind: "progress", label: "Setup progress", value: 25 },
    { kind: "actions", primary: "Get started", secondary: "Skip for now" },
  ]),
  s("onboarding", "Profile setup", [
    { kind: "heading", eyebrow: "Step 2 of 4", title: "Tell us about you" },
    {
      kind: "form",
      fields: [{ label: "Display name" }, { label: "Role", hint: "Shown to your teammates." }],
      submit: "Continue",
      success: "Profile saved.",
    },
  ]),
  s("onboarding", "Preferences", [
    { kind: "heading", eyebrow: "Step 3 of 4", title: "Make it yours" },
    { kind: "choices", label: "Appearance", options: ["System", "Day", "Night"], selected: 0 },
    {
      kind: "toggles",
      items: [
        { label: "Weekly summary", description: "Every Monday morning.", on: true },
        { label: "Product tips", on: false },
      ],
    },
  ]),
  s("onboarding", "Finish setup", [
    { kind: "alert", tone: "success", title: "You're all set", text: "Your workspace is ready." },
    { kind: "progress", label: "Setup progress", value: 100 },
    { kind: "actions", primary: "Open dashboard" },
  ]),
  s("dashboard", "Overview", [
    { kind: "heading", eyebrow: "Today", title: "Good morning, Ada" },
    {
      kind: "stats",
      items: [
        { label: "Revenue", value: "$12.4k", trend: "+8%" },
        { label: "Active users", value: "1,284", trend: "+3%" },
        { label: "Churn", value: "1.9%", trend: "−0.4%" },
      ],
    },
    {
      kind: "list",
      items: [
        { title: "Release 2.5 shipped", meta: "2 h ago", badge: "Done", tone: "success" },
        { title: "Billing webhook retry", meta: "4 h ago", badge: "Watching", tone: "warning" },
      ],
    },
  ]),
  s("dashboard", "Statistics", [
    {
      kind: "stats",
      items: [
        { label: "Sessions", value: "48,210", trend: "+12%" },
        { label: "Avg. session", value: "6m 41s" },
        { label: "Bounce", value: "31%", trend: "−2%" },
        { label: "Conversion", value: "4.2%", trend: "+0.3%" },
      ],
    },
    { kind: "progress", label: "Quarterly goal", value: 72 },
  ]),
  s("dashboard", "Activity", [
    { kind: "heading", title: "Recent activity" },
    {
      kind: "list",
      items: [
        { title: "Lin invited Sam", meta: "Team · 10 min ago" },
        { title: "Ada changed the plan to Team", meta: "Billing · 1 h ago", badge: "Billing" },
        { title: "Kai exported a report", meta: "Reports · yesterday" },
      ],
    },
  ]),
  s("dashboard", "Analytics", [
    { kind: "choices", label: "Range", options: ["7 days", "30 days", "90 days"], selected: 1 },
    {
      kind: "stats",
      items: [
        { label: "Visitors", value: "92k", trend: "+18%" },
        { label: "Signups", value: "3.1k", trend: "+9%" },
      ],
    },
    { kind: "skeleton", label: "Loading chart", lines: 3 },
  ]),
  s("billing", "Pricing", [
    { kind: "heading", eyebrow: "Plans", title: "Simple pricing that scales" },
    {
      kind: "cards",
      items: [
        {
          eyebrow: "$0",
          title: "Starter",
          description: "3 seats · 1 workspace",
          action: "Current plan",
        },
        {
          eyebrow: "$29/mo",
          title: "Team",
          description: "10 seats · roles · 90-day history",
          action: "Upgrade",
        },
        {
          eyebrow: "$99/mo",
          title: "Scale",
          description: "50 seats · SSO · audit log",
          action: "Talk to us",
        },
      ],
    },
  ]),
  s("billing", "Checkout", [
    { kind: "heading", title: "Team plan · $29/month" },
    {
      kind: "form",
      fields: [{ label: "Name on card" }, { label: "Billing email", type: "email" }],
      submit: "Pay $29",
      success: "Payment confirmed. Receipt sent.",
    },
    {
      kind: "alert",
      tone: "info",
      title: "Secure checkout",
      text: "Card details are handled by Stripe.",
    },
  ]),
  s("billing", "Subscription", [
    {
      kind: "list",
      items: [
        { title: "Team plan", meta: "Renews 1 Jan", badge: "Active", tone: "success" },
        { title: "8 of 10 seats used", meta: "Add seats any time" },
      ],
    },
    { kind: "actions", primary: "Change plan", secondary: "Cancel subscription" },
  ]),
  s("billing", "Invoices", [
    { kind: "heading", title: "Invoices" },
    {
      kind: "list",
      items: [
        { title: "INV-1042 · $29.00", meta: "1 Dec", badge: "Paid", tone: "success" },
        { title: "INV-1041 · $29.00", meta: "1 Nov", badge: "Paid", tone: "success" },
        { title: "INV-1040 · $29.00", meta: "1 Oct", badge: "Refunded", tone: "warning" },
      ],
    },
  ]),
  s("account", "Profile", [
    { kind: "people", items: [{ name: "Ada Park", role: "Owner", status: "online" }] },
    {
      kind: "form",
      fields: [
        { label: "Full name", value: "Ada Park" },
        { label: "Bio", textarea: true },
      ],
      submit: "Save profile",
      success: "Profile updated.",
    },
  ]),
  s("account", "Security", [
    {
      kind: "toggles",
      items: [
        { label: "Two-factor authentication", description: "Authenticator app.", on: true },
        { label: "Sign-in alerts", on: true },
      ],
    },
    {
      kind: "list",
      items: [
        { title: "MacBook · Tokyo", meta: "This device", badge: "Current" },
        { title: "iPhone · Osaka", meta: "2 days ago" },
      ],
    },
    { kind: "actions", primary: "Change password", secondary: "Sign out other sessions" },
  ]),
  s("account", "Notifications", [
    {
      kind: "toggles",
      items: [
        { label: "Mentions", on: true },
        { label: "Comments on my work", on: true },
        { label: "Weekly digest", on: false },
        { label: "Product updates", on: false },
      ],
    },
  ]),
  s("account", "Appearance", [
    { kind: "choices", label: "Theme", options: ["System", "Day", "Night"], selected: 2 },
    { kind: "choices", label: "Density", options: ["Comfortable", "Compact"], selected: 0 },
    {
      kind: "toggles",
      items: [{ label: "Reduce motion", description: "Use calm transitions.", on: false }],
    },
  ]),
  s("workspace", "New project", [
    { kind: "heading", title: "Create a project" },
    {
      kind: "form",
      fields: [{ label: "Project name" }, { label: "Description", textarea: true }],
      submit: "Create project",
      success: "Project created.",
    },
  ]),
  s("workspace", "Invite team", [
    {
      kind: "form",
      fields: [{ label: "Email addresses", hint: "Separate with commas." }],
      submit: "Send invites",
      success: "Invitations sent.",
    },
    { kind: "choices", label: "Role", options: ["Member", "Admin", "Viewer"], selected: 0 },
  ]),
  s("workspace", "Members", [
    {
      kind: "people",
      items: [
        { name: "Ada Park", role: "Owner", status: "online" },
        { name: "Lin Wu", role: "Admin", status: "busy" },
        { name: "Sam Ito", role: "Member", status: "offline" },
      ],
    },
    { kind: "actions", primary: "Invite people" },
  ]),
  s("workspace", "Permissions", [
    {
      kind: "toggles",
      items: [
        { label: "Members can invite", on: false },
        { label: "Members can create projects", on: true },
        { label: "Viewers can comment", on: true },
      ],
    },
  ]),
  s("states", "Empty", [
    {
      kind: "empty",
      title: "No projects yet",
      text: "Create your first project to get started.",
      action: "New project",
    },
  ]),
  s("states", "Loading", [{ kind: "skeleton", label: "Loading projects", lines: 4 }]),
  s("states", "Error", [
    {
      kind: "alert",
      tone: "error",
      title: "Something went wrong",
      text: "We could not load your projects. Your data is safe.",
    },
    { kind: "actions", primary: "Try again", secondary: "Status page" },
  ]),
  s("states", "Success", [
    { kind: "alert", tone: "success", title: "All done", text: "Your changes are live." },
    { kind: "actions", primary: "Continue" },
  ]),
  s("ai", "Chat", [
    {
      kind: "chat",
      messages: [
        { from: "you", text: "Summarise yesterday's signups." },
        { from: "assistant", text: "312 signups, up 9%. Most came from the pricing page." },
      ],
      placeholder: "Ask anything",
    },
  ]),
  s("ai", "Compose prompt", [
    {
      kind: "form",
      fields: [
        { label: "Prompt", textarea: true, value: "Write a launch post for the Team plan." },
      ],
      submit: "Generate",
      success: "Draft generated.",
    },
    { kind: "choices", label: "Tone", options: ["Friendly", "Formal", "Playful"], selected: 0 },
  ]),
  s("ai", "Generating", [
    { kind: "progress", label: "Generating draft", value: 64 },
    { kind: "skeleton", label: "Writing", lines: 3 },
    { kind: "actions", primary: "Stop" },
  ]),
  s("ai", "History", [
    {
      kind: "list",
      items: [
        { title: "Launch post for Team plan", meta: "Today" },
        { title: "Release notes 2.5", meta: "Yesterday" },
        { title: "Onboarding email", meta: "Last week" },
      ],
    },
  ]),
  s("commerce", "Products", [
    {
      kind: "cards",
      items: [
        {
          eyebrow: "$24",
          title: "Signal hoodie",
          description: "Heavyweight cotton.",
          action: "Add to cart",
        },
        {
          eyebrow: "$12",
          title: "Pearl mug",
          description: "Glazed ceramic.",
          action: "Add to cart",
        },
        {
          eyebrow: "$36",
          title: "Grid notebook",
          description: "Lay-flat, 200 pages.",
          action: "Add to cart",
        },
      ],
    },
  ]),
  s("commerce", "Product details", [
    {
      kind: "heading",
      eyebrow: "$24",
      title: "Signal hoodie",
      text: "Heavyweight cotton with a cut-line print.",
    },
    { kind: "choices", label: "Size", options: ["S", "M", "L", "XL"], selected: 1 },
    { kind: "actions", primary: "Add to cart", secondary: "Save for later" },
  ]),
  s("commerce", "Cart", [
    {
      kind: "list",
      items: [
        { title: "Signal hoodie · M", meta: "$24 × 1" },
        { title: "Pearl mug", meta: "$12 × 2" },
      ],
    },
    { kind: "stats", items: [{ label: "Total", value: "$48" }] },
    { kind: "actions", primary: "Checkout" },
  ]),
  s("commerce", "Confirmation", [
    { kind: "alert", tone: "success", title: "Order placed", text: "Order #4821 ships tomorrow." },
    { kind: "actions", primary: "Track order", secondary: "Keep shopping" },
  ]),
  s("community", "Member profile", [
    { kind: "people", items: [{ name: "Emi Sato", role: "Pixel gardener", status: "online" }] },
    {
      kind: "stats",
      items: [
        { label: "Posts", value: "128" },
        { label: "Followers", value: "2.4k" },
      ],
    },
    { kind: "actions", primary: "Follow", secondary: "Message" },
  ]),
  s("community", "Leaderboard", [
    {
      kind: "list",
      items: [
        { title: "1 · Emi", meta: "1,280 pts", badge: "Top", tone: "success" },
        { title: "2 · Kai", meta: "1,140 pts" },
        { title: "3 · Noa", meta: "960 pts" },
      ],
    },
  ]),
  s("community", "Achievements", [
    {
      kind: "cards",
      items: [
        { eyebrow: "Unlocked", title: "First post", description: "Shared your first post." },
        { eyebrow: "2 / 3", title: "Kind heart", description: "React to three posts." },
      ],
    },
    { kind: "progress", label: "Next badge", value: 66 },
  ]),
  s("community", "Activity feed", [
    {
      kind: "list",
      items: [
        { title: "Emi posted a new piece", meta: "2 min ago" },
        { title: "Kai started a stream", meta: "1 h ago", badge: "Live", tone: "danger" },
      ],
    },
    {
      kind: "form",
      fields: [{ label: "Share an update", textarea: true }],
      submit: "Post",
      success: "Posted.",
    },
  ]),
];

export function screensFor(collection: string) {
  return proScreens.filter((screen) => screen.collection === collection);
}
