/** /api/account: the signed-in dashboard's reads and the few writes it makes itself. */
import { CREDIT_PACKS, EXCLUSIVE_VARIANT } from "../../packages/mcp/src/mascot-catalog";
import { library, mail } from "../shop/shop.server";
import { database, MAX_KEYS, newApiKey } from "./store.server";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "private, no-store" } });

class Denied extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

type DB = ReturnType<typeof database>;

async function balance(db: DB, owner: string) {
  const { data } = await db
    .from("mascot_balances")
    .select("credits")
    .eq("owner", owner)
    .maybeSingle()
    .throwOnError();
  return (data?.credits as number | undefined) ?? 0;
}

async function ledger(db: DB, owner: string, limit: number) {
  const { data } = await db
    .from("mascot_ledger")
    .select("id,credits,reason,created")
    .eq("owner", owner)
    .order("created", { ascending: false })
    .limit(limit)
    .throwOnError();
  return data.map((row) => ({
    credits: row.credits as number,
    reason: row.reason as string,
    created: row.created as string,
    kind:
      (row.credits as number) > 0
        ? String(row.id).startsWith("stripe:")
          ? "bought"
          : "refund"
        : "spent",
  }));
}

async function plan(db: DB, owner: string) {
  const { data } = await db
    .from("shop_subscriptions")
    .select("sku,status,ends,canceling")
    .eq("owner", owner)
    .order("ends", { ascending: false })
    .throwOnError();
  const active = data.find(
    (s) => ["active", "past_due"].includes(s.status) && Date.parse(s.ends) > Date.now(),
  );
  return { active: active ?? null, all: data };
}

async function keys(db: DB, owner: string) {
  const { data } = await db
    .from("account_api_keys")
    .select("id,name,prefix,created,last_used")
    .eq("owner", owner)
    .is("revoked", null)
    .order("created", { ascending: false })
    .throwOnError();
  return data;
}

async function connections(db: DB, owner: string) {
  const { data } = await db
    .from("oauth_grants")
    .select("id,created,last_used,refresh_expires,oauth_clients(name)")
    .eq("owner", owner)
    .is("revoked", null)
    .gt("refresh_expires", new Date().toISOString())
    .order("created", { ascending: false })
    .throwOnError();
  return data.map((g) => {
    const client = g.oauth_clients as { name?: string } | { name?: string }[] | null;
    const name = Array.isArray(client) ? client[0]?.name : client?.name;
    return { id: g.id, app: name || "MCP client", created: g.created, last_used: g.last_used };
  });
}

type Slot = {
  slot: string;
  status: string;
  result: { pngUrl?: string; webpUrl?: string; alt?: string } | null;
};

async function mascots(db: DB, owner: string, limit: number) {
  const { data: plans } = await db
    .from("mascot_plans")
    .select("id,status,plan,created")
    .eq("owner", owner)
    .order("created", { ascending: false })
    .limit(limit)
    .throwOnError();
  const ids = plans.map((p) => p.id);
  const { data: jobs } = ids.length
    ? await db
        .from("mascot_jobs")
        .select("id,plan,status,created,mascot_job_slots(slot,status,result)")
        .eq("owner", owner)
        .in("plan", ids)
        .order("created", { ascending: false })
        .throwOnError()
    : { data: [] as never[] };
  return plans.map((p) => {
    const body = p.plan as {
      siteName?: string;
      character?: string;
      slots?: { id: string; kind: string; route: string; section: string }[];
    };
    const job = jobs.find((j) => j.plan === p.id);
    const slots = ((job?.mascot_job_slots ?? []) as Slot[]).map((s) => {
      const info = body.slots?.find((x) => x.id === s.slot);
      return {
        id: s.slot,
        status: s.status,
        where: info ? `${info.route} · ${info.section}` : "",
        kind: info?.kind ?? "",
        png: s.status === "delivered" ? (s.result?.pngUrl ?? null) : null,
        webp: s.status === "delivered" ? (s.result?.webpUrl ?? null) : null,
        alt: s.result?.alt ?? "",
      };
    });
    return {
      id: p.id,
      site: body.siteName || "Untitled site",
      character: body.character ?? "kira",
      status: p.status,
      created: p.created,
      slotCount: body.slots?.length ?? 0,
      job: job ? { id: job.id, status: job.status, created: job.created } : null,
      slots,
    };
  });
}

