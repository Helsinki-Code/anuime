import { createHash, randomUUID } from "node:crypto";

import { buildSiteBriefPrompt, parseSiteBrief, type SiteBrief } from "./mascot-agent.js";
import {
  CREDIT_PACKS,
  type CreditPackSku,
  EXCLUSIVE_VARIANT,
  FULL_MOTION_PLAN_CREDITS,
  LICENCE_SUMMARY,
  LIMITS,
  REGENERATION_CREDITS,
  type ReferenceSheetId,
} from "./mascot-catalog.js";
import {
  type MotionFormat,
  type MotionPresets,
  motionPresets,
  type SiteMotionPlan,
  siteMotionPlan,
} from "./mascot-motion.js";
import {
  applyTheme,
  buildSlots,
  editSlots,
  MascotError,
  type MascotPlan,
  type MascotSlot,
  normaliseBrandColours,
  quoteFor,
  type ScanPage,
  type SlotAddition,
  styleSeedFor,
} from "./mascot-plan.js";
import {
  buildAltText,
  buildCheckPrompt,
  buildSlotPrompt,
  chooseSheets,
  parseCheckAnswer,
} from "./mascot-prompt.js";
import {
  characterFitProblem,
  deriveTheme,
  filterThemeText,
  type SiteTheme,
  type ThemeOverride,
} from "./mascot-theme.js";
import type { CharacterId } from "./schema.js";
import type { SiteBuildHost } from "./site-build.js";
import type { SitePlan } from "./site-plan.js";

export type SlotStatus = "pending" | "working" | "delivered" | "flagged" | "failed";

export type JobSlot = {
  jobId: string;
  slotId: string;
  status: SlotStatus;
  /** Generation tries so far, including off-model results. */
  attempts: number;
  /** How many times the customer asked for this slot again. */
  regenerations: number;
  claimedAt?: string;
  result?: {
    pngUrl: string;
    webpUrl?: string;
    /** "verified": the cut-out was repaired and checked pixel by pixel. */
    transparentCutout: "verified" | "requested" | "not-needed";
    alt: string;
    /** What AnUIme repaired automatically before delivery. */
    repairs?: string[];
  };
  failures?: string[];
};

export type MascotJob = {
  id: string;
  owner: string;
  planId: string;
  status: "running" | "done";
  createdAt: string;
};

/** An image after AnUIme's pixel repair pass. */
export type FinishedImage = {
  /** The repaired PNG that is delivered. */
  png: Uint8Array;
  /** What the inspector looks at: a cut-out shown on flat dark slate, or the image itself. */
  preview: Uint8Array;
  /** Defects still present. Any issue means the image is retried, never delivered. */
  issues: string[];
  repairs: string[];
};

export type ReferenceSheet = { id: ReferenceSheetId; mimeType: string; data: Uint8Array };
export type ExclusiveVariant = { status: "pending_review" | "approved"; note?: string };

/** Everything Make Mascot needs from the host. The site wires real services in. */
export type MascotBackend = {
  /** Account id for an API key, or undefined. Keys are never logged. */
  ownerForKey(apiKey: string): Promise<string | undefined>;
  recordEvent(owner: string, action: string, detail: string): Promise<void>;
  countEvents(owner: string, actions: readonly string[], sinceIso: string): Promise<number>;

  savePlan(plan: MascotPlan): Promise<void>;
  getPlan(owner: string, planId: string): Promise<MascotPlan | undefined>;

  balance(owner: string): Promise<number>;
  /** Idempotent on `entryId`. Negative credits spend, positive credits refund. */
  addLedgerEntry(owner: string, entryId: string, credits: number, reason: string): Promise<void>;
  checkoutUrl(
    owner: string,
    sku: CreditPackSku | typeof EXCLUSIVE_VARIANT.sku,
    options?: { quantity?: number; character?: CharacterId },
  ): Promise<string>;
  exclusiveVariant(owner: string, character: CharacterId): Promise<ExclusiveVariant | undefined>;

  createJob(job: MascotJob, slotIds: readonly string[]): Promise<void>;
  getJob(owner: string, jobId: string): Promise<MascotJob | undefined>;
  runningJob(owner: string): Promise<MascotJob | undefined>;
  setJobStatus(jobId: string, status: MascotJob["status"]): Promise<void>;
  listSlots(jobId: string): Promise<JobSlot[]>;
  /** Atomically claim one pending (or stale working) slot. */
  claimSlot(jobId: string, staleBeforeIso: string, nowIso: string): Promise<JobSlot | undefined>;
  saveSlot(slot: JobSlot): Promise<void>;
  /** Slots claimed since `sinceIso`, for one account or for everyone. */
  slotsClaimedSince(owner: string | undefined, sinceIso: string): Promise<number>;

  /** The approved, locked pack for a character, or undefined when it is not ready. */
  referencePack(character: CharacterId): Promise<ReferenceSheet[] | undefined>;
  generateImage(request: {
    prompt: string;
    sheets: readonly ReferenceSheet[];
    aspectRatio: string;
    seed: number;
  }): Promise<Uint8Array>;
  checkImage(request: {
    prompt: string;
    image: Uint8Array;
    sheets: readonly ReferenceSheet[];
  }): Promise<string>;
  storeImage(path: string, png: Uint8Array): Promise<{ pngUrl: string; webpUrl?: string }>;
  /**
   * AnUIme's own agent model (claude-sonnet-5-5 by default). Reads the site and
   * plans the business theme and slots. Optional: without it the rules plan.
   */
  askAgent?(prompt: string): Promise<string>;
  /** Pixel repair: real transparency, no checkerboard, no specks. */
  finishImage?(
    image: Uint8Array,
    options: { transparent: boolean; aspectRatio?: string; sizePx?: number },
  ): Promise<FinishedImage>;
  /**
   * Server settings or parts (like the image library) that are missing or broken.
   * Generation does not start while any are.
   */
  missingSettings?(): string[] | Promise<string[]>;
  /** Shrink, watermark and store a free preview. Without it, previews are unavailable. */
  storePreview?(path: string, png: Uint8Array): Promise<{ url: string }>;
  /** Fetch a public page the agent listed. Optional: without it, URL scans are refused. */
  fetchPage?(url: string): Promise<ScanPage>;
  /** Site builder plans. Optional: without them the site builder is unavailable. */
  saveSitePlan?(plan: SitePlan): Promise<void>;
  getSitePlan?(owner: string, planId: string): Promise<SitePlan | undefined>;
  /** Site builds: sandbox, agent with tools, storage and hosting. Optional. */
  siteBuilds?: SiteBuildHost;
  /** Daily AnUIme-wide cap on images started, with an alert at 80%. */
  dailyImageCap: number;
  alert?(message: string): void;
  /** Run work after the response is sent, when the platform supports it. */
  background?(work: Promise<unknown>): void;
  now?(): number;
};

