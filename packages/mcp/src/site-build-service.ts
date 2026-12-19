// anuime_build_site, build step: approve a plan, then poll the build while
// AnUIme's own agent writes the site in a sandbox, Make Mascot makes the
// images, AnUIme checks everything and hosts the result.

import { randomUUID } from "node:crypto";

import { CREDIT_PACKS } from "./mascot-catalog.js";
import { MascotError, packsFor, type ScanPage } from "./mascot-plan.js";
import {
  generateMascot,
  isSetupProblem,
  quotePlan,
  scanSite,
  type MascotBackend,
} from "./mascot-service.js";
import { reviewCode } from "./review.js";
import type { CharacterId } from "./schema.js";
import {
  advanceBuild,
  BUILD_LIMITS,
  BuildSliceError,
  creditsUsed,
  isTemporaryBuildProblem,
  type SiteBuild,
  type SiteBuildHost,
  type SiteImage,
} from "./site-build.js";
import { estimateFor, SITE_RATES, type SitePlan } from "./site-plan.js";
import { setupCommands, siteSlug, starterFiles, starterItems } from "./site-starter.js";

const DAY = 24 * 3_600_000;
const now = (backend: MascotBackend) => backend.now?.() ?? Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

const PAUSE = "Paused for a server fix: ";

function hostOf(backend: MascotBackend): SiteBuildHost {
  if (!backend.siteBuilds || !backend.getSitePlan) {
    throw new MascotError("not_configured", "Site building is not available on this server.");
  }
  return backend.siteBuilds;
}

async function planFor(backend: MascotBackend, owner: string, planId: string) {
  const plan = await backend.getSitePlan!(owner, planId);
  if (!plan)
    throw new MascotError("not_found", "No site plan with this id belongs to this account.");
  return plan;
}

/** Credits for agent work and sandbox time; images are billed per image by Make Mascot. */
function agentCap(plan: SitePlan): { total: number; agent: number } {
  const estimate = estimateFor(plan.pages);
  const images = estimate.breakdown.images * SITE_RATES.creditsPerImage;
  return { total: estimate.cap, agent: Math.max(1, estimate.cap - images) };
}

/** The image sections of the plan, as pages Make Mascot can plan slots from. */
function mascotPages(plan: SitePlan): ScanPage[] {
  return plan.pages
    .map((page) => ({
      route: page.route,
      purpose: page.purpose,
      sections: page.sections
        .filter((found) => found.image)
        .map((found) => ({ name: `${found.kind} ${found.heading}`, copy: found.outline })),
    }))
    .filter((page) => page.sections.length > 0);
}

type MascotImageView = {
  slotId: string;
  status: string;
  kind: string;
  route: string;
  section: string;
  placement: string;
  aspectRatio: string;
  sizePx?: number;
  webpUrl?: string;
  alt?: string;
};

function imagesFrom(view: { images?: MascotImageView[] }): SiteImage[] {
  return (view.images ?? []).map((image) => ({
    slotId: image.slotId,
    route: image.route,
    section: image.section,
    kind: image.kind,
    placement: image.placement,
    aspectRatio: image.aspectRatio,
    ...(image.sizePx ? { sizePx: image.sizePx } : {}),
    ...(image.webpUrl ? { webpUrl: image.webpUrl } : {}),
    ...(image.alt ? { alt: image.alt } : {}),
    status:
      image.status === "delivered" || image.status === "flagged" || image.status === "failed"
        ? image.status
        : "pending",
  }));
}

