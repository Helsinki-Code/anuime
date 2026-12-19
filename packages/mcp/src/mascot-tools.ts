import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";

import { MOODS, POSES, SLOT_KINDS, type SlotKind } from "./mascot-catalog.js";
import { MOTION_FORMATS } from "./mascot-motion.js";
import { MascotError } from "./mascot-plan.js";
import {
  authenticate,
  generateMascot,
  previewHero,
  type MascotBackend,
  motionPlan,
  quotePlan,
  scanSite,
} from "./mascot-service.js";
import { CharacterIdSchema } from "./schema.js";

let configuredBackend: MascotBackend | undefined;

/** The hosted site wires accounts, credits, the image gateway and storage in here. */
export function configureMascotBackend(backend: MascotBackend | undefined): void {
  configuredBackend = backend;
}

/** The backend the site builder shares with Make Mascot (accounts, credits, agent). */
export function configuredMascotBackend(): MascotBackend | undefined {
  return configuredBackend;
}

export const ApiKey = z
  .string()
  .min(1)
  .max(200)
  .optional()
  .describe(
    "AnUIme API key from https://anuime.com/account/keys. Leave it out when you are signed in through https://anuime.com/mcp/account or send the key as an Authorization: Bearer header.",
  );

const SectionSchema = z.object({
  name: z.string().min(1).max(120).describe("Section name, for example hero, pricing, empty list."),
  copy: z.string().max(2000).optional().describe("The section's visible text."),
});
export const PageSchema = z.object({
  route: z.string().min(1).max(200).describe("Route, for example / or /pricing."),
  purpose: z.string().max(300).optional().describe("What the page is for."),
  sections: z.array(SectionSchema).max(30).optional(),
});

export type Extra = { requestInfo?: { headers?: Record<string, string | string[] | undefined> } };

export function bearer(extra: Extra): string | undefined {
  const header = extra.requestInfo?.headers?.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  return value?.match(/^Bearer\s+(.+)$/iu)?.[1];
}

function result<T extends object>(value: T) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
    structuredContent: value,
  };
}

// Expected failures (no key, no credits, rate limits) are answers the agent
// should read and act on, so they come back as tool errors with their detail.
export async function guarded<T extends object>(work: () => Promise<T>) {
  try {
    return result(await work());
  } catch (error) {
    if (!(error instanceof MascotError)) {
      // Internal failures (database, gateway, missing configuration) are logged
      // by name only and never described to the caller.
      console.error("Make Mascot failed", error instanceof Error ? error.name : "Unknown");
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                error: "unavailable",
                message: "Make Mascot is temporarily unavailable. Try again later.",
              },
              null,
              2,
            ),
          },
        ],
      };
    }
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            { error: error.code, message: error.message, ...error.detail },
            null,
            2,
          ),
        },
      ],
    };
  }
}

const ThemeSchema = z.object({
  outfit: z.string().max(200).optional(),
  props: z.array(z.string().max(80)).max(4).optional(),
  setting: z.string().max(200).optional(),
  activities: z
    .object(
      Object.fromEntries(
        SLOT_KINDS.map((kind) => [kind, z.string().max(200).optional()]),
      ) as Record<SlotKind, z.ZodOptional<z.ZodString>>,
    )
    .partial()
    .optional(),
});