const HOUR = 3_600_000;
const now = (backend: MascotBackend) => backend.now?.() ?? Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

export async function authenticate(
  backend: MascotBackend | undefined,
  apiKey: string | undefined,
): Promise<{ backend: MascotBackend; owner: string }> {
  if (!backend) {
    throw new MascotError(
      "not_configured",
      "Make Mascot runs on the hosted AnUIme MCP server. Connect to https://anuime.com/mcp.",
    );
  }
  const key = apiKey?.trim();
  if (!key) {
    throw new MascotError(
      "unauthorized",
      "Make Mascot needs your AnUIme account. Easiest: add the connector https://anuime.com/mcp/account and sign in in the browser. Or create an API key at https://anuime.com/account/keys and pass it as apiKey or as an Authorization: Bearer header.",
    );
  }
  const owner = await backend.ownerForKey(key);
  if (!owner)
    throw new MascotError(
      "unauthorized",
      "This API key or sign-in is not valid or was revoked. Sign in again or create a key at https://anuime.com/account/keys.",
    );
  return { backend, owner };
}

async function limitScansAndQuotes(backend: MascotBackend, owner: string, action: string) {
  const used = await backend.countEvents(
    owner,
    ["mascot.scan", "mascot.quote"],
    iso(now(backend) - HOUR),
  );
  if (used >= LIMITS.scansAndQuotesPerHour) {
    throw new MascotError(
      "rate_limited",
      `Scans and quotes are limited to ${LIMITS.scansAndQuotesPerHour} an hour per account. Try again later.`,
    );
  }
  await backend.recordEvent(owner, action, "");
}

function planView(plan: MascotPlan) {
  return {
    planId: plan.id,
    character: plan.character,
    siteName: plan.siteName,
    theme: plan.theme,
    ...(plan.tone ? { tone: plan.tone } : {}),
    planner: plan.planner ?? "rules",
    brandColours: plan.brandColours,
    status: plan.status,
    slotCount: plan.slots.length,
    slots: plan.slots,
  };
}

async function quoteView(backend: MascotBackend, owner: string, plan: MascotPlan) {
  const [balance, exclusive] = await Promise.all([
    backend.balance(owner),
    plan.exclusiveVariant ? backend.exclusiveVariant(owner, plan.character) : undefined,
  ]);
  return {
    ...quoteFor(plan.slots.length, balance, {
      exclusiveVariant: plan.exclusiveVariant,
      exclusivePaid: !!exclusive,
    }),
    currency: "usd" as const,
    pricing: "1 credit = 1 delivered image. Off-model retries are free.",
    ...(plan.exclusiveVariant
      ? {
          exclusiveVariant: exclusive
            ? exclusive.status === "approved"
              ? "Approved. Images in this plan use your exclusive variant."
              : "Paid and waiting for AnUIme's review. Generation starts after approval."
            : `Not purchased yet (${EXCLUSIVE_VARIANT.price} USD one-off).`,
        }
      : {}),
  };
}

function mergeOverrides(
  agent: ThemeOverride | undefined,
  caller: ThemeOverride | undefined,
): ThemeOverride | undefined {
  if (!agent) return caller;
  if (!caller) return agent;
  return {
    ...agent,
    ...caller,
    activities: { ...agent.activities, ...caller.activities },
  };
}

/** Ask AnUIme's agent to read the site. Any failure falls back to the rules, silently. */
async function planWithAgent(
  backend: MascotBackend,
  input: { siteName?: string; pages: ScanPage[]; brief?: string; business?: string },
): Promise<SiteBrief> {
  if (!backend.askAgent || (input.pages.length === 0 && !input.brief?.trim())) return {};
  try {
    return parseSiteBrief(await backend.askAgent(buildSiteBriefPrompt(input)), input.pages);
  } catch {
    return {};
  }
}

