import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";

import { MascotError } from "./mascot-plan.js";
import { authenticate } from "./mascot-service.js";
import { ApiKey, bearer, configuredMascotBackend, guarded, PageSchema } from "./mascot-tools.js";
import { CharacterIdSchema } from "./schema.js";
import { pollSiteBuild, startSiteBuild } from "./site-build-service.js";
import { SECTION_KINDS, SITE_LIMITS } from "./site-plan.js";
import { editSitePlan, planSite } from "./site-service.js";

const Kind = z.enum(SECTION_KINDS);

const BusinessSchema = z.object({
  name: z.string().max(80).optional(),
  description: z
    .string()
    .max(600)
    .optional()
    .describe("What the business does, for whom, and where."),
  audience: z.string().max(200).optional(),
  services: z.array(z.string().max(120)).max(20).optional(),
  location: z.string().max(160).optional(),
  contact: z
    .string()
    .max(300)
    .optional()
    .describe("Phone, email, address or opening hours to show on the site."),
  pagesWanted: z.array(z.string().max(60)).max(SITE_LIMITS.maxPages).optional(),
  tone: z.string().max(160).optional(),
});

const EditsSchema = z.object({
  removePages: z.array(z.string().max(200)).max(20).optional(),
  addPages: z
    .array(
      z.object({
        route: z.string().max(200),
        title: z.string().max(60).optional(),
        purpose: z.string().max(200).optional(),
        sections: z.array(Kind).max(SITE_LIMITS.maxSectionsPerPage).optional(),
      }),
    )
    .max(10)
    .optional(),
  removeSections: z
    .array(z.object({ route: z.string().max(200), heading: z.string().max(80) }))
    .max(40)
    .optional(),
  addSections: z
    .array(
      z.object({
        route: z.string().max(200),
        kind: Kind,
        heading: z.string().max(80).optional(),
        outline: z.string().max(300).optional(),
      }),
    )
    .max(40)
    .optional(),
  repo: z
    .string()
    .max(200)
    .nullable()
    .optional()
    .describe("Set owner/name to also get the code as a pull request in that repo; null to stop."),
});

export function registerSiteTools(server: McpServer): void {
  server.registerTool(
    "anuime_build_site",
    {
      title: "Site builder: plan a whole website",
      description:
        "Hand a whole website to AnUIme's own agent (the AnUIme Studio agent), styled as Kira's, Mochi's or Atlas's world and built from AnUIme's tested section blocks with business-themed mascot images. Send mode 'existing' with the site's public URLs (only those pages are read, nothing is crawled), or mode 'new' with business details. Returns the site plan (pages, sections, the block that builds each, mascot image spots) and a price estimate in credits: a low and high range and the most it will ever charge, plus the balance and packs to buy if short. Delivery is always a site hosted by AnUIme; add repo (owner/name) to also get the code as a pull request. Send planId with edits to change pages or sections, or planId alone to see a plan again. Planning is free: needs an AnUIme account and spends no credits. When the customer approves, send planId with approve: true: AnUIme holds the estimate's top, its own agent builds the site in an isolated sandbox, Make Mascot makes the images, AnUIme checks everything and hosts it on <name>.sites.anuime.com. Then poll with buildId (each poll answers at once); each result has an `agent` block saying what AnUIme's agent is doing. Rate limits and other temporary problems make the build wait and continue by itself. Only a delivered site is charged, for what was used; a failed build costs nothing and can be resumed with buildId and resume: true.",
      inputSchema: {
        apiKey: ApiKey,
        planId: z.string().uuid().optional().describe("A plan to show again, edit or approve."),
        approve: z
          .boolean()
          .optional()
          .describe("With planId: the customer approved the plan and estimate. Starts the build."),
        buildId: z.string().uuid().optional().describe("A build to poll."),
        approveMore: z
          .boolean()
          .optional()
          .describe(
            "With buildId: the customer approved more credits for a build that hit its limit.",
          ),
        resume: z
          .boolean()
          .optional()
          .describe(
            "With buildId: continue a failed build from where it stopped. A failed build is never charged; resuming takes a new hold.",
          ),
        edits: EditsSchema.optional(),
        mode: z.enum(["existing", "new"]).optional().describe("Required for a new plan."),
        character: CharacterIdSchema.optional().describe("Required for a new plan."),
        url: z.string().url().max(500).optional().describe("Existing site's home page."),
        urls: z
          .array(z.string().url().max(500))
          .max(SITE_LIMITS.maxUrls)
          .optional()
          .describe("Other public pages of the existing site to read."),
        pages: z
          .array(PageSchema)
          .max(SITE_LIMITS.maxPages)
          .optional()
          .describe("The site's pages from the codebase, if you have them."),
        business: BusinessSchema.optional(),
        brandColour: z.string().max(9).optional().describe("Main brand colour as hex."),
        repo: z
          .string()
          .max(200)
          .optional()
          .describe("Optional GitHub repo (owner/name) to receive the code as a pull request."),
      },
      annotations: { readOnlyHint: false, idempotentHint: false, openWorldHint: true },
    },
    async (
      { apiKey, planId, edits, mode, character, approve, buildId, approveMore, resume, ...input },
      extra,
    ) =>
      guarded(async () => {
        const { backend, owner } = await authenticate(
          configuredMascotBackend(),
          apiKey ?? bearer(extra),
        );
        if (buildId) return pollSiteBuild(backend, owner, { buildId, approveMore, resume });
        if (planId && approve) {
          if (edits) {
            throw new MascotError(
              "invalid",
              "Send edits first, show the new estimate, then approve.",
            );
          }
          return startSiteBuild(backend, owner, { planId });
        }
        if (planId) return editSitePlan(backend, owner, { planId, edits });
        if (!mode || !character) {
          throw new MascotError(
            "invalid",
            "Send mode and character to plan a site, or planId to see or edit one.",
          );
        }
        return planSite(backend, owner, { mode, character, ...input });
      }),
  );
}