/** Start the mascot images for the site. A problem here never blocks the build: it is reported. */
async function startImages(
  backend: MascotBackend,
  owner: string,
  plan: SitePlan,
): Promise<{ mascotPlanId?: string; mascotJobId?: string; images: SiteImage[]; note: string }> {
  const pages = mascotPages(plan);
  if (pages.length === 0) return { images: [], note: "This site has no mascot images." };
  try {
    const scan = (await scanSite(backend, owner, {
      character: plan.character,
      siteName: plan.siteName,
      pages,
      business: plan.business,
      ...(plan.brandColour ? { brandColours: [plan.brandColour] } : {}),
    })) as { planId: string };
    await quotePlan(backend, owner, { planId: scan.planId });
    const job = (await generateMascot(backend, owner, { planId: scan.planId })) as {
      jobId: string;
      images?: MascotImageView[];
    };
    const images = imagesFrom(job);
    return {
      mascotPlanId: scan.planId,
      mascotJobId: job.jobId,
      images,
      note: `Make Mascot started ${images.length} business-themed image${images.length === 1 ? "" : "s"} for the site.`,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    return {
      images: [],
      note: `The mascot images could not start (${reason}). The site is built without them; add them later with anuime_scan_site.`,
    };
  }
}

function etaSeconds(build: SiteBuild, plan: SitePlan): number {
  const pages = plan.pages.length;
  switch (build.phase) {
    case "setup":
      return 120 + pages * 90;
    case "coding":
      return Math.max(60, pages * 90 - build.turns * 15);
    case "checking":
      return 90;
    case "images":
      return 45 * Math.max(1, build.images.filter((image) => image.status === "pending").length);
    case "deploying":
      return 45;
    default:
      return 0;
  }
}

const PHASE_NOW: Record<SiteBuild["phase"], string> = {
  setup:
    "Setting up the starter project and installing AnUIme's components in an isolated sandbox.",
  coding: "Writing the pages: copy, sections, header and footer.",
  checking: "Checking the site: the build, every page, demo copy and AnUIme's review rules.",
  images: "Waiting for the mascot images to pass inspection, then placing them.",
  deploying: "Publishing the site on AnUIme's hosting.",
  done: "Finished.",
};

function buildView(build: SiteBuild, plan: SitePlan) {
  const working = build.status === "running";
  const delivered = build.images.filter((image) => image.status === "delivered").length;
  return {
    buildId: build.id,
    planId: build.planId,
    status: build.status,
    phase: build.phase,
    agent: {
      name: "AnUIme Studio agent",
      role: "A separate agent inside AnUIme is building this site for you in an isolated sandbox: it writes the pages from AnUIme's blocks, AnUIme checks the build and every page, Make Mascot makes the images, and AnUIme hosts the result. Do not build or edit the site yourself; tell the user what it is doing from `activity` and poll again.",
      state:
        build.status === "running"
          ? "working"
          : build.status === "delivered"
            ? "finished"
            : build.status,
      now:
        build.status === "running"
          ? build.retryAt && Date.parse(build.retryAt) > Date.now()
            ? `Waiting for AnUIme's AI provider (it asked to slow down); continuing by itself at ${build.retryAt}. Nothing is lost and the wait is not charged.`
            : PHASE_NOW[build.phase]
          : build.status === "paused"
            ? (build.error ?? "Paused.")
            : build.status === "needs_approval"
              ? "Stopped at the approved credit limit. Send approveMore: true with this buildId to continue."
              : build.status === "delivered"
                ? `Live at ${build.url}.`
                : (build.error ?? "Stopped."),
      activity: build.activity,
      ...(working ? { etaSeconds: etaSeconds(build, plan) } : {}),
    },
    ...(build.url ? { url: build.url } : {}),
    images: {
      total: build.images.length,
      delivered,
      flagged: build.images.filter(
        (image) => image.status === "flagged" || image.status === "failed",
      ).length,
      ...(build.mascotJobId ? { mascotJobId: build.mascotJobId } : {}),
    },
    credits: {
      heldForAgentWork: build.cap,
      usedSoFar: Math.ceil(creditsUsed(build.usage) * 100) / 100,
      ...(build.charged !== undefined ? { charged: build.charged } : {}),
      images: "Mascot images are billed by Make Mascot: 1 credit per delivered image.",
    },
    next: working
      ? "Poll anuime_build_site with this buildId about every 30 seconds."
      : build.status === "delivered"
        ? `Give the user ${build.url}. Hosting is ${SITE_RATES.hostingCreditsPerMonth} credits a month from the second month.`
        : build.status === "needs_approval"
          ? "Ask the user to approve more credits; then send buildId with approveMore: true."
          : build.status === "paused"
            ? "AnUIme has been alerted. Poll again later; nothing is charged while paused."
            : build.status === "failed"
              ? "Nothing was charged for this failed build. Send buildId with resume: true to continue it from where it stopped (a new hold is taken)."
              : "Nothing more will happen with this build.",
  };
}

/** Approve a plan and start building it. */
export async function startSiteBuild(
  backend: MascotBackend,
  owner: string,
  input: { planId: string },
) {
  const host = hostOf(backend);
  const plan = await planFor(backend, owner, input.planId);
  const missing = await host.missingSettings();
  if (missing.length > 0) {
    backend.alert?.(`Site builder is missing server settings: ${missing.join(", ")}.`);
    throw new MascotError(
      "not_configured",
      "Site building is waiting for a server setting. AnUIme has been alerted; nothing was charged. Try again later.",
    );
  }
  const running = await host.runningBuild(owner);
  if (running) {
    throw new MascotError(
      "conflict",
      `Another site build is running (buildId ${running.id}). Wait for it to finish first.`,
    );
  }
  const since = iso(now(backend) - DAY);
  if ((await host.buildsSince(owner, since)) >= BUILD_LIMITS.buildsPerDay) {
    throw new MascotError(
      "rate_limited",
      `Site builds are limited to ${BUILD_LIMITS.buildsPerDay} a day per account.`,
    );
  }
  const everyone = await host.buildsSince(undefined, since);
  if (everyone >= BUILD_LIMITS.globalBuildsPerDay) {
    backend.alert?.("Site builder reached its daily cap.");
    throw new MascotError(
      "rate_limited",
      "AnUIme's site builder is at today's limit. Try again tomorrow.",
    );
  }
  if (everyone + 1 >= BUILD_LIMITS.globalBuildsPerDay * 0.8) {
    backend.alert?.(
      `Site builder at ${everyone + 1} of ${BUILD_LIMITS.globalBuildsPerDay} builds today.`,
    );
  }

  const cap = agentCap(plan);
  const balance = await backend.balance(owner);
  if (balance < cap.total) {
    const shortfall = cap.total - balance;
    const packs = packsFor(shortfall);
    throw new MascotError(
      "payment_required",
      `This build can cost up to ${cap.total} credits and the balance is ${balance}. Buy credits, then approve again.`,
      {
        checkoutUrl: await backend.checkoutUrl(owner, packs[0]?.sku ?? "credits20"),
        packsToBuy: packs.map(({ sku, count }) => ({
          sku,
          count,
          credits: CREDIT_PACKS[sku].credits,
        })),
      },
    );
  }

  const id = randomUUID();
  await backend.addLedgerEntry(owner, `site:hold:${id}`, -cap.agent, "Site build hold");
  await backend.recordEvent(owner, "site.build", plan.id);
  const images = await startImages(backend, owner, plan);
  const at = iso(now(backend));
  const build: SiteBuild = {
    id,
    owner,
    planId: plan.id,
    character: plan.character as CharacterId,
    slug: siteSlug(plan.siteName || plan.business, id),
    status: "running",
    phase: "setup",
    setupStep: 0,
    sandbox: `site-${id}`,
    messages: [],
    turns: 0,
    fixRounds: 0,
    usage: { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, sandboxMs: 0 },
    cap: cap.agent,
    ...(images.mascotPlanId ? { mascotPlanId: images.mascotPlanId } : {}),
    ...(images.mascotJobId ? { mascotJobId: images.mascotJobId } : {}),
    images: images.images,
    activity: [
      `Approved: up to ${cap.agent} credits held for agent work and sandbox time.`,
      images.note,
    ],
    createdAt: at,
    updatedAt: at,
  };
  await host.saveBuild(build);
  backend.background?.(advance(backend, host, build.id, owner).catch(() => undefined));
  return buildView(build, plan);
}

/** Poll a build (this also moves it on), or approve more credits for it. */
export async function pollSiteBuild(
  backend: MascotBackend,
  owner: string,
  input: { buildId: string; approveMore?: boolean; resume?: boolean },
) {
  const host = hostOf(backend);
  let build = await host.getBuild(owner, input.buildId);
  if (!build)
    throw new MascotError("not_found", "No site build with this id belongs to this account.");
  const plan = await planFor(backend, owner, build.planId);

  if (input.approveMore) {
    if (build.status !== "needs_approval") {
      throw new MascotError("invalid", "This build is not waiting for more credits.");
    }
    const extra = Math.max(2, Math.ceil(build.cap / 2));
    if ((await backend.balance(owner)) < extra) {
      throw new MascotError("payment_required", `Continuing needs ${extra} more credits.`, {
        checkoutUrl: await backend.checkoutUrl(owner, "credits20"),
      });
    }
    await backend.addLedgerEntry(
      owner,
      `site:hold:${build.id}:${build.resumes ? `resume${build.resumes}:` : ""}${build.cap}`,
      -extra,
      "Site build extra hold",
    );
    build = {
      ...build,
      cap: build.cap + extra,
      status: "running",
      activity: [...build.activity, `You approved ${extra} more credits.`],
    };
    await host.saveBuild(build);
  }

  if (input.resume) build = await resumeBuild(backend, host, build, plan);

  if (build.status === "running" || build.status === "paused") {
    // A status check answers at once. The work runs after the answer (up to one
    // slice), so a poll never waits minutes for the agent or the sandbox.
    if (backend.background) {
      backend.background(advance(backend, host, build.id, owner).catch(() => undefined));
    } else {
      build = await advance(backend, host, build.id, owner);
    }
  }
  return buildView(build, plan);
}

/** Continue a failed build from where it stopped, with a fresh hold. */
async function resumeBuild(
  backend: MascotBackend,
  host: SiteBuildHost,
  build: SiteBuild,
  plan: SitePlan,
): Promise<SiteBuild> {
  if (build.status !== "failed") {
    throw new MascotError("invalid", "Only a failed build can be resumed.");
  }
  const running = await host.runningBuild(build.owner);
  if (running && running.id !== build.id) {
    throw new MascotError(
      "conflict",
      `Another site build is running (buildId ${running.id}). Wait for it to finish first.`,
    );
  }
  const used = Math.ceil(creditsUsed(build.usage) - 1e-9);
  const cap = used + agentCap(plan).agent;
  if ((await backend.balance(build.owner)) < cap) {
    throw new MascotError(
      "payment_required",
      `Resuming holds up to ${cap} credits (the ${used} already used plus a new allowance); the balance is too low.`,
      { checkoutUrl: await backend.checkoutUrl(build.owner, "credits20") },
    );
  }
  const resumes = (build.resumes ?? 0) + 1;
  await backend.addLedgerEntry(
    build.owner,
    `site:hold:${build.id}:resume${resumes}`,
    -cap,
    "Site build hold (resumed)",
  );
  // A fix round that ran out is given room again; everything else continues as it was.
  const resumed: SiteBuild = {
    ...build,
    status: "running",
    resumes,
    cap,
    charged: undefined,
    error: undefined,
    retryAt: undefined,
    waits: 0,
    fixRounds: build.phase === "checking" ? 0 : build.fixRounds,
    activity: [
      ...build.activity,
      `Resumed from the ${build.phase} step: up to ${cap} credits held.`,
    ].slice(-12),
  };
  await host.saveBuild(resumed);
  return resumed;
}

async function refreshImages(
  backend: MascotBackend,
  owner: string,
  build: SiteBuild,
): Promise<SiteImage[]> {
  if (!build.mascotJobId || build.images.every((image) => image.status !== "pending")) {
    return build.images;
  }
  try {
    const view = (await generateMascot(backend, owner, { jobId: build.mascotJobId })) as {
      images?: MascotImageView[];
      status?: string;
    };
    const images = imagesFrom(view);
    // A finished mascot job leaves nothing pending, whatever each image became.
    return view.status === "done" || view.status === "stopped"
      ? images.map((image) => (image.status === "pending" ? { ...image, status: "failed" } : image))
      : images;
  } catch {
    return build.images;
  }
}

/** Release every hold and charge what was used, never more than the held total. */
async function settle(backend: MascotBackend, build: SiteBuild): Promise<number> {
  const round = build.resumes ? `:resume${build.resumes}` : "";
  // Only a delivered site is charged. A build that fails is on AnUIme.
  const used =
    build.status === "delivered"
      ? Math.min(build.cap, Math.ceil(creditsUsed(build.usage) - 1e-9))
      : 0;
  await backend.addLedgerEntry(
    build.owner,
    `site:release:${build.id}${round}`,
    build.cap,
    "Site build hold released",
  );
  if (used > 0) {
    await backend.addLedgerEntry(
      build.owner,
      `site:charge:${build.id}${round}`,
      -used,
      "Site build",
    );
  }
  return Math.max(0, used);
}

async function advance(
  backend: MascotBackend,
  host: SiteBuildHost,
  buildId: string,
  owner: string,
): Promise<SiteBuild> {
  const at = now(backend);
  const current = await host.getBuild(owner, buildId);
  if (!current) throw new MascotError("not_found", "The build disappeared.");
  if (current.status !== "running" && current.status !== "paused") return current;
  if (current.retryAt && Date.parse(current.retryAt) > at) return current;
  if (!(await host.claimBuild(buildId, iso(at), iso(at + BUILD_LIMITS.leaseMs)))) return current;

  const plan = await planFor(backend, owner, current.planId);
  let build: SiteBuild = {
    ...current,
    status: "running",
    images: await refreshImages(backend, owner, current),
  };
  if (current.status === "paused") {
    const missing = await host.missingSettings();
    if (missing.length > 0) {
      await host.saveBuild({ ...current, leaseUntil: undefined });
      return current;
    }
    build = {
      ...build,
      error: undefined,
      activity: [...build.activity, "The server fix is in; the build continues."],
    };
  }
  try {
    build = await advanceBuild(
      {
        host,
        plan,
        setup: setupCommands(plan.character, starterItems(plan)),
        starter: starterFiles(plan, build.slug),
        now: () => now(backend),
        reviewFile: (_path, code) =>
          reviewCode(plan.character, code, "expressive", plan.character)
            .violations.filter((violation) => violation.severity !== "warning")
            .slice(0, 8)
            .map(
              (violation) => `line ${violation.line}: ${violation.message} Fix: ${violation.fix}`,
            ),
      },
      build,
    );
    build = { ...build, retryAt: undefined, waits: 0 };
  } catch (error) {
    // Keep what the slice did before it stopped.
    if (error instanceof BuildSliceError) build = { ...error.build, status: "running" };
    const message = error instanceof Error ? error.message : String(error);
    if (isTemporaryBuildProblem(message)) {
      const waits = (build.waits ?? 0) + 1;
      const delay = Math.min(
        BUILD_LIMITS.retryMaxMs,
        BUILD_LIMITS.retryBaseMs * 2 ** Math.min(waits - 1, 6),
      );
      if (waits === BUILD_LIMITS.waitsBeforeAlert) {
        backend.alert?.(`Site build ${build.id} keeps waiting: ${message}`);
      }
      build = {
        ...build,
        waits,
        retryAt: iso(now(backend) + delay),
        activity:
          waits === 1
            ? [
                ...build.activity,
                `AnUIme's AI provider asked to slow down (${message.replace(/\.$/u, "")}). The build waits and continues by itself; nothing is lost.`,
              ].slice(-12)
            : build.activity,
      };
    } else if (isSetupProblem(message) || /sandbox|VERCEL_/iu.test(message)) {
      if (current.status !== "paused") backend.alert?.(`Site build ${build.id} paused: ${message}`);
      build = { ...build, status: "paused", error: `${PAUSE}${message.slice(0, 300)}` };
    } else {
      build = {
        ...build,
        status: "failed",
        error: message.slice(0, 500),
        activity: [...build.activity, `Stopped: ${message.slice(0, 300)}`],
      };
    }
  }
  if (build.status === "delivered" || build.status === "failed") {
    build = { ...build, charged: await settle(backend, build) };
    if (build.status === "delivered") {
      await backend.recordEvent(owner, "site.delivered", build.url ?? "");
    }
  }
  build = { ...build, leaseUntil: undefined };
  await host.saveBuild(build);
  return build;
}
