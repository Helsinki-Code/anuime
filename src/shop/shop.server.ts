import { createHash, randomBytes } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

import { CREDIT_PACKS, EXCLUSIVE_VARIANT } from "../../packages/mcp/src/mascot-catalog";
import { annual, permits, products, type SKU } from "./catalog";
const env = process.env;
const origin = env.SHOP_ORIGIN || "https://anuime.com";
function need(name: string) {
  const v = env[name];
  if (!v) throw new Error("Missing " + name);
  return v;
}
function database() {
  return createClient(need("VITE_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
type DB = ReturnType<typeof database>;
const stripe = () => new Stripe(need("STRIPE_SECRET_KEY"));
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "private,no-store" } });
function deny(message = "Access denied", status = 403): never {
  throw json({ error: message }, status);
}
async function mail(to: string, subject: string, text: string) {
  if (!env.RESEND_API_KEY) return;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: need("SHOP_FROM"), to, subject, text }),
  });
  if (!r.ok) console.error("Shop mail failed", r.status);
}
async function audit(db: DB, actor: string, action: string, detail: string) {
  await db.from("shop_audit").insert({ actor, action, detail }).throwOnError();
}
async function team(db: DB, owner: string) {
  const { data } = await db
    .from("shop_access")
    .select("sku")
    .eq("owner", owner)
    .eq("sku", "agency")
    .throwOnError();
  const { data: blocked } = await db
    .from("shop_blocks")
    .select("sku")
    .eq("owner", owner)
    .eq("sku", "agency")
    .throwOnError();
  return !!data.length && !blocked.length;
}
async function library(db: DB, owner: string) {
  const { data: access } = await db
    .from("shop_access")
    .select("*")
    .eq("owner", owner)
    .throwOnError();
  const { data: blocks } = await db
    .from("shop_blocks")
    .select("sku")
    .eq("owner", owner)
    .throwOnError();
  const { data: teams } = await db
    .from("shop_members")
    .select("owner")
    .eq("member", owner)
    .throwOnError();
  const shared = (await Promise.all(teams.map((t) => team(db, t.owner)))).some(Boolean);
  const { data } = await db
    .from("shop_releases")
    .select("*")
    .order("published", { ascending: false })
    .throwOnError();
  return data.filter(
    (r) =>
      !blocks.some((b) => b.sku === r.sku) &&
      ((shared && r.sku === "pro") ||
        access.some(
          (a) => !blocks.some((b) => b.sku === a.sku) && permits(a.sku, r.sku, a.ends, r.published),
        )),
  );
}
// Make Mascot SKUs: prepaid credit packs and the one-off exclusive variant.
const mascotPrices: Record<string, number> = {
  ...Object.fromEntries(Object.entries(CREDIT_PACKS).map(([sku, pack]) => [sku, pack.price])),
  [EXCLUSIVE_VARIANT.sku]: EXCLUSIVE_VARIANT.price,
};
const mascotCharacters = new Set(["kira", "mochi", "atlas"]);
async function mascotSession(
  db: DB,
  profile: { id: string; email: string; customer: string | null },
  sku: string,
  quantity = 1,
  character = "",
) {
  if (!Object.hasOwn(mascotPrices, sku)) deny();
  const exclusive = sku === EXCLUSIVE_VARIANT.sku;
  if (exclusive && !mascotCharacters.has(character)) deny("Choose a character", 400);
  const count = exclusive ? 1 : Math.min(Math.max(Math.trunc(quantity) || 1, 1), 20);
  const api = stripe();
  const customer =
    profile.customer ||
    (
      await api.customers.create(
        { email: profile.email, metadata: { owner: profile.id } },
        { idempotencyKey: "customer-" + profile.id },
      )
    ).id;
  if (!profile.customer)
    await db.from("shop_profiles").update({ customer }).eq("id", profile.id).throwOnError();
  const price = await api.prices.retrieve(need("STRIPE_PRICE_" + sku.toUpperCase()));
  if (price.currency !== "usd" || price.unit_amount !== mascotPrices[sku] * 100 || price.recurring)
    deny("Price configuration needs review", 409);
  const session = await api.checkout.sessions.create(
    {
      customer,
      mode: "payment",
      line_items: [{ price: price.id, quantity: count }],
      metadata: { owner: profile.id, sku, ...(exclusive ? { character } : {}) },
      success_url: origin + "/account/billing",
      cancel_url: origin + "/account/billing",
    },
    {
      idempotencyKey: [profile.id, sku, count, character, Math.floor(Date.now() / 300_000)].join(
        "-",
      ),
    },
  );
  return session.url;
}
/** Checkout link for the Make Mascot MCP tools, which know the account but hold no session. */
export async function mascotCheckoutUrl(
  owner: string,
  sku: string,
  options: { quantity?: number; character?: string } = {},
) {
  const db = database();
  const { data: profile } = await db
    .from("shop_profiles")
    .select("*")
    .eq("id", owner)
    .single()
    .throwOnError();
  const url = await mascotSession(db, profile, sku, options.quantity, options.character);
  if (!url) throw new Error("Checkout unavailable");
  return url;
}
async function mascotPurchase(db: DB, session: Stripe.Checkout.Session, owner: string) {
  const sku = session.metadata?.sku || "",
    item = session.line_items?.data[0],
    pi = session.payment_intent as Stripe.PaymentIntent | null;
  if (
    session.metadata?.owner !== owner ||
    session.mode !== "payment" ||
    session.payment_status !== "paid" ||
    !pi ||
    item?.price?.id !== env["STRIPE_PRICE_" + sku.toUpperCase()]
  )
    return false;
  if (sku === EXCLUSIVE_VARIANT.sku) {
    const character = session.metadata?.character || "";
    if (!mascotCharacters.has(character)) return false;
    await db
      .from("mascot_exclusives")
      .upsert(
        { owner, character, payment: pi.id },
        { onConflict: "owner,character", ignoreDuplicates: true },
      )
      .throwOnError();
    if (env.SHOP_CONTACT)
      await mail(env.SHOP_CONTACT, "Exclusive mascot variant to review", origin + "/admin");
    return true;
  }
  const pack = CREDIT_PACKS[sku as keyof typeof CREDIT_PACKS];
  await db
    .from("mascot_ledger")
    .upsert(
      {
        id: "stripe:" + pi.id,
        owner,
        credits: pack.credits * (item?.quantity || 1),
        reason: "Purchased " + pack.name,
      },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .throwOnError();
  return true;
}
async function webhook(request: Request) {
  const api = stripe();
  let event: Stripe.Event;
  try {
    event = api.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      need("STRIPE_WEBHOOK_SECRET"),
    );
  } catch {
    return json({ error: "Signature rejected" }, 400);
  }
  const db = database();
  const { data: seen } = await db
    .from("shop_events")
    .select("id")
    .eq("id", event.id)
    .maybeSingle()
    .throwOnError();
  if (seen) return json({ received: true });
  const obj = event.data.object as unknown as {
    customer?: string;
    id: string;
    subscription?: string;
    parent?: { subscription_details?: { subscription?: string } };
    payment_intent?: string;
  };
  const { data: profile } = await db
    .from("shop_profiles")
    .select("*")
    .eq("customer", obj.customer || "")
    .maybeSingle()
    .throwOnError();
  if (!profile) return json({ ignored: true });
  const owner = profile.id;
  let sub = event.type.startsWith("customer.subscription.")
    ? obj.id
    : obj.parent?.subscription_details?.subscription || obj.subscription;
  let notify = false;
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = await api.checkout.sessions.retrieve(obj.id, {
      expand: ["line_items", "payment_intent.latest_charge"],
    });
    const sku = session.metadata?.sku;
    if (sku && Object.hasOwn(mascotPrices, sku)) {
      if (!(await mascotPurchase(db, session, owner))) return json({ ignored: true });
      await db.from("shop_events").upsert({ id: event.id }).throwOnError();
      return json({ received: true });
    }
    if (
      !sku ||
      !Object.hasOwn(products, sku) ||
      session.metadata?.owner !== owner ||
      session.line_items?.data[0]?.price?.id !== env["STRIPE_PRICE_" + sku.toUpperCase()]
    )
      return json({ ignored: true });
    if (session.mode === "payment" && session.payment_status === "paid" && !annual(sku)) {
      const pi = session.payment_intent as Stripe.PaymentIntent;
      const charge = pi.latest_charge as Stripe.Charge;
      await db
        .from("shop_orders")
        .upsert({
          id: pi.id,
          owner,
          sku,
          cents: session.amount_total,
          paid_at: new Date(pi.created * 1000).toISOString(),
          refunded: charge.refunded,
        })
        .throwOnError();
      notify = !charge.refunded;
    }
  }
  if (event.type === "charge.refunded" && obj.payment_intent) {
    const charge = await api.charges.retrieve(obj.id);
    if (charge.refunded) {
      // A refunded credit pack takes its credits back; the ledger id keeps it to once.
      const { data: granted } = await db
        .from("mascot_ledger")
        .select("owner,credits")
        .eq("id", "stripe:" + obj.payment_intent)
        .maybeSingle()
        .throwOnError();
      if (granted)
        await db
          .from("mascot_ledger")
          .upsert(
            {
              id: "stripe-refund:" + obj.payment_intent,
              owner: granted.owner,
              credits: -granted.credits,
              reason: "Refunded credit pack",
            },
            { onConflict: "id", ignoreDuplicates: true },
          )
          .throwOnError();
      await db
        .from("mascot_exclusives")
        .delete()
        .eq("payment", obj.payment_intent)
        .eq("status", "pending_review")
        .throwOnError();
      await db
        .from("shop_orders")
        .update({ refunded: true })
        .eq("id", obj.payment_intent)
        .throwOnError();
      const payments = await api.invoicePayments.list({
        payment: { type: "payment_intent", payment_intent: obj.payment_intent },
      });
      const invoiceId = payments.data[0]?.invoice;
      if (typeof invoiceId === "string") {
        const invoice = await api.invoices.retrieve(invoiceId);
        const ref = invoice.parent?.subscription_details?.subscription;
        if (typeof ref === "string") {
          const existing = await api.subscriptions.retrieve(ref);
          if (
            existing.latest_invoice === invoiceId &&
            existing.metadata.owner === owner &&
            existing.status !== "canceled"
          )
            await api.subscriptions.cancel(ref, { prorate: false });
          sub = ref;
        }
      }
    }
  }
  if (sub) {
    const current = await api.subscriptions.retrieve(sub, { expand: ["latest_invoice"] });
    const sku = current.metadata.sku,
      item = current.items.data[0];
    if (
      current.customer !== profile.customer ||
      current.metadata.owner !== owner ||
      !annual(sku) ||
      item.price.id !== env["STRIPE_PRICE_" + sku.toUpperCase()]
    )
      return json({ ignored: true });
    const invoice = current.latest_invoice as Stripe.Invoice | null;
    const { data: previous } = await db
      .from("shop_subscriptions")
      .select("ends")
      .eq("id", sub)
      .maybeSingle()
      .throwOnError();
    const ends =
      invoice?.status === "paid"
        ? new Date(item.current_period_end * 1000).toISOString()
        : previous?.ends || new Date(0).toISOString();
    await db
      .from("shop_subscriptions")
      .upsert({
        id: sub,
        owner,
        sku,
        status: current.status,
        ends,
        canceling: current.cancel_at_period_end,
      })
      .throwOnError();
    if (sku === "agency") await db.from("shop_teams").upsert({ owner }).throwOnError();
    notify = event.type === "invoice.paid";
  }
  await db.from("shop_events").upsert({ id: event.id }).throwOnError();
  if (notify) await mail(profile.email, "Your AnUIme library", origin + "/account/library");
  return json({ received: true });
}
export async function shop(request: Request, mode = "account") {
  try {
    if (mode === "stripe") return await webhook(request);
    const db = database(),
      bearer = request.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!bearer) deny("Sign in required", 401);
    if (mode === "registry") {
      const { data } = await db
        .from("shop_tokens")
        .select("owner")
        .eq("digest", hash(bearer))
        .maybeSingle()
        .throwOnError();
      if (!data) deny();
      const release = (await library(db, data.owner)).find((r) => r.sku === "pro");
      if (!release) deny();
      const file = await db.storage.from("premium").download(release.path + ".json");
      if (!file.data) deny("Release unavailable", 404);
      await audit(db, data.owner, "registry", release.id);
      return json(JSON.parse(await file.data.text()));
    }
    const {
      data: { user },
    } = await db.auth.getUser(bearer);
    if (!user?.email || !user.email_confirmed_at) deny("Verify your email first", 401);
    const owner = user.id,
      email = user.email.toLowerCase();
    const { data: profile } = await db
      .from("shop_profiles")
      .upsert({ id: owner, email })
      .select("*")
      .single()
      .throwOnError();
    const raw = await request.text();
    if (raw.length > 10000) deny("Request too long", 400);
    const body: Record<string, string> = JSON.parse(raw);
    if (!body || Object.values(body).some((v) => typeof v !== "string")) deny("Invalid input", 400);
    const { action, sku } = body;
    const admin = env.SHOP_ADMIN_IDS?.split(",").includes(owner);
    if (action === "checkout" && Object.hasOwn(mascotPrices, sku))
      return json({ url: await mascotSession(db, profile, sku, 1, body.character) });
    if (action === "checkout") {
      if (!Object.hasOwn(products, sku)) deny();
      const { data: available } = await db
        .from("shop_releases")
        .select("id")
        .eq("sku", sku === "agency" ? "pro" : sku)
        .limit(1)
        .throwOnError();
      if (!available.length) deny("This release is not ready for purchase yet.", 409);
      const { data: owned } = await db
        .from("shop_access")
        .select("sku")
        .eq("owner", owner)
        .throwOnError();
      if (annual(sku) && owned.some((a) => annual(a.sku)))
        deny("Already subscribed. Manage your plan in Billing.", 409);
      const api = stripe();
      const customer =
        profile.customer ||
        (
          await api.customers.create(
            { email, metadata: { owner } },
            { idempotencyKey: "customer-" + owner },
          )
        ).id;
      if (!profile.customer)
        await db.from("shop_profiles").update({ customer }).eq("id", owner).throwOnError();
      const price = await api.prices.retrieve(need("STRIPE_PRICE_" + sku.toUpperCase()));
      if (
        price.currency !== "usd" ||
        price.unit_amount !== products[sku as SKU].price * 100 ||
        (annual(sku)
          ? price.recurring?.interval !== "year" || price.recurring.interval_count !== 1
          : !!price.recurring)
      )
        deny("Price configuration needs review", 409);
      const session = await api.checkout.sessions.create(
        {
          customer,
          mode: annual(sku) ? "subscription" : "payment",
          line_items: [{ price: price.id, quantity: 1 }],
          metadata: { owner, sku },
          ...(annual(sku) ? { subscription_data: { metadata: { owner, sku } } } : {}),
          success_url: origin + "/account/library",
          cancel_url: origin + "/pricing",
        },
        { idempotencyKey: [owner, sku, Math.floor(Date.now() / 300)].join("-") },
      );
      return json({ url: session.url });
    }
    if (action === "portal" && profile.customer)
      return json(
        await stripe().billingPortal.sessions.create({
          customer: profile.customer,
          return_url: origin + "/account/billing",
        }),
      );
    if (action === "download") {
      const item = (await library(db, owner)).find((r) => r.id === body.id);
      if (!item) deny();
      const { count } = await db
        .from("shop_audit")
        .select("*", { count: "exact", head: true })
        .eq("actor", owner)
        .eq("action", "download")
        .gte("created", new Date(Date.now() - 60000).toISOString())
        .throwOnError();
      if ((count || 0) >= 10) deny("Please wait a minute", 429);
      const link = await db.storage
        .from("premium")
        .createSignedUrl(item.path, 90, { download: true });
      if (!link.data) deny("Download unavailable", 503);
      await audit(db, owner, "download", item.id);
      return json({ url: link.data.signedUrl });
    }
    if (action === "token") {
      const token = randomBytes(32).toString("hex");
      await db
        .from("shop_tokens")
        .upsert({ owner, digest: hash(token) })
        .throwOnError();
      return json({ token });
    }
    if (action === "revoke") {
      await db.from("shop_tokens").delete().eq("owner", owner).throwOnError();
      return json({ message: "Revoked" });
    }

    if (action === "brief") {
      for (const key of [
        "company",
        "contact",
        "audience",
        "character",
        "components",
        "budget",
        "timeline",
        "description",
      ])
        if (!body[key]?.trim()) deny("Incomplete brief", 400);
      await db
        .from("shop_briefs")
        .insert({ owner, brief: { ...body, email } })
        .throwOnError();
      if (env.SHOP_CONTACT) await mail(env.SHOP_CONTACT, "New project brief", origin + "/admin");
      return json({ message: "Brief received. We will contact you at " + email });
    }
    if (action === "accept") {
      if (!(await team(db, body.invitation))) deny();
      const { data } = await db
        .from("shop_members")
        .update({ member: owner })
        .eq("owner", body.invitation)
        .eq("email", email)
        .is("member", null)
        .select()
        .throwOnError();
      if (!data.length) deny();
      return json({ message: "Joined" });
    }
    if (action === "invite" || action === "remove") {
      if (!(await team(db, owner))) deny("An active Agency subscription is required");
      const target = body.email.trim().toLowerCase();
      if (target === email || !/^\S+@\S+\.\S+$/.test(target)) deny("Check email", 400);
      if (action === "remove")
        await db
          .from("shop_members")
          .delete()
          .eq("owner", owner)
          .eq("email", target)
          .throwOnError();
      else {
        const { error } = await db.from("shop_members").insert({ owner, email: target });
        if (error) deny("Seat unavailable or invitation already exists", 409);
        await mail(
          target,
          "Join an AnUIme agency",
          "Sign in at " + origin + "/account/team using this email and enter invitation " + owner,
        );
      }
      return json({
        message: action === "invite" ? "Invitation code for " + target + " · " + owner : "Removed",
      });
    }
    if (admin && ["block", "restore", "status"].includes(action)) {
      if (action === "status")
        await db
          .from("shop_briefs")
          .update({ status: body.status })
          .eq("id", body.id)
          .throwOnError();
      else if (action === "block")
        await db.from("shop_blocks").upsert({ owner: body.owner, sku }).throwOnError();
      else
        await db.from("shop_blocks").delete().eq("owner", body.owner).eq("sku", sku).throwOnError();
      await audit(db, owner, action, JSON.stringify(body));
      return json({ message: "Updated" });
    }
    if (action === "admin" && admin) {
      const rows: Record<string, unknown[]> = {};
      for (const name of [
        "metrics",
        "profiles",
        "subscriptions",
        "orders",
        "members",
        "briefs",
        "releases",
        "blocks",
        "audit",
      ]) {
        rows[name] = (
          await db
            .from("shop_" + name)
            .select("*")
            .limit(100)
            .throwOnError()
        ).data;
      }
      return json({ rows });
    }
    if (action === "account") {
      const items = await library(db, owner);
      return json({
        rows: {
          Downloads: items.map(({ id, sku, version }) => ({ id, sku, version })),
          Subscriptions: (
            await db
              .from("shop_subscriptions")
              .select("sku,status,ends,canceling")
              .eq("owner", owner)
              .throwOnError()
          ).data,
          Orders: (
            await db
              .from("shop_orders")
              .select("sku,cents,paid_at,refunded")
              .eq("owner", owner)
              .throwOnError()
          ).data,
          "Mascot credits": (
            await db.from("mascot_balances").select("credits").eq("owner", owner).throwOnError()
          ).data,
          Team: (
            await db.from("shop_members").select("email,member").eq("owner", owner).throwOnError()
          ).data,
        },
      });
    }
    deny("This action is unavailable");
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("Shop operation failed", mode, error instanceof Error ? error.name : "Database");
    return json({ error: "Service unavailable. Check configuration or retry later." }, 503);
  }
}