export function registerMascotTools(server: McpServer): void {
  server.registerTool(
    "anuime_scan_site",
    {
      title: "Make Mascot: scan a site",
      description:
        "Plan where Kira, Mochi or Atlas belongs on a customer's site as its mascot. Send what you already have from the codebase (routes, page purposes, section outline and copy), or a short brief for a new site, or up to 5 public URLs to read. AnUIme's own agent reads what you send, works out the business and picks the spots. Send `business` too if you know it: AnUIme works out a work outfit, props, setting and a fitting activity per slot for that business (a plumbing site gets the character in plumber's workwear fixing pipes), while face, hair, eyes and signature marks stay locked. Returns a mascot plan with the theme and one slot per useful spot (pose, mood, activity, size, aspect ratio, reason), the slot count and a price quote. Needs an AnUIme account API key; spends no credits and generates nothing.",
      inputSchema: {
        apiKey: ApiKey,
        character: CharacterIdSchema,
        siteName: z.string().max(80).optional(),
        pages: z.array(PageSchema).max(60).optional(),
        urls: z
          .array(z.string().url().max(500))
          .max(5)
          .optional()
          .describe(
            "Public https pages to read. Only these exact pages are fetched; nothing is crawled.",
          ),
        brief: z.string().max(2000).optional().describe("For a site that does not exist yet."),
        brandColours: z
          .array(z.string().max(9))
          .max(5)
          .optional()
          .describe("Brand colours as hex, for example #0ea5e9."),
        business: z
          .string()
          .max(300)
          .optional()
          .describe(
            "What the business does, in one line, for example 'Emergency plumbing and drain repair in Austin'. The character is dressed for it and every image shows them doing that work. Always send it.",
          ),
        theme: ThemeSchema.optional().describe(
          "Optional. Replace any part of the theme AnUIme derives from the business: the work outfit, up to 4 props, the setting, or the activity per slot kind. Use it when you know the business better than one line says.",
        ),
      },
      annotations: { readOnlyHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ apiKey, ...input }, extra) =>
      guarded(async () => {
        const { backend, owner } = await authenticate(configuredBackend, apiKey ?? bearer(extra));
        return scanSite(backend, owner, input);
      }),
  );

  server.registerTool(
    "anuime_quote",
    {
      title: "Make Mascot: quote a plan",
      description:
        "Approve a mascot plan and get its final price. Optionally remove slots, add slots (from the fixed kind, pose and mood lists) or ask for an exclusive variant. Returns credits needed, the current balance and a Stripe checkout link when the balance is short. Needs an API key; spends no credits.",
      inputSchema: {
        apiKey: ApiKey,
        planId: z.string().uuid(),
        removeSlotIds: z.array(z.string().max(20)).max(40).optional(),
        addSlots: z
          .array(
            z.object({
              kind: z.enum(SLOT_KINDS),
              route: z.string().max(200).optional(),
              section: z.string().max(80).optional(),
              pose: z.enum(POSES).optional(),
              mood: z.enum(MOODS).optional(),
              note: z
                .string()
                .max(160)
                .optional()
                .describe("Optional styling note. Filtered; cannot change the character."),
              activity: z
                .string()
                .max(200)
                .optional()
                .describe("What the character is doing in this image, for this business."),
            }),
          )
          .max(40)
          .optional(),
        slotActivities: z
          .array(z.object({ slotId: z.string().max(20), activity: z.string().max(200) }))
          .max(40)
          .optional()
          .describe(
            "Change what the character is doing in planned slots, for example a plumber fixing a leak under a sink. Filtered; cannot change the character.",
          ),
        theme: ThemeSchema.optional().describe(
          "Edit the business theme the customer sees: work outfit, up to 4 props, setting, or the activity per slot kind. Slots that followed the old theme follow the new one. Filtered; must suit the character.",
        ),
        exclusiveVariant: z
          .boolean()
          .optional()
          .describe("A customer-only outfit or colourway, sold once and reviewed by AnUIme."),
      },
      annotations: { readOnlyHint: false, idempotentHint: true },
    },
    async ({ apiKey, ...input }, extra) =>
      guarded(async () => {
        const { backend, owner } = await authenticate(configuredBackend, apiKey ?? bearer(extra));
        return quotePlan(backend, owner, input);
      }),
  );

  server.registerTool(
    "anuime_preview_hero",
    {
      title: "Make Mascot: free hero preview",
      description:
        "Make a free, low-resolution, watermarked preview of the hero image (or another slot) so the customer can judge the outfit, props, setting and activity before any credits are spent. Takes up to a minute. Not for delivery. 3 per plan, 10 a day per account. Needs an API key; spends no credits.",
      inputSchema: {
        apiKey: ApiKey,
        planId: z.string().uuid(),
        slotId: z.string().max(20).optional().describe("Defaults to the hero slot."),
      },
      annotations: { readOnlyHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ apiKey, ...input }, extra) =>
      guarded(async () => {
        const { backend, owner } = await authenticate(configuredBackend, apiKey ?? bearer(extra));
        return previewHero(backend, owner, input);
      }),
  );

  server.registerTool(
    "anuime_generate_mascot",
    {
      title: "Make Mascot: generate images",
      description:
        "Start generating an approved plan (send planId) or poll a running job (send jobId, or the planId again). Starting returns a job id at once. AnUIme's own pipeline finishes every image: it is drawn from the character's locked reference pack, repaired pixel by pixel (real transparency for cut-outs, no painted checkerboard, no stray specks, no halo), then inspected by AnUIme's agent for identity, outfit, activity and defects. Anything that fails is retried free; one credit is spent per delivered image. Delivered images need no further treatment. A separate agent inside AnUIme (the AnUIme Studio agent) does all of this work: do not generate, edit or check the images yourself. Each result has an `agent` block (state, now, activity per image, etaSeconds); relay it to the user while you poll about every 20 seconds. Returns per slot: WebP and PNG URLs, alt text written from the finished image, target component and placement. Send jobId with retryFailed: true to retry failed images free, or with regenerateSlotId to redo one delivered image for 1 credit.",
      inputSchema: {
        apiKey: ApiKey,
        planId: z.string().uuid().optional().describe("Approved plan to start."),
        jobId: z.string().uuid().optional().describe("Job to poll."),
        regenerateSlotId: z.string().max(20).optional(),
        retryFailed: z
          .boolean()
          .optional()
          .describe("With jobId: try every failed or flagged image again, free."),
      },
      annotations: { readOnlyHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ apiKey, ...input }, extra) =>
      guarded(async () => {
        const { backend, owner } = await authenticate(configuredBackend, apiKey ?? bearer(extra));
        return generateMascot(backend, owner, input);
      }),
  );

  server.registerTool(
    "anuime_motion_plan",
    {
      title: "Make Mascot: motion plan",
      description:
        "Return motion code tuned to the character: Kira fast 114° slashes, Mochi slow drifting pearls, Atlas linear blueprint lines and 76° beams. Code is CSS (with SVG where needed), Motion or GSAP, never video, and every move ships with a prefers-reduced-motion fallback and has passed anuime_review. Without full, returns the character's free preset moves. With full: true and a planId or site outline, returns code scoped to every section plus how each mascot image animates, for a flat number of credits.",
      inputSchema: {
        apiKey: ApiKey,
        character: CharacterIdSchema.optional(),
        planId: z.string().uuid().optional(),
        outline: z.array(PageSchema).max(60).optional(),
        format: z.enum(MOTION_FORMATS).optional().describe("Default css."),
        full: z.boolean().optional().describe("Full site plan. Spends credits once per plan."),
      },
      annotations: { readOnlyHint: false, idempotentHint: true },
    },
    async ({ apiKey, ...input }, extra) =>
      guarded(() => motionPlan(configuredBackend, apiKey ?? bearer(extra), input)),
  );
}