export async function account(request: Request) {
  try {
    const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/u)?.[1];
    if (!bearer) throw new Denied("Sign in required", 401);
    const db = database();
    const {
      data: { user },
    } = await db.auth.getUser(bearer);
    if (!user?.email || !user.email_confirmed_at) throw new Denied("Verify your email first", 401);
    const owner = user.id;
    const email = user.email.toLowerCase();
    await db.from("shop_profiles").upsert({ id: owner, email }).throwOnError();

    const raw = await request.text();
    if (raw.length > 4000) throw new Denied("Request too long");
    const parsed: unknown = JSON.parse(raw || "{}");
    const body: Record<string, unknown> = parsed && typeof parsed === "object" ? { ...parsed } : {};
    const action = typeof body.action === "string" ? body.action : "";
    const text = (key: string) => (typeof body[key] === "string" ? body[key] : "");

    switch (action) {
      case "overview": {
        const [credits, recent, subscription, apiKeys, apps, sites] = await Promise.all([
          balance(db, owner),
          ledger(db, owner, 5),
          plan(db, owner),
          keys(db, owner),
          connections(db, owner),
          mascots(db, owner, 3),
        ]);
        return json({
          email,
          credits,
          ledger: recent,
          plan: subscription.active,
          keyCount: apiKeys.length,
          connections: apps.length,
          mascots: sites,
        });
      }
      case "billing": {
        const { data: profile } = await db
          .from("shop_profiles")
          .select("customer")
          .eq("id", owner)
          .single()
          .throwOnError();
        return json({
          credits: await balance(db, owner),
          ledger: await ledger(db, owner, 200),
          packs: Object.entries(CREDIT_PACKS).map(([sku, p]) => Object.assign({ sku }, p)),
          hasCustomer: !!profile.customer,
        });
      }
      case "purchases": {
        const [subscription, orders, exclusives, downloads] = await Promise.all([
          plan(db, owner),
          db
            .from("shop_orders")
            .select("sku,cents,paid_at,refunded")
            .eq("owner", owner)
            .order("paid_at", { ascending: false })
            .throwOnError(),
          db
            .from("mascot_exclusives")
            .select("character,status,created")
            .eq("owner", owner)
            .throwOnError(),
          library(db, owner),
        ]);
        return json({
          subscriptions: subscription.all,
          orders: orders.data,
          exclusives: exclusives.data,
          exclusivePrice: EXCLUSIVE_VARIANT.price,
          downloads: downloads.map(({ id, sku, version, published }) => ({
            id,
            sku,
            version,
            published,
          })),
        });
      }
      case "keys":
        return json({ keys: await keys(db, owner), connections: await connections(db, owner) });
      case "createKey": {
        const name = text("name")
          .replace(/\p{Cc}/gu, "")
          .trim()
          .slice(0, 60);
        if (!name) throw new Denied("Name the key, for example “Cursor on laptop”.");
        if ((await keys(db, owner)).length >= MAX_KEYS)
          throw new Denied(`You have ${MAX_KEYS} keys. Revoke one first.`, 409);
        const key = newApiKey();
        await db
          .from("account_api_keys")
          .insert({ owner, name, prefix: key.prefix, digest: key.digest })
          .throwOnError();
        await db
          .from("shop_audit")
          .insert({ actor: owner, action: "key.create", detail: key.prefix })
          .throwOnError();
        return json({ secret: key.secret, prefix: key.prefix, name });
      }
      case "revokeKey": {
        const { data } = await db
          .from("account_api_keys")
          .update({ revoked: new Date().toISOString() })
          .eq("owner", owner)
          .eq("id", text("id"))
          .is("revoked", null)
          .select("prefix")
          .throwOnError();
        if (!data.length) throw new Denied("That key was already revoked.", 404);
        await db
          .from("shop_audit")
          .insert({ actor: owner, action: "key.revoke", detail: data[0].prefix })
          .throwOnError();
        return json({ ok: true });
      }
      case "disconnect": {
        await db
          .from("oauth_grants")
          .update({ revoked: new Date().toISOString() })
          .eq("owner", owner)
          .eq("id", text("id"))
          .throwOnError();
        return json({ ok: true });
      }
      case "mascots":
        return json({ sites: await mascots(db, owner, 50) });
      case "requestDeletion": {
        if (text("confirm") !== email) throw new Denied("Type your email address to confirm.");
        await db
          .from("shop_audit")
          .insert({ actor: owner, action: "account.delete-request", detail: email })
          .throwOnError();
        if (process.env.SHOP_CONTACT)
          await mail(
            process.env.SHOP_CONTACT,
            "Account deletion request",
            `${email} (${owner}) asked to delete their AnUIme account.`,
          );
        return json({ ok: true });
      }
      default:
        throw new Denied("Unknown action");
    }
  } catch (error) {
    if (error instanceof Denied) return json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return json({ error: "Invalid request" }, 400);
    console.error("Account API failed", error instanceof Error ? error.name : "Unknown");
    return json({ error: "Your account is unavailable right now. Try again in a minute." }, 503);
  }
}
