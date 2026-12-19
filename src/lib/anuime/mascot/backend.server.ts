import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { createClient } from "@supabase/supabase-js";

import { REFERENCE_SHEETS } from "../../../../packages/mcp/src/mascot-catalog";
import {
  finishCutout,
  frameCutout,
  inspectScene,
  type RgbaImage,
} from "../../../../packages/mcp/src/mascot-cutout";
import type { MascotPlan, ScanPage } from "../../../../packages/mcp/src/mascot-plan";
import type {
  FinishedImage,
  JobSlot,
  MascotBackend,
  MascotJob,
  ReferenceSheet,
} from "../../../../packages/mcp/src/mascot-service";
import type { SitePlan } from "../../../../packages/mcp/src/site-plan";
import { resolveCredential } from "../../../account/store.server";
import { mascotCheckoutUrl } from "../../../shop/shop.server";
import { agentTurnWith, siteHost } from "./site-host.server";

const env = process.env;
const origin = env.SHOP_ORIGIN || "https://anuime.com";

function need(name: string) {
  const value = env[name];
  if (!value) throw new Error("Missing " + name);
  return value;
}

function database() {
  return createClient(need("VITE_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type SlotRow = {
  job: string;
  slot: string;
  status: JobSlot["status"];
  attempts: number;
  regenerations: number;
  claimed_at: string | null;
  result: JobSlot["result"] | null;
  failures: string[] | null;
};

const toSlot = (row: SlotRow): JobSlot => ({
  jobId: row.job,
  slotId: row.slot,
  status: row.status,
  attempts: row.attempts,
  regenerations: row.regenerations,
  ...(row.claimed_at ? { claimedAt: row.claimed_at } : {}),
  ...(row.result ? { result: row.result } : {}),
  ...(row.failures ? { failures: row.failures } : {}),
});

const toJob = (row: {
  id: string;
  owner: string;
  plan: string;
  status: MascotJob["status"];
  created: string;
}): MascotJob => ({
  id: row.id,
  owner: row.owner,
  planId: row.plan,
  status: row.status,
  createdAt: row.created,
});

// ---- Image gateway -------------------------------------------------------
// The Neon AI Gateway speaks the OpenAI chat-completions shape. The token is
// read here and nowhere else: it never appears in a tool result or a log line.

type Provider = {
  baseUrl: string;
  token: string;
  imageModel: string;
  /** AnUIme's agent: plans sites and inspects every image. */
  agentModel: string;
  checkModel: string;
};

const AGENT_MODEL = "claude-sonnet-5-5";

function providers(): Provider[] {
  const primaryModel = env.MASCOT_IMAGE_MODEL || "gemini-nano-banana-2-1";
  const list: Provider[] = [
    {
      baseUrl: need("NEON_AI_GATEWAY_BASE_URL"),
      token: need("NEON_AI_GATEWAY_TOKEN"),
      imageModel: primaryModel,
      agentModel: env.MASCOT_AGENT_MODEL || AGENT_MODEL,
      checkModel: env.MASCOT_CHECK_MODEL || env.MASCOT_AGENT_MODEL || AGENT_MODEL,
    },
  ];
  // Same request shape, another OpenAI-compatible host (OpenRouter, Vercel AI Gateway).
  if (
    env.MASCOT_FALLBACK_BASE_URL &&
    env.MASCOT_FALLBACK_TOKEN &&
    env.MASCOT_FALLBACK_IMAGE_MODEL
  ) {
    list.push({
      baseUrl: env.MASCOT_FALLBACK_BASE_URL,
      token: env.MASCOT_FALLBACK_TOKEN,
      imageModel: env.MASCOT_FALLBACK_IMAGE_MODEL,
      agentModel: env.MASCOT_FALLBACK_AGENT_MODEL || AGENT_MODEL,
      checkModel: env.MASCOT_FALLBACK_CHECK_MODEL || env.MASCOT_FALLBACK_AGENT_MODEL || AGENT_MODEL,
    });
  }
  return list;
}

const dataUrl = (mimeType: string, data: Uint8Array) =>
  `data:${mimeType};base64,${Buffer.from(data).toString("base64")}`;

type ChatPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

async function chat(provider: Provider, model: string, content: ChatPart[]): Promise<unknown> {
  const response = await fetch(`${provider.baseUrl.replace(/\/+$/u, "")}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${provider.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content }] }),
    signal: AbortSignal.timeout(170_000),
  });
  if (!response.ok) throw new Error(`Image gateway answered ${response.status}.`);
  return response.json();
}

async function withProviders<T>(work: (provider: Provider) => Promise<T>): Promise<T> {
  let failure: unknown;
  for (const provider of providers()) {
    try {
      return await work(provider);
    } catch (error) {
      failure = error;
    }
  }
  throw failure instanceof Error ? failure : new Error("Image gateway unavailable.");
}

type ChatMessage = {
  content?: string | { type?: string; text?: string; image_url?: { url?: string } }[] | null;
  images?: { image_url?: { url?: string } }[];
};

function firstMessage(payload: unknown): ChatMessage | undefined {
  return (payload as { choices?: { message?: ChatMessage }[] }).choices?.[0]?.message;
}

function messageText(message: ChatMessage | undefined): string {
  if (typeof message?.content === "string") return message.content;
  return (message?.content ?? []).map((part) => part.text ?? "").join("");
}

/**
 * How a gateway hands back image output is not standardised. Accept the
 * shapes in use: message.images[], image_url content parts, a data URL or
 * https link inside text, and the images-API style data[0].b64_json.
 */
async function imageFromPayload(payload: unknown): Promise<Uint8Array> {
  const message = firstMessage(payload);
  const candidates = [
    ...(message?.images ?? []).map((image) => image.image_url?.url),
    ...(Array.isArray(message?.content) ? message.content.map((part) => part.image_url?.url) : []),
    messageText(message).match(/data:image\/[\w.+-]+;base64,[\w+/=]+/u)?.[0],
    messageText(message).match(/https:\/\/[^\s)"']+/u)?.[0],
  ].filter((value): value is string => !!value);
  const b64 = (payload as { data?: { b64_json?: string }[] }).data?.[0]?.b64_json;
  if (b64) return Buffer.from(b64, "base64");
  const first = candidates[0];
  if (!first) throw new Error("The image model returned no image.");
  if (first.startsWith("data:")) return Buffer.from(first.slice(first.indexOf(",") + 1), "base64");
  const download = await fetch(first, { signal: AbortSignal.timeout(60_000) });
  if (!download.ok) throw new Error("The generated image could not be downloaded.");
  return new Uint8Array(await download.arrayBuffer());
}

// ---- Reference pack ------------------------------------------------------
// pack.json lists the 8 locked sheets and carries the approval flag. Until a
// pack says approved: true, generation for that character stays closed.

type PackManifest = { approved?: boolean; sheets?: Record<string, string> };
const packCache = new Map<string, { at: number; sheets: ReferenceSheet[] | undefined }>();

async function loadPack(character: string): Promise<ReferenceSheet[] | undefined> {
  const cached = packCache.get(character);
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.sheets;
  const base = `${(env.MASCOT_PACK_BASE_URL || `${origin}/mascot/reference`).replace(/\/+$/u, "")}/${character}`;
  let sheets: ReferenceSheet[] | undefined;
  try {
    const response = await fetch(`${base}/pack.json`, { signal: AbortSignal.timeout(15_000) });
    const manifest = response.ok ? ((await response.json()) as PackManifest) : undefined;
    if (manifest?.approved === true) {
      const loaded = await Promise.all(
        REFERENCE_SHEETS.map(async (sheet) => {
          const file = manifest.sheets?.[sheet.id] ?? sheet.file;
          const image = await fetch(`${base}/${file}`, { signal: AbortSignal.timeout(30_000) });
          if (!image.ok) throw new Error(`Missing sheet ${sheet.id}`);
          return {
            id: sheet.id,
            mimeType: image.headers.get("content-type")?.split(";")[0] || "image/png",
            data: new Uint8Array(await image.arrayBuffer()),
          };
        }),
      );
      sheets = loaded;
    }
  } catch {
    sheets = undefined;
  }
  packCache.set(character, { at: Date.now(), sheets });
  return sheets;
}

// ---- Live URL scan -------------------------------------------------------
// Only the exact public pages the agent lists are read. Private and local
// addresses are refused, redirects are not followed, and the body is capped.

function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();
    return (
      lower === "::1" ||
      lower === "::" ||
      /^f[cd]/u.test(lower) ||
      /^fe[89ab]/u.test(lower) ||
      lower.startsWith("::ffff:")
    );
  }
  const [a = 0, b = 0] = address.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

const stripTags = (html: string) =>
  html
    .replace(/<[^>]+>/gu, " ")
    .replace(/&[a-z#\d]+;/giu, " ")
    .replace(/\s+/gu, " ")
    .trim();

async function fetchPage(input: string): Promise<ScanPage> {
  const url = new URL(input);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    (url.port && url.port !== "443")
  ) {
    throw new Error("Only public https pages can be read.");
  }
  if (
    isIP(url.hostname) ||
    /(?:^|\.)(?:localhost|local|internal|lan|home|test)$/iu.test(url.hostname)
  ) {
    throw new Error("This host is not a public website.");
  }
  const addresses = await lookup(url.hostname, { all: true });
  if (addresses.length === 0 || addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error("This host is not a public website.");
  }
  const response = await fetch(url, {
    redirect: "manual",
    headers: { "user-agent": "AnUIme-MakeMascot/1.0", accept: "text/html" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`The page answered ${response.status}.`);
  if (!/text\/html/iu.test(response.headers.get("content-type") ?? "")) {
    throw new Error("The page is not HTML.");
  }
  const html = (await response.text())
    .slice(0, 500_000)
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/giu, " ");
  const title = stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/iu)?.[1] ?? "");
  const description =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/iu)?.[1] ?? "";
  // Each heading starts a section; the text up to the next heading is its copy.
  const sections = html
    .split(/(?=<h[1-3][\s>])/iu)
    .slice(1, 31)
    .map((chunk) => {
      const heading = stripTags(chunk.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/iu)?.[1] ?? "");
      return { name: heading.slice(0, 120), copy: stripTags(chunk).slice(0, 400) };
    })
    .filter((section) => section.name);
  return {
    route: url.pathname || "/",
    purpose: `${title} ${description}`.trim().slice(0, 300),
    sections,
  };
}

// ---- Storage -------------------------------------------------------------

async function storeImage(path: string, png: Uint8Array) {
  const token = need("BLOB_READ_WRITE_TOKEN");
  // Loaded on first use: @vercel/blob pulls in CommonJS-only helpers that break the Vite dev
  // server's SSR runner when imported at the top of every server route.
  const { put } = await import("@vercel/blob");
  const { default: sharp } = await import("sharp");
  const body = Buffer.from(png);
  // Both formats are always delivered. A WebP failure is a server problem: the slot is
  // retried, never delivered as PNG only.
  const webp = await sharp(body).webp({ quality: 88, alphaQuality: 100, effort: 5 }).toBuffer();
  const [stored, storedWebp] = await Promise.all([
    put(`${path}.png`, body, {
      access: "public",
      addRandomSuffix: true,
      contentType: "image/png",
      token,
    }),
    put(`${path}.webp`, webp, {
      access: "public",
      addRandomSuffix: true,
      contentType: "image/webp",
      token,
    }),
  ]);
  return { pngUrl: stored.url, webpUrl: storedWebp.url };
}

// ---- Pixel repair --------------------------------------------------------

const INSPECT_BACKDROP = "#1F2937";

async function finishImage(
  image: Uint8Array,
  {
    transparent,
    aspectRatio,
    sizePx,
  }: { transparent: boolean; aspectRatio?: string; sizePx?: number },
) {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(Buffer.from(image))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let pixels: RgbaImage = { data: new Uint8Array(data), width: info.width, height: info.height };
  const report = transparent ? finishCutout(pixels) : inspectScene(pixels);
  // A clean cut-out is framed by AnUIme (trim, then pad to the slot's ratio), not by the model.
  if (transparent && aspectRatio && report.issues.length === 0)
    pixels = frameCutout(pixels, aspectRatio);
  const raw = { raw: { width: pixels.width, height: pixels.height, channels: 4 as const } };
  // Deliver at least the width the slot asked for (the model often draws smaller).
  const widen =
    sizePx && pixels.width < sizePx
      ? { width: Math.min(sizePx, pixels.width * 2), kernel: "lanczos3" as const }
      : undefined;
  const encoded = sharp(Buffer.from(pixels.data), raw);
  const sized = widen ? encoded.resize(widen) : encoded;
  const png = transparent
    ? await sized.png({ compressionLevel: 9 }).toBuffer()
    : await sized.removeAlpha().png({ compressionLevel: 9 }).toBuffer();
  // The inspector sees the cut-out on flat dark slate, where a white box, halo or speck shows.
  const preview = await sharp(png)
    .flatten({ background: INSPECT_BACKDROP })
    .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  return {
    png: new Uint8Array(png),
    preview: new Uint8Array(preview),
    issues: report.issues,
    repairs: report.repairs,
  } satisfies FinishedImage;
}

/** A free preview: 384 px, on a light backdrop, watermarked, WebP. Never deliverable. */
async function storePreview(path: string, png: Uint8Array) {
  const token = need("BLOB_READ_WRITE_TOKEN");
  const { put } = await import("@vercel/blob");
  const { default: sharp } = await import("sharp");
  const small = await sharp(Buffer.from(png))
    .flatten({ background: "#F3F4F6" })
    .resize({ width: 384, height: 384, fit: "inside" })
    .toBuffer({ resolveWithObject: true });
  const { width, height } = small.info;
  const mark = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<g fill="#111827" fill-opacity="0.22" font-family="sans-serif" font-weight="700" font-size="30" text-anchor="middle">` +
      `<text x="${width / 2}" y="${height / 2}" transform="rotate(-28 ${width / 2} ${height / 2})">PREVIEW · ANUIME</text>` +
      `<text x="${width / 2}" y="${height / 2 - 110}" transform="rotate(-28 ${width / 2} ${height / 2 - 110})">PREVIEW</text>` +
      `<text x="${width / 2}" y="${height / 2 + 110}" transform="rotate(-28 ${width / 2} ${height / 2 + 110})">PREVIEW</text>` +
      `</g></svg>`,
  );
  const webp = await sharp(small.data)
    .composite([{ input: mark }])
    .webp({ quality: 60 })
    .toBuffer();
  const stored = await put(`${path}.webp`, webp, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/webp",
    token,
  });
  return { url: stored.url };
}

const REQUIRED_SETTINGS = [
  "NEON_AI_GATEWAY_BASE_URL",
  "NEON_AI_GATEWAY_TOKEN",
  "BLOB_READ_WRITE_TOKEN",
  "VITE_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

let imageLibraryOk = false;

/**
 * Whether sharp (and its native binary) loads in this function. Checked before a job
 * starts and on each poll, so a broken deployment pauses a job instead of using up its
 * tries. A success is remembered for the life of the instance.
 */
async function imageLibraryProblem(): Promise<string | undefined> {
  if (imageLibraryOk) return undefined;
  try {
    const { default: sharp } = await import("sharp");
    await sharp({ create: { width: 1, height: 1, channels: 4, background: "#0000" } })
      .png()
      .toBuffer();
    imageLibraryOk = true;
    return undefined;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return message.split("\n")[0]?.slice(0, 160) ?? "failed to load";
  }
}

type VercelContext = { get?: () => { waitUntil?: (work: Promise<unknown>) => void } | undefined };

export function createMascotBackend(): MascotBackend {
  const db = () => database();
  return {
    async ownerForKey(apiKey) {
      return (await resolveCredential(apiKey))?.owner;
    },
    async recordEvent(owner, action, detail) {
      await db().from("shop_audit").insert({ actor: owner, action, detail }).throwOnError();
    },
    async countEvents(owner, actions, sinceIso) {
      const { count } = await db()
        .from("shop_audit")
        .select("*", { count: "exact", head: true })
        .eq("actor", owner)
        .in("action", [...actions])
        .gte("created", sinceIso)
        .throwOnError();
      return count ?? 0;
    },

    async savePlan(plan) {
      await db()
        .from("mascot_plans")
        .upsert({ id: plan.id, owner: plan.owner, status: plan.status, plan })
        .throwOnError();
    },
    async saveSitePlan(plan) {
      await db()
        .from("site_plans")
        .upsert({ id: plan.id, owner: plan.owner, status: plan.status, plan })
        .throwOnError();
    },
    async getSitePlan(owner, planId) {
      const { data } = await db()
        .from("site_plans")
        .select("plan")
        .eq("id", planId)
        .eq("owner", owner)
        .maybeSingle()
        .throwOnError();
      return data?.plan as SitePlan | undefined;
    },
    async getPlan(owner, planId) {
      const { data } = await db()
        .from("mascot_plans")
        .select("plan")
        .eq("id", planId)
        .eq("owner", owner)
        .maybeSingle()
        .throwOnError();
      return data?.plan as MascotPlan | undefined;
    },

    async balance(owner) {
      const { data } = await db()
        .from("mascot_balances")
        .select("credits")
        .eq("owner", owner)
        .maybeSingle()
        .throwOnError();
      return (data?.credits as number | undefined) ?? 0;
    },
    async addLedgerEntry(owner, entryId, credits, reason) {
      await db()
        .from("mascot_ledger")
        .upsert(
          { id: entryId, owner, credits, reason },
          { onConflict: "id", ignoreDuplicates: true },
        )
        .throwOnError();
    },
    checkoutUrl: (owner, sku, options) => mascotCheckoutUrl(owner, sku, options),
    async exclusiveVariant(owner, character) {
      const { data } = await db()
        .from("mascot_exclusives")
        .select("status,note")
        .eq("owner", owner)
        .eq("character", character)
        .maybeSingle()
        .throwOnError();
      if (!data) return undefined;
      return {
        status: data.status as "pending_review" | "approved",
        ...(data.note ? { note: data.note as string } : {}),
      };
    },

    async createJob(job, slotIds) {
      const client = db();
      await client
        .from("mascot_jobs")
        .insert({ id: job.id, owner: job.owner, plan: job.planId, status: job.status })
        .throwOnError();
      await client
        .from("mascot_job_slots")
        .insert(slotIds.map((slot) => ({ job: job.id, slot, owner: job.owner })))
        .throwOnError();
    },
    async getJob(owner, jobId) {
      const { data } = await db()
        .from("mascot_jobs")
        .select("*")
        .eq("id", jobId)
        .eq("owner", owner)
        .maybeSingle()
        .throwOnError();
      return data ? toJob(data) : undefined;
    },
    async runningJob(owner) {
      const { data } = await db()
        .from("mascot_jobs")
        .select("*")
        .eq("owner", owner)
        .eq("status", "running")
        .maybeSingle()
        .throwOnError();
      return data ? toJob(data) : undefined;
    },
    async setJobStatus(jobId, status) {
      await db().from("mascot_jobs").update({ status }).eq("id", jobId).throwOnError();
    },
    async listSlots(jobId) {
      const { data } = await db()
        .from("mascot_job_slots")
        .select("*")
        .eq("job", jobId)
        .throwOnError();
      return (data as SlotRow[]).map(toSlot);
    },
    async claimSlot(jobId, staleBeforeIso, nowIso) {
      const client = db();
      const { data } = await client
        .from("mascot_job_slots")
        .select("*")
        .eq("job", jobId)
        .or(`status.eq.pending,and(status.eq.working,claimed_at.lt.${staleBeforeIso})`)
        .order("slot")
        .limit(1)
        .throwOnError();
      const candidate = (data as SlotRow[])[0];
      if (!candidate) return undefined;
      // The update only lands if no other request claimed the row in between.
      const claim = client
        .from("mascot_job_slots")
        .update({ status: "working", claimed_at: nowIso })
        .eq("job", jobId)
        .eq("slot", candidate.slot)
        .eq("status", candidate.status)
        .eq("attempts", candidate.attempts);
      const { data: won } = await (
        candidate.claimed_at
          ? claim.eq("claimed_at", candidate.claimed_at)
          : claim.is("claimed_at", null)
      )
        .select("*")
        .throwOnError();
      return (won as SlotRow[])[0] ? toSlot((won as SlotRow[])[0]) : undefined;
    },
    async saveSlot(slot) {
      await db()
        .from("mascot_job_slots")
        .update({
          status: slot.status,
          attempts: slot.attempts,
          regenerations: slot.regenerations,
          result: slot.result ?? null,
          failures: slot.failures ?? null,
        })
        .eq("job", slot.jobId)
        .eq("slot", slot.slotId)
        .throwOnError();
    },
    async slotsClaimedSince(owner, sinceIso) {
      const query = db()
        .from("mascot_job_slots")
        .select("*", { count: "exact", head: true })
        .gte("claimed_at", sinceIso);
      const { count } = await (owner ? query.eq("owner", owner) : query).throwOnError();
      return count ?? 0;
    },

    referencePack: loadPack,
    generateImage: ({ prompt, sheets }) =>
      withProviders(async (provider) =>
        imageFromPayload(
          await chat(provider, provider.imageModel, [
            { type: "text", text: prompt },
            ...sheets.map((sheet) => ({
              type: "image_url" as const,
              image_url: { url: dataUrl(sheet.mimeType, sheet.data) },
            })),
          ]),
        ),
      ),
    checkImage: ({ prompt, image, sheets }) =>
      withProviders(async (provider) =>
        messageText(
          firstMessage(
            await chat(provider, provider.checkModel, [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: dataUrl("image/png", image) } },
              ...sheets.map((sheet) => ({
                type: "image_url" as const,
                image_url: { url: dataUrl(sheet.mimeType, sheet.data) },
              })),
            ]),
          ),
        ),
      ),
    storeImage,
    finishImage,
    storePreview,
    askAgent: (prompt) =>
      withProviders(async (provider) =>
        messageText(
          firstMessage(await chat(provider, provider.agentModel, [{ type: "text", text: prompt }])),
        ),
      ),
    missingSettings: async () => {
      const missing: string[] = REQUIRED_SETTINGS.filter((name) => !env[name]);
      const imageLibrary = await imageLibraryProblem();
      if (imageLibrary) missing.push(`the sharp image library (${imageLibrary})`);
      return missing;
    },
    fetchPage,
    siteBuilds: siteHost(
      db,
      (messages, tools) => withProviders((provider) => agentTurnWith(provider, messages, tools)),
      () => ["NEON_AI_GATEWAY_BASE_URL", "NEON_AI_GATEWAY_TOKEN"].filter((name) => !env[name]),
    ),
    dailyImageCap: Number(env.MASCOT_DAILY_IMAGE_CAP) || 300,
    alert(message) {
      console.warn("Make Mascot:", message);
      if (!env.RESEND_API_KEY || !env.SHOP_CONTACT || !env.SHOP_FROM) return;
      void fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.SHOP_FROM,
          to: env.SHOP_CONTACT,
          subject: "Make Mascot spend alert",
          text: message,
        }),
      }).catch(() => undefined);
    },
    background(work) {
      const context = (globalThis as Record<symbol, VercelContext | undefined>)[
        Symbol.for("@vercel/request-context")
      ];
      context?.get?.()?.waitUntil?.(work);
    },
  };
}