export async function scanSite(
  backend: MascotBackend,
  owner: string,
  input: {
    character: CharacterId;
    siteName?: string;
    pages?: ScanPage[];
    urls?: string[];
    brief?: string;
    brandColours?: string[];
    business?: string;
    theme?: ThemeOverride;
  },
) {
  await limitScansAndQuotes(backend, owner, "mascot.scan");
  const pages = [...(input.pages ?? [])];
  const skippedUrls: { url: string; reason: string }[] = [];
  const urls = [...new Set(input.urls ?? [])];
  if (urls.length > LIMITS.maxUrlsPerScan) {
    throw new MascotError("invalid", `List at most ${LIMITS.maxUrlsPerScan} public URLs.`);
  }
  for (const url of urls) {
    if (!backend.fetchPage) {
      skippedUrls.push({ url, reason: "Live URL scans are not available on this server." });
      continue;
    }
    try {
      pages.push(await backend.fetchPage(url));
    } catch (error) {
      skippedUrls.push({ url, reason: error instanceof Error ? error.message : "Fetch failed." });
    }
  }
  if (pages.length === 0 && !input.brief?.trim()) {
    throw new MascotError(
      "invalid",
      "Send the site's pages (routes, purposes, sections and copy), public URLs, or a short brief for a new site.",
    );
  }
  const agent = await planWithAgent(backend, { ...input, pages });
  const hints = [
    input.siteName,
    input.brief?.slice(0, 2000),
    ...pages.flatMap((page) => [
      page.purpose,
      ...(page.sections ?? []).map((section) => `${section.name} ${section.copy ?? ""}`),
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 6000);
  let theme = deriveTheme({
    business: input.business ?? agent.business,
    hints,
    override: mergeOverrides(agent.theme, input.theme),
  });
  // The agent's suggestions never make a theme clash with the character: drop them first.
  if (theme && agent.theme && characterFitProblem(input.character, theme)) {
    theme = deriveTheme({
      business: input.business ?? agent.business,
      hints,
      override: input.theme,
    });
  }
  const problem = theme && characterFitProblem(input.character, theme);
  if (problem) throw new MascotError("invalid", problem);
  const slots = applyTheme(
    agent.slots ?? buildSlots({ pages, brief: input.brief?.slice(0, 2000) }),
    theme,
  );
  if (slots.length === 0) {
    throw new MascotError(
      "invalid",
      "No spot for a mascot was found in what was sent. Add section names or page purposes, or send a brief.",
    );
  }
  const plan: MascotPlan = {
    id: randomUUID(),
    owner,
    character: input.character,
    brandColours: normaliseBrandColours(input.brandColours),
    siteName: (input.siteName ?? "").replace(/\s+/gu, " ").trim().slice(0, 80),
    slots,
    status: "draft",
    exclusiveVariant: false,
    createdAt: iso(now(backend)),
    planner: agent.slots ? "agent" : "rules",
    ...(theme ? { theme } : {}),
    ...(agent.tone ? { tone: agent.tone } : {}),
  };
  await backend.savePlan(plan);
  return {
    ...planView(plan),
    quote: await quoteView(backend, owner, plan),
    ...(skippedUrls.length > 0 ? { skippedUrls } : {}),
    ...(theme
      ? {}
      : {
          themeHint:
            "No business was recognised, so the character will wear their own outfit. Send business (what the site does) or theme to dress them for the site.",
        }),
    next: "Review the slots and the theme (outfit, props, setting) with the customer. Call anuime_quote with the planId to edit slots or the theme and get the final price, and anuime_preview_hero for a free low-resolution hero preview.",
  };
}

/** Apply the customer's edits to the theme. Each field is filtered like any theme text. */
function editTheme(current: SiteTheme | undefined, edit: ThemeOverride): SiteTheme | undefined {
  if (!current) return deriveTheme({ override: edit });
  const props = (edit.props ?? [])
    .slice(0, 4)
    .flatMap((prop, index) => filterThemeText(prop, `prop ${index + 1}`, 80) ?? []);
  const activities = { ...current.activities };
  for (const [kind, activity] of Object.entries(edit.activities ?? {})) {
    const clean = filterThemeText(activity, `activity for ${kind}`);
    if (clean) activities[kind as keyof typeof activities] = clean;
  }
  return {
    ...current,
    outfit: filterThemeText(edit.outfit, "outfit") ?? current.outfit,
    props: props.length > 0 ? props : current.props,
    setting: filterThemeText(edit.setting, "setting") ?? current.setting,
    activities,
    source: "agent",
  };
}

export async function quotePlan(
  backend: MascotBackend,
  owner: string,
  input: {
    planId: string;
    removeSlotIds?: string[];
    addSlots?: SlotAddition[];
    exclusiveVariant?: boolean;
    /** Replace the activity of existing slots. */
    slotActivities?: { slotId: string; activity: string }[];
    /** Edit the business theme: outfit, props, setting or activities. */
    theme?: ThemeOverride;
  },
) {
  await limitScansAndQuotes(backend, owner, "mascot.quote");
  const plan = await backend.getPlan(owner, input.planId);
  if (!plan) throw new MascotError("not_found", "No plan with this id belongs to this account.");
  if (plan.status === "generating" || plan.status === "done") {
    throw new MascotError(
      "conflict",
      "This plan has already been generated. Run a new scan to plan more images.",
    );
  }
  const changed = new Map<string, string>();
  for (const { slotId, activity } of input.slotActivities ?? []) {
    if (!plan.slots.some((slot) => slot.id === slotId)) {
      throw new MascotError("invalid", `Unknown slot id: ${slotId}.`);
    }
    const clean = filterThemeText(activity, `activity for ${slotId}`);
    if (clean) changed.set(slotId, clean);
  }
  const theme = input.theme ? editTheme(plan.theme, input.theme) : plan.theme;
  const problem = theme && characterFitProblem(plan.character, theme);
  if (problem) throw new MascotError("invalid", problem);
  const slots = applyTheme(
    editSlots(
      plan.slots.map((slot) => {
        if (changed.has(slot.id)) return { ...slot, activity: changed.get(slot.id) };
        // A slot still doing what the old theme said follows the edited theme.
        if (theme !== plan.theme && slot.activity === plan.theme?.activities[slot.kind]) {
          return { ...slot, activity: theme?.activities[slot.kind] };
        }
        return slot;
      }),
      input.removeSlotIds,
      input.addSlots,
    ),
    theme,
  );
  if (slots.length === 0) throw new MascotError("invalid", "A plan needs at least one slot.");
  const next: MascotPlan = {
    ...plan,
    ...(theme ? { theme } : {}),
    slots,
    status: "quoted",
    exclusiveVariant: input.exclusiveVariant ?? plan.exclusiveVariant,
  };
  await backend.savePlan(next);
  const quote = await quoteView(backend, owner, next);
  const checkout: { sku: string; label: string; url: string }[] = [];
  for (const sku of new Set(quote.packsToBuy.map((pack) => pack.sku))) {
    const count = quote.packsToBuy.filter((pack) => pack.sku === sku).length;
    checkout.push({
      sku,
      label: `${CREDIT_PACKS[sku].name}${count > 1 ? ` × ${count}` : ""}`,
      url: await backend.checkoutUrl(owner, sku, { quantity: count }),
    });
  }
  if (quote.exclusiveVariantUsd > 0) {
    checkout.push({
      sku: EXCLUSIVE_VARIANT.sku,
      label: EXCLUSIVE_VARIANT.name,
      url: await backend.checkoutUrl(owner, EXCLUSIVE_VARIANT.sku, { character: next.character }),
    });
  }
  return {
    ...planView(next),
    quote,
    checkout,
    readyToGenerate: quote.shortfall === 0 && quote.exclusiveVariantUsd === 0,
    licence: LICENCE_SUMMARY,
    editable: {
      theme:
        "Show the customer the theme's outfit, props and setting. They can change any of them by calling anuime_quote again with theme { outfit, props, setting, activities }.",
      preview: `Call anuime_preview_hero with the planId for a free low-resolution preview of the hero image before any credits are spent (${LIMITS.previewsPerPlan} per plan).`,
    },
    next:
      checkout.length > 0
        ? "Ask the customer to pay through the checkout link, then call anuime_generate_mascot with the planId."
        : "The balance covers this plan. Call anuime_generate_mascot with the planId to start.",
  };
}

async function jobView(backend: MascotBackend, job: MascotJob, plan: MascotPlan, waiting?: string) {
  const slots = await backend.listSlots(job.id);
  const bySlot = new Map(plan.slots.map((slot) => [slot.id, slot]));
  const count = (status: SlotStatus) => slots.filter((slot) => slot.status === status).length;
  return {
    jobId: job.id,
    planId: plan.id,
    status: job.status,
    progress: {
      total: slots.length,
      delivered: count("delivered"),
      flagged: count("flagged"),
      failed: count("failed"),
      remaining: count("pending") + count("working"),
    },
    ...(waiting ? { waiting } : {}),
    agent: agentStatus(job, plan, slots, waiting, now(backend)),
    images: slots
      .toSorted((left, right) => left.slotId.localeCompare(right.slotId, "en", { numeric: true }))
      .map((slot) => {
        const planned = bySlot.get(slot.slotId);
        return Object.assign(
          { slotId: slot.slotId, status: slot.status, attempts: slot.attempts },
          planned
            ? {
                kind: planned.kind,
                route: planned.route,
                section: planned.section,
                targetComponent: planned.targetComponent,
                placement: planned.placement,
                sizePx: planned.sizePx,
                aspectRatio: planned.aspectRatio,
              }
            : {},
          slot.status === `delivered` && slot.result ? slot.result : {},
          slot.status === `flagged`
            ? {
                review: `Did not pass AnUIme's inspection after ${LIMITS.maxAttemptsPerSlot} free tries. No credit was spent. Retry it free with retryFailed: true, or AnUIme reviews it.`,
              }
            : {},
          slot.status === `failed`
            ? {
                failures: slot.failures ?? [],
                retry:
                  "No credit was spent. Call anuime_generate_mascot with this jobId and retryFailed: true to try again free.",
              }
            : {},
        );
      }),
    creditsSpent: count("delivered"),
    licence: LICENCE_SUMMARY,
    next:
      job.status === "done" &&
      slots.some((slot) => slot.status === "failed" || slot.status === "flagged")
        ? "Some images did not come through. Call anuime_generate_mascot with this jobId and retryFailed: true to try them again free, then wire the delivered images in with get_component and get_install_command."
        : job.status === "done"
          ? "Wire the images in with get_component and get_install_command, then call anuime_motion_plan with this planId for the motion code."
          : "Call anuime_generate_mascot again with this jobId to check progress. Poll about every 20 seconds.",
  };
}

/** Seconds one generation try usually takes: generate, repair, inspect. */
const SECONDS_PER_TRY = 45;

const slotLabel = (slot: JobSlot, plan: MascotPlan) => {
  const planned = plan.slots.find((candidate) => candidate.id === slot.slotId);
  return planned ? `${slot.slotId} (${planned.kind} on ${planned.route})` : slot.slotId;
};

function slotActivity(slot: JobSlot, plan: MascotPlan, time: number): string {
  const label = slotLabel(slot, plan);
  const first = slot.failures?.[0]?.split("\n")[0];
  const tries = LIMITS.maxAttemptsPerSlot;
  switch (slot.status) {
    case "delivered":
      return slot.result?.repairs?.length
        ? `${label}: delivered. It passed inspection after AnUIme repaired: ${slot.result.repairs.join(", ")}.`
        : `${label}: delivered. It passed inspection.`;
    case "flagged":
      return `${label}: did not pass inspection in ${tries} tries (last problem: ${first ?? "off-model"}). Sent to AnUIme's review; no credit spent.`;
    case "failed":
      return `${label}: stopped (${first ?? "unknown problem"}). No credit spent; retry free with retryFailed.`;
    case "working": {
      const since = slot.claimedAt
        ? Math.max(0, Math.round((time - Date.parse(slot.claimedAt)) / 1000))
        : 0;
      return `${label}: generating, repairing and inspecting now (try ${slot.attempts + 1} of ${tries}, started ${since}s ago).`;
    }
    default:
      if (isSetupPause(slot.failures))
        return `${label}: paused until AnUIme fixes a server problem.`;
      if (isTemporary(slot.failures))
        return `${label}: hit a temporary problem (${first}); it tries again on the next poll.`;
      if (slot.attempts > 0 && first)
        return `${label}: try ${slot.attempts} of ${tries} was rejected by the inspector (${first}); a new try is queued.`;
      return `${label}: waiting in line.`;
  }
}

/**
 * What AnUIme's own agent is doing, in words the calling agent can pass on. The
 * calling agent is told plainly that another agent does this work, so it waits and
 * reports instead of generating or repairing images itself.
 */
function agentStatus(
  job: MascotJob,
  plan: MascotPlan,
  slots: readonly JobSlot[],
  waiting: string | undefined,
  time: number,
) {
  const paused = slots.some((slot) => slot.status === "pending" && isSetupPause(slot.failures));
  const open = slots.filter((slot) => slot.status === "pending" || slot.status === "working");
  const working = slots.find((slot) => slot.status === "working");
  const state =
    job.status === "done" ? "finished" : paused ? "paused" : working ? "working" : "queued";
  const triesLeft = open.reduce(
    (sum, slot) => sum + Math.max(1, LIMITS.maxAttemptsPerSlot - slot.attempts - 2),
    0,
  );
  return {
    name: "AnUIme Studio agent",
    role: `A separate agent inside AnUIme is making these images for you. It ${plan.planner === "agent" ? "planned the slots from the site, and now " : ""}generates each image from ${plan.character}'s locked reference pack, repairs the pixels (real cut-out, no checkerboard, no specks) and inspects every image before delivery. Do not generate, edit or re-check the images yourself; tell the user what it is doing from \`activity\` and poll again.`,
    state,
    now:
      state === "finished"
        ? "Finished. Every image is delivered, flagged for review, or stopped (see activity)."
        : state === "paused"
          ? (waiting ?? "Paused for a server fix. AnUIme has been alerted; nothing was charged.")
          : working
            ? slotActivity(working, plan, time)
            : (waiting ??
              `Starting the next image: ${open[0] ? slotLabel(open[0], plan) : "none"}.`),
    activity: slots
      .toSorted((left, right) => left.slotId.localeCompare(right.slotId, "en", { numeric: true }))
      .map((slot) => slotActivity(slot, plan, time)),
    ...(state === "working" || state === "queued"
      ? { etaSeconds: Math.round(triesLeft * SECONDS_PER_TRY) }
      : {}),
  };
}

/**
 * Work on one slot: one generation try plus its on-model check. Kept to a
 * single try per call so no request outlives a function timeout.
 * Returns why nothing was done, or undefined when a slot was processed.
 */
async function advance(
  backend: MascotBackend,
  job: MascotJob,
  plan: MascotPlan,
): Promise<string | undefined> {
  const time = now(backend);
  const [hour, day, global] = await Promise.all([
    backend.slotsClaimedSince(job.owner, iso(time - HOUR)),
    backend.slotsClaimedSince(job.owner, iso(time - 24 * HOUR)),
    backend.slotsClaimedSince(undefined, iso(time - 24 * HOUR)),
  ]);
  if (hour >= LIMITS.imagesPerHour) return `Rate limit: ${LIMITS.imagesPerHour} images an hour.`;
  if (day >= LIMITS.imagesPerDay) return `Rate limit: ${LIMITS.imagesPerDay} images a day.`;
  if (global >= backend.dailyImageCap) {
    backend.alert?.("Make Mascot reached its daily image cap; generation is paused.");
    return "AnUIme's daily generation cap is reached. The job resumes tomorrow.";
  }
  if (global + 1 === Math.ceil(backend.dailyImageCap * 0.8)) {
    backend.alert?.("Make Mascot is at 80% of its daily image cap.");
  }

  const slot = await backend.claimSlot(job.id, iso(time - LIMITS.staleClaimMs), iso(time));
  if (!slot) return "Nothing to claim: the remaining images are already being generated.";
  const planned = plan.slots.find((candidate) => candidate.id === slot.slotId);
  // A regeneration that does not work out keeps the image the customer already
  // has and gives the credit back.
  const giveUp = async (status: "failed" | "flagged", failures: string[], attempts: number) => {
    if (slot.regenerations > 0 && slot.result) {
      await backend.addLedgerEntry(
        job.owner,
        `refund:job:${job.id}:${slot.slotId}:${slot.regenerations}`,
        REGENERATION_CREDITS,
        "Regeneration did not pass",
      );
      await backend.saveSlot({ ...slot, attempts, status: "delivered", failures });
      return;
    }
    await backend.saveSlot({ ...slot, attempts, status, failures });
  };
  const fail = (failures: string[]) => giveUp("failed", failures, slot.attempts);
  if (!planned) {
    await fail(["This slot is no longer in the plan."]);
    return undefined;
  }

  try {
    const pack = await backend.referencePack(plan.character);
    if (!pack) {
      await fail([`The ${plan.character} reference pack is not approved yet.`]);
      return undefined;
    }
    const wanted = chooseSheets(planned);
    const sheets = wanted.flatMap((id) => pack.find((sheet) => sheet.id === id) ?? []);
    // Text-only prompting is never used: without the face sheet there is no request.
    if (!sheets.some((sheet) => sheet.id === "face") || sheets.length < 3) {
      await fail([`The ${plan.character} reference pack is missing sheets: ${wanted.join(", ")}.`]);
      return undefined;
    }
    const variant = plan.exclusiveVariant
      ? await backend.exclusiveVariant(job.owner, plan.character)
      : undefined;
    const styleSeed = styleSeedFor(job.owner);
    const attempts = slot.attempts + 1;
    const raw = await backend.generateImage({
      prompt: buildSlotPrompt({
        character: plan.character,
        slot: planned,
        brandColours: plan.brandColours,
        styleSeed,
        variantNote: variant?.status === "approved" ? variant.note : undefined,
        theme: plan.theme,
        // A retry is told exactly what was wrong with the last try.
        avoid:
          slot.attempts > 0 && !isTemporary(slot.failures) && !isSetupPause(slot.failures)
            ? slot.failures
            : undefined,
      }),
      sheets,
      aspectRatio: planned.aspectRatio,
      seed: styleSeed.seed,
    });
    // Repair pixels first (real transparency, no checkerboard, no specks), then inspect
    // the repaired image. Nothing reaches the customer that still needs hand repair.
    const finished: FinishedImage = backend.finishImage
      ? await backend.finishImage(raw, {
          transparent: planned.transparent,
          aspectRatio: planned.aspectRatio,
          sizePx: planned.sizePx,
        })
      : { png: raw, preview: raw, issues: [], repairs: [] };
    const verdict =
      finished.issues.length > 0
        ? { pass: false, failures: finished.issues, alt: undefined }
        : parseCheckAnswer(
            await backend.checkImage({
              prompt: buildCheckPrompt(plan.character, {
                theme: plan.theme,
                activity: planned.activity,
                transparent: planned.transparent,
              }),
              image: finished.preview,
              sheets,
            }),
          );
    const image = finished.png;
    if (!verdict.pass) {
      // Retried at AnUIme's cost; after the last try it goes to review, not to the customer.
      if (attempts >= LIMITS.maxAttemptsPerSlot)
        await giveUp("flagged", verdict.failures, attempts);
      else
        await backend.saveSlot({
          ...slot,
          attempts,
          status: "pending",
          failures: verdict.failures,
        });
      return undefined;
    }
    const entryId = `job:${job.id}:${slot.slotId}:${slot.regenerations}`;
    // Charge only for an image that passed the check, and only once per delivery.
    if (slot.regenerations === 0) {
      if ((await backend.balance(job.owner)) < 1) {
        await fail(["Out of credits. Top up and ask for this slot again."]);
        return undefined;
      }
      await backend.addLedgerEntry(job.owner, entryId, -1, `Mascot image ${slot.slotId}`);
    }
    try {
      const stored = await backend.storeImage(
        `mascot/${job.owner}/${job.id}/${slot.slotId}-${slot.regenerations}-${attempts}`,
        image,
      );
      await backend.saveSlot({
        ...slot,
        attempts,
        status: "delivered",
        failures: [],
        result: {
          ...stored,
          transparentCutout: planned.transparent
            ? backend.finishImage
              ? "verified"
              : "requested"
            : "not-needed",
          alt: verdict.alt ?? buildAltText(plan.character, planned, plan.theme),
          ...(finished.repairs.length > 0 ? { repairs: finished.repairs } : {}),
        },
      });
    } catch (error) {
      if (slot.regenerations === 0) {
        await backend.addLedgerEntry(job.owner, `refund:${entryId}`, 1, "Storage failed");
      }
      throw error;
    }
  } catch (error) {
    // Infrastructure failures are not the customer's problem and do not use up the
    // slot's tries: the slot goes back in the queue and the job waits for the next
    // poll. Only a problem that persists marks the slot failed, and failed slots can
    // be retried free with retryFailed.
    const message = error instanceof Error ? error.message.slice(0, 200) : "Generation failed.";
    if (isSetupProblem(message)) {
      // A broken server (missing setting, image library that does not load) is AnUIme's
      // to fix. It never uses up the slot: the slot waits, untouched, and AnUIme is alerted.
      if (!isSetupPause(slot.failures)) {
        backend.alert?.(`Make Mascot is paused by a server problem: ${message}`);
      }
      await backend.saveSlot({
        ...slot,
        status: "pending",
        failures: [`${SETUP_PAUSE}${message}`],
      });
      return `${SETUP_WAITING} (${message.split("\n")[0]})`;
    }
    const strikes = temporaryStrikes(slot.failures) + 1;
    const failures = [`Temporary problem (${strikes}/${LIMITS.maxTemporaryStrikes}): ${message}`];
    if (strikes >= LIMITS.maxTemporaryStrikes) await giveUp("failed", failures, slot.attempts);
    else await backend.saveSlot({ ...slot, status: "pending", failures });
    return `A temporary problem paused generation (${message}). It resumes on the next poll; no credit was spent on it.`;
  }
  return undefined;
}

const SETUP_PAUSE = "Paused for a server fix: ";
const SETUP_WAITING =
  "Paused: AnUIme's image service hit a server problem that AnUIme must fix. AnUIme has been alerted. Nothing was charged and no tries were used; the job resumes by itself once it is fixed";

/** Errors that no retry can fix: the server itself needs a change. */
export function isSetupProblem(message: string): boolean {
  return /Could not load the "sharp" module|Cannot find module|Cannot find package|Missing [A-Z][A-Z0-9_]+|ERR_DLOPEN_FAILED/u.test(
    message,
  );
}

function temporaryStrikes(failures: readonly string[] | undefined): number {
  const match = failures?.[0]?.match(/^Temporary problem \((\d+)\//u);
  return match ? Number(match[1]) : 0;
}

const isTemporary = (failures: readonly string[] | undefined) => temporaryStrikes(failures) > 0;
const isSetupPause = (failures: readonly string[] | undefined) =>
  failures?.[0]?.startsWith(SETUP_PAUSE) ?? false;

async function settle(backend: MascotBackend, job: MascotJob, plan: MascotPlan) {
  const slots = await backend.listSlots(job.id);
  if (slots.some((slot) => slot.status === "pending" || slot.status === "working")) return job;
  await backend.setJobStatus(job.id, "done");
  await backend.savePlan({ ...plan, status: "done" });
  return { ...job, status: "done" as const };
}

/** Keep working after the response is sent, within the platform's time limit. */
async function drain(backend: MascotBackend, job: MascotJob, plan: MascotPlan, budgetMs: number) {
  const deadline = Date.now() + budgetMs;
  while (Date.now() < deadline) {
    if (await advance(backend, job, plan)) return;
    if ((await settle(backend, job, plan)).status === "done") return;
  }
}

/** Refuse to start, and touch nothing, while the server is missing a setting. */
async function missingSettingsGuard(backend: MascotBackend) {
  const missing = (await backend.missingSettings?.()) ?? [];
  if (missing.length === 0) return;
  backend.alert?.(`Make Mascot cannot generate: missing ${missing.join(", ")}.`);
  throw new MascotError(
    "unavailable",
    "AnUIme's image service is being set up and cannot generate right now. AnUIme has been alerted. Nothing was charged and the plan is unchanged; try again later.",
  );
}

export async function generateMascot(
  backend: MascotBackend,
  owner: string,
  input: { planId?: string; jobId?: string; regenerateSlotId?: string; retryFailed?: boolean },
) {
  // A plan that already has a job is never stuck: its planId leads back to the job.
  if (!input.jobId && input.planId) {
    const started = await backend.getPlan(owner, input.planId);
    if (started?.jobId && started.status !== "quoted") input = { ...input, jobId: started.jobId };
  }
  if (input.jobId) {
    const found = await backend.getJob(owner, input.jobId);
    if (!found) throw new MascotError("not_found", "No job with this id belongs to this account.");
    const plan = await backend.getPlan(owner, found.planId);
    if (!plan) throw new MascotError("not_found", "The plan for this job no longer exists.");
    let job = found;

    if (input.regenerateSlotId) {
      const slot = (await backend.listSlots(job.id)).find(
        (candidate) => candidate.slotId === input.regenerateSlotId,
      );
      if (!slot || slot.status !== "delivered") {
        throw new MascotError("invalid", "Only a delivered image can be regenerated.");
      }
      const running = await backend.runningJob(owner);
      if (running && running.id !== job.id) {
        throw new MascotError("conflict", "Another job is running. Wait for it to finish first.");
      }
      if ((await backend.balance(owner)) < REGENERATION_CREDITS) {
        throw new MascotError("payment_required", "A regeneration costs 1 credit. Top up first.", {
          checkoutUrl: await backend.checkoutUrl(owner, "credits20"),
        });
      }
      const regenerations = slot.regenerations + 1;
      await backend.addLedgerEntry(
        owner,
        `job:${job.id}:${slot.slotId}:${regenerations}`,
        -REGENERATION_CREDITS,
        `Mascot regeneration ${slot.slotId}`,
      );
      await backend.saveSlot({ ...slot, status: "pending", attempts: 0, regenerations });
      await backend.setJobStatus(job.id, "running");
      job = { ...job, status: "running" };
    }

    if (input.retryFailed) {
      const stuck = (await backend.listSlots(job.id)).filter(
        (slot) => slot.status === "failed" || slot.status === "flagged",
      );
      if (stuck.length === 0) {
        throw new MascotError(
          "invalid",
          "No image in this job failed, so there is nothing to retry.",
        );
      }
      const running = await backend.runningJob(owner);
      if (running && running.id !== job.id) {
        throw new MascotError("conflict", "Another job is running. Wait for it to finish first.");
      }
      await missingSettingsGuard(backend);
      // Free: failed and flagged images were never charged.
      for (const slot of stuck) {
        await backend.saveSlot({ ...slot, status: "pending", attempts: 0, failures: [] });
      }
      await backend.setJobStatus(job.id, "running");
      await backend.savePlan({ ...plan, status: "generating" });
      job = { ...job, status: "running" };
    }

    let waiting: string | undefined;
    if (job.status === "running") {
      const broken = (await backend.missingSettings?.()) ?? [];
      waiting =
        broken.length > 0
          ? `${SETUP_WAITING} (${broken.join(", ")})`
          : await advance(backend, job, plan);
      job = await settle(backend, job, plan);
    }
    return jobView(backend, job, plan, job.status === "running" ? waiting : undefined);
  }

  if (!input.planId)
    throw new MascotError("invalid", "Send a planId to start, or a jobId to poll.");
  const plan = await backend.getPlan(owner, input.planId);
  if (!plan) throw new MascotError("not_found", "No plan with this id belongs to this account.");
  if (plan.status === "draft") {
    throw new MascotError(
      "conflict",
      "This plan has not been approved. Call anuime_quote with the planId first.",
    );
  }
  if (plan.status !== "quoted") {
    throw new MascotError("conflict", "This plan was already generated. Poll its job instead.");
  }
  await missingSettingsGuard(backend);
  if (await backend.runningJob(owner)) {
    throw new MascotError(
      "rate_limited",
      "This account already has a job running. Poll it with its jobId until it is done.",
    );
  }
  if (!(await backend.referencePack(plan.character))) {
    throw new MascotError(
      "unavailable",
      `The ${plan.character} reference pack is not approved yet, so no image can be generated. No credits were spent.`,
    );
  }
  if (plan.exclusiveVariant) {
    const variant = await backend.exclusiveVariant(owner, plan.character);
    if (variant?.status !== "approved") {
      throw new MascotError(
        variant ? "unavailable" : "payment_required",
        variant
          ? "Your exclusive variant is paid and waiting for AnUIme's review. Generation starts after approval."
          : "This plan uses an exclusive variant that is not purchased yet.",
        variant
          ? undefined
          : {
              checkoutUrl: await backend.checkoutUrl(owner, "exclusive", {
                character: plan.character,
              }),
            },
      );
    }
  }
  const balance = await backend.balance(owner);
  if (balance < plan.slots.length) {
    const quote = quoteFor(plan.slots.length, balance);
    throw new MascotError(
      "payment_required",
      `This plan needs ${plan.slots.length} credits and the balance is ${balance}. Nothing was generated.`,
      {
        shortfall: quote.shortfall,
        checkoutUrl: await backend.checkoutUrl(owner, quote.packsToBuy[0]?.sku ?? "credits20"),
      },
    );
  }

  const job: MascotJob = {
    id: randomUUID(),
    owner,
    planId: plan.id,
    status: "running",
    createdAt: iso(now(backend)),
  };
  await backend.createJob(
    job,
    plan.slots.map((slot) => slot.id),
  );
  const generating: MascotPlan = { ...plan, status: "generating", jobId: job.id };
  await backend.savePlan(generating);
  await backend.recordEvent(owner, "mascot.generate", job.id);
  // The job id is returned at once; images are made after the response and on each poll.
  backend.background?.(drain(backend, job, generating, 240_000).catch(() => undefined));
  return jobView(backend, job, generating);
}

/**
 * A free, low-resolution, watermarked preview of one image (the hero by
 * default) so the customer can judge the theme before paying. Not inspected
 * and not deliverable; limited per plan and per day.
 */
export async function previewHero(
  backend: MascotBackend,
  owner: string,
  input: { planId: string; slotId?: string },
) {
  const plan = await backend.getPlan(owner, input.planId);
  if (!plan) throw new MascotError("not_found", "No plan with this id belongs to this account.");
  if (plan.status !== "draft" && plan.status !== "quoted") {
    throw new MascotError("conflict", "This plan is already generated; its images are in the job.");
  }
  const slot = input.slotId
    ? plan.slots.find((candidate) => candidate.id === input.slotId)
    : (plan.slots.find((candidate) => candidate.kind === "hero") ?? plan.slots[0]);
  if (!slot) throw new MascotError("invalid", "No slot with this id is in the plan.");
  if (!backend.storePreview) {
    throw new MascotError("unavailable", "Previews are not available on this server.");
  }
  if ((plan.previews ?? 0) >= LIMITS.previewsPerPlan) {
    throw new MascotError(
      "rate_limited",
      `This plan has used its ${LIMITS.previewsPerPlan} free previews. Approve it with anuime_quote and generate the full images.`,
    );
  }
  const since = iso(now(backend) - 24 * HOUR);
  if ((await backend.countEvents(owner, ["mascot.preview"], since)) >= LIMITS.previewsPerDay) {
    throw new MascotError(
      "rate_limited",
      `Free previews are limited to ${LIMITS.previewsPerDay} a day per account.`,
    );
  }
  await missingSettingsGuard(backend);
  const pack = await backend.referencePack(plan.character);
  if (!pack) {
    throw new MascotError("unavailable", `The ${plan.character} reference pack is not ready yet.`);
  }
  const sheets = chooseSheets(slot).flatMap((id) => pack.find((sheet) => sheet.id === id) ?? []);
  await backend.recordEvent(owner, "mascot.preview", plan.id);
  await backend.savePlan({ ...plan, previews: (plan.previews ?? 0) + 1 });
  const styleSeed = styleSeedFor(owner);
  const raw = await backend.generateImage({
    prompt: buildSlotPrompt({
      character: plan.character,
      slot,
      brandColours: plan.brandColours,
      styleSeed,
      theme: plan.theme,
    }),
    sheets,
    aspectRatio: slot.aspectRatio,
    seed: styleSeed.seed,
  });
  const finished = backend.finishImage
    ? await backend.finishImage(raw, {
        transparent: slot.transparent,
        aspectRatio: slot.aspectRatio,
      })
    : { png: raw, preview: raw, issues: [], repairs: [] };
  const stored = await backend.storePreview(
    `mascot-preview/${owner}/${plan.id}/${slot.id}-${(plan.previews ?? 0) + 1}`,
    finished.png,
  );
  return {
    planId: plan.id,
    slotId: slot.id,
    kind: slot.kind,
    previewUrl: stored.url,
    theme: plan.theme,
    activity: slot.activity,
    previewsLeft: LIMITS.previewsPerPlan - (plan.previews ?? 0) - 1,
    creditsSpent: 0,
    note: "Low-resolution and watermarked, for judging the outfit, props, setting and activity only. The paid image is generated fresh at full size, repaired and inspected.",
    next: "If the customer wants changes, call anuime_quote with theme { outfit, props, setting, activities } and preview again. When it looks right, approve the plan and call anuime_generate_mascot.",
  };
}

export async function motionPlan(
  backend: MascotBackend | undefined,
  apiKey: string | undefined,
  input: {
    character?: CharacterId;
    planId?: string;
    outline?: ScanPage[];
    format?: MotionFormat;
    full?: boolean;
  },
): Promise<
  (MotionPresets | SiteMotionPlan) & {
    tier: "presets" | "full";
    creditsSpent: number;
    next: string;
  }
> {
  const format = input.format ?? "css";
  if (!input.full) {
    // Presets are the same for every site and cost nothing, but still need an account.
    const { backend: host, owner } = await authenticate(backend, apiKey);
    const plan = input.planId ? await host.getPlan(owner, input.planId) : undefined;
    const character = plan?.character ?? input.character;
    if (!character) throw new MascotError("invalid", "Send a character or a planId.");
    return {
      ...motionPresets(character, format),
      tier: "presets",
      creditsSpent: 0,
      next: `Paste the moves you need. For code scoped to every section of this site, call again with full: true (${FULL_MOTION_PLAN_CREDITS} credits).`,
    };
  }

  const { backend: host, owner } = await authenticate(backend, apiKey);
  const plan = input.planId ? await host.getPlan(owner, input.planId) : undefined;
  if (input.planId && !plan) {
    throw new MascotError("not_found", "No plan with this id belongs to this account.");
  }
  const character = plan?.character ?? input.character;
  if (!character) throw new MascotError("invalid", "Send a character or a planId.");
  const slots: MascotSlot[] = plan?.slots ?? buildSlots({ pages: input.outline ?? [] });
  if (slots.length === 0) {
    throw new MascotError("invalid", "Send a planId or a site outline with at least one section.");
  }
  // One charge per plan (or per outline shape): asking again in another format is free.
  const entryId = `motion:${
    plan?.id ??
    createHash("sha256")
      .update(
        `${owner}:${character}:${slots.map((slot) => `${slot.kind}@${slot.route}`).join("|")}`,
      )
      .digest("hex")
      .slice(0, 32)
  }`;
  const firstTime = (await host.countEvents(owner, [entryId], iso(0))) === 0;
  if (firstTime) {
    const balance = await host.balance(owner);
    if (balance < FULL_MOTION_PLAN_CREDITS) {
      throw new MascotError(
        "payment_required",
        `A full site motion plan costs ${FULL_MOTION_PLAN_CREDITS} credits and the balance is ${balance}.`,
        { checkoutUrl: await host.checkoutUrl(owner, "credits20") },
      );
    }
    await host.addLedgerEntry(owner, entryId, -FULL_MOTION_PLAN_CREDITS, "Full site motion plan");
    await host.recordEvent(owner, entryId, "");
  }
  return {
    ...siteMotionPlan(character, slots, format),
    tier: "full",
    creditsSpent: firstTime ? FULL_MOTION_PLAN_CREDITS : 0,
    next: "Apply each section's code to its slot. Every move already passed anuime_review and ships with a reduced-motion fallback.",
  };
}
