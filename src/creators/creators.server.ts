/**
 * /api/creators: the creator marketplace's signed-in actions, the admin review queue, and the two
 * hooks the Stripe webhook calls (creator fee paid, creator kit sold or refunded).
 *
 * Money flow: buyers pay AnUIme (separate charges and transfers). Each sale is written to
 * creator_sales with the split, held for PAYOUT_HOLD_DAYS, then transferred to the creator's
 * Stripe Connect (Express) account against the original charge.
 */
import Stripe from "stripe";

import { database, need } from "../account/store.server";
import { mail } from "../shop/shop.server";
import {
  FOUNDING_SLOTS,
  PAYOUT_COUNTRIES,
  REVIEW_CHECKS,
  STANDARD_LICENSE,
  STATUSES,
  adminCanMove,
  cleanPage,
  feeFor,
  kitSku,
  parsePrice,
  payoutDate,
  reviewPassed,
  saleSource,
  shareFor,
  slugAllowed,
  slugify,
  splitSale,
  type CreatorStatus,
  type Visit,
} from "./catalog";

type DB = ReturnType<typeof database>;
const env = process.env;
const origin = () => env.SHOP_ORIGIN || "https://anuime.com";
const stripe = () => new Stripe(need("STRIPE_SECRET_KEY"));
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

const isAdmin = (owner: string) => !!env.SHOP_ADMIN_IDS?.split(",").includes(owner);

async function audit(db: DB, actor: string, action: string, detail: string) {
  await db.from("shop_audit").insert({ actor, action, detail }).throwOnError();
}

function clip(value: unknown, max: number) {
  return typeof value === "string"
    ? value
        .replace(/\p{Cc}/gu, (c) => (c === "\n" ? c : ""))
        .trim()
        .slice(0, max)
    : "";
}

async function ensureCustomer(db: DB, owner: string, email: string) {
  const { data: profile } = await db
    .from("shop_profiles")
    .select("customer")
    .eq("id", owner)
    .single()
    .throwOnError();
  if (profile.customer) return profile.customer as string;
  const customer = (
    await stripe().customers.create(
      { email, metadata: { owner } },
      { idempotencyKey: "customer-" + owner },
    )
  ).id;
  await db.from("shop_profiles").update({ customer }).eq("id", owner).throwOnError();
  return customer;
}

async function character(db: DB, id: string) {
  const { data } = await db
    .from("creator_characters")
    .select("*")
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  if (!data) throw new Denied("That character was not found.", 404);
  return data;
}

async function foundingTaken(db: DB) {
  const { count } = await db
    .from("creator_characters")
    .select("id", { count: "exact", head: true })
    .eq("founding", true)
    .not("status", "in", "(applied,rejected)")
    .throwOnError();
  return count ?? 0;
}

/** Refreshes whether Stripe lets us send this creator money yet. */
async function refreshPayouts(db: DB, owner: string, account: string | null) {
  if (!account) return false;
  const acct = await stripe().accounts.retrieve(account);
  const ready = acct.capabilities?.transfers === "active" && !!acct.payouts_enabled;
  await db
    .from("creator_profiles")
    .update({ payouts_ready: ready })
    .eq("owner", owner)
    .throwOnError();
  return ready;
}

/** Sends every held sale that is past its hold date (optionally for one creator). */
export async function releaseDue(db: DB, creator?: string) {
  let query = db
    .from("creator_sales")
    .select("*")
    .eq("status", "held")
    .lte("available_at", new Date().toISOString())
    .limit(100);
  if (creator) query = query.eq("creator", creator);
  const { data: due } = await query.throwOnError();
  let sent = 0;
  for (const sale of due) {
    const { data: profile } = await db
      .from("creator_profiles")
      .select("stripe_account,payouts_ready")
      .eq("owner", sale.creator)
      .maybeSingle()
      .throwOnError();
    if (!profile?.stripe_account || !profile.payouts_ready || sale.creator_amount <= 0) continue;
    try {
      const transfer = await stripe().transfers.create(
        {
          amount: sale.creator_amount,
          currency: sale.currency,
          destination: profile.stripe_account,
          source_transaction: sale.charge,
          transfer_group: "creator-sale-" + sale.payment,
          metadata: { payment: sale.payment, character: sale.character },
        },
        { idempotencyKey: "creator-transfer-" + sale.payment },
      );
      await db
        .from("creator_sales")
        .update({ status: "transferred", transfer: transfer.id })
        .eq("payment", sale.payment)
        .eq("status", "held")
        .throwOnError();
      sent++;
    } catch (error) {
      console.error("Creator transfer failed", sale.payment, (error as Error).message);
    }
  }
  return sent;
}

// ── Stripe webhook hooks ─────────────────────────────────────────────────────────────

/** checkout.session.completed for a creator fee or a creator kit sale. Returns false to ignore. */
export async function creatorCheckout(session: Stripe.Checkout.Session, owner: string) {
  const db = database();
  const meta = session.metadata ?? {};
  if (meta.owner !== owner || session.mode !== "payment" || session.payment_status !== "paid")
    return false;
  const pi = session.payment_intent as Stripe.PaymentIntent | null;
  if (!pi) return false;
  const row = await character(db, meta.character || "").catch(() => null);
  if (!row) return false;

  if (meta.kind === "creator_fee") {
    if (row.owner !== owner || session.amount_total !== row.fee_cents) return false;
    const { data } = await db
      .from("creator_characters")
      .update({ status: "paid", fee_payment: pi.id, updated: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "accepted")
      .select("id")
      .throwOnError();
    if (data.length && env.SHOP_CONTACT)
      await mail(env.SHOP_CONTACT, "Creator fee paid: " + row.name, origin() + "/account/creator");
    return true;
  }

  if (meta.kind === "creator_sale") {
    if (row.status !== "live" || !row.slug || session.amount_total !== Number(meta.price))
      return false;
    const chargeId = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id;
    if (!chargeId) return false;
    const charge = await stripe().charges.retrieve(chargeId, { expand: ["balance_transaction"] });
    const balance = charge.balance_transaction as Stripe.BalanceTransaction | null;
    if (!balance || typeof balance !== "object") return false;
    const source =
      (["creator", "anuime", "direct"] as const).find((s) => s === meta.source) ?? "direct";
    const share = shareFor(source);
    const net = balance.amount - balance.fee;
    const { creator } = splitSale(net, share);
    await db
      .from("shop_orders")
      .upsert({
        id: pi.id,
        owner,
        sku: kitSku(row.slug),
        cents: session.amount_total,
        paid_at: new Date(pi.created * 1000).toISOString(),
        refunded: charge.refunded,
      })
      .throwOnError();
    await db
      .from("creator_sales")
      .upsert(
        {
          payment: pi.id,
          character: row.id,
          buyer: owner,
          creator: row.owner,
          charge: charge.id,
          currency: balance.currency,
          gross: balance.amount,
          fee: balance.fee,
          net,
          source,
          share_pct: share,
          creator_amount: creator,
          status: charge.refunded ? "refunded" : "held",
          available_at: payoutDate(pi.created * 1000).toISOString(),
        },
        { onConflict: "payment", ignoreDuplicates: true },
      )
      .throwOnError();
    const { data: seller } = await db
      .from("shop_profiles")
      .select("email")
      .eq("id", row.owner)
      .single()
      .throwOnError();
    await mail(
      seller.email,
      `You sold ${row.name}`,
      `A buyer just bought ${row.name}. Your share is held for refunds, then paid out. ` +
        origin() +
        "/account/creator",
    );
    await mail(
      session.customer_details?.email || "",
      `Your ${row.name} kit`,
      "Download it from your library: " + origin() + "/account/purchases",
    );
    return true;
  }
  return false;
}

/** charge.refunded: a held sale is cancelled; a paid-out one is reversed from the creator. */
export async function creatorRefund(paymentIntent: string) {
  const db = database();
  const { data: sale } = await db
    .from("creator_sales")
    .select("*")
    .eq("payment", paymentIntent)
    .maybeSingle()
    .throwOnError();
  if (!sale || sale.status === "refunded" || sale.status === "reversed") return;
  if (sale.status === "transferred" && sale.transfer) {
    await stripe().transfers.createReversal(
      sale.transfer,
      { metadata: { payment: paymentIntent } },
      { idempotencyKey: "creator-reversal-" + paymentIntent },
    );
    await db
      .from("creator_sales")
      .update({ status: "reversed" })
      .eq("payment", paymentIntent)
      .throwOnError();
  } else
    await db
      .from("creator_sales")
      .update({ status: "refunded" })
      .eq("payment", paymentIntent)
      .throwOnError();
}

// ── Signed-in API ─────────────────────────────────────────────────────────────────────

async function dashboard(db: DB, owner: string) {
  const [{ data: profile }, { data: characters }, { data: sales }] = await Promise.all([
    db.from("creator_profiles").select("*").eq("owner", owner).maybeSingle().throwOnError(),
    db
      .from("creator_characters")
      .select("*")
      .eq("owner", owner)
      .order("created", { ascending: false })
      .throwOnError(),
    db
      .from("creator_sales")
      .select(
        "payment,character,currency,gross,net,share_pct,creator_amount,source,status,available_at,created",
      )
      .eq("creator", owner)
      .order("created", { ascending: false })
      .limit(200)
      .throwOnError(),
  ]);
  const slugs = characters.map((c) => c.slug).filter(Boolean) as string[];
  const { data: releases } = slugs.length
    ? await db.from("shop_releases").select("sku").in("sku", slugs.map(kitSku)).throwOnError()
    : { data: [] as { sku: string }[] };
  const taken = await foundingTaken(db);
  return {
    profile: profile
      ? {
          displayName: profile.display_name,
          bio: profile.bio,
          country: profile.country,
          connected: !!profile.stripe_account,
          payoutsReady: profile.payouts_ready,
        }
      : null,
    characters: characters.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      status: c.status,
      founding: c.founding,
      feeCents: c.fee_cents,
      priceCents: c.price_cents,
      notes: c.notes,
      brief: c.brief,
      hasRelease: !!c.slug && releases.some((r) => r.sku === kitSku(c.slug)),
      published: c.published,
    })),
    sales: sales.map((s) => ({
      payment: s.payment,
      character: s.character,
      currency: s.currency,
      gross: s.gross,
      net: s.net,
      share: s.share_pct,
      amount: s.creator_amount,
      source: s.source,
      status: s.status,
      availableAt: s.available_at,
      created: s.created,
    })),
    foundingLeft: Math.max(0, FOUNDING_SLOTS - taken),
    countries: PAYOUT_COUNTRIES,
    admin: isAdmin(owner),
  };
}

async function adminQueue(db: DB) {
  const [{ data: characters }, { data: reviews }, { data: reports }, { data: profiles }] =
    await Promise.all([
      db
        .from("creator_characters")
        .select("*")
        .order("updated", { ascending: false })
        .limit(200)
        .throwOnError(),
      db
        .from("creator_reviews")
        .select("*")
        .order("created", { ascending: false })
        .limit(200)
        .throwOnError(),
      db
        .from("creator_reports")
        .select("*")
        .order("created", { ascending: false })
        .limit(100)
        .throwOnError(),
      db.from("creator_profiles").select("owner,display_name,country,payouts_ready").throwOnError(),
    ]);
  const { data: emails } = characters.length
    ? await db
        .from("shop_profiles")
        .select("id,email")
        .in("id", [...new Set(characters.map((c) => c.owner as string))])
        .throwOnError()
    : { data: [] as { id: string; email: string }[] };
  return {
    characters: characters.map((c) => ({
      ...c,
      email: emails.find((e) => e.id === c.owner)?.email ?? "",
      creator: profiles.find((p) => p.owner === c.owner) ?? null,
      reviews: reviews.filter((r) => r.character === c.id),
      reports: reports.filter((r) => r.character === c.id),
    })),
    checks: REVIEW_CHECKS,
    foundingTaken: await foundingTaken(db),
  };
}

export async function creators(request: Request) {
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
    if (raw.length > 30_000) throw new Denied("Request too long");
    const parsed: unknown = JSON.parse(raw || "{}");
    const body = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
    const action = typeof body.action === "string" ? body.action : "";
    const text = (key: string, max = 2000) => clip(body[key], max);
    const admin = isAdmin(owner);

    const mine = async (id: string) => {
      const row = await character(db, id);
      if (row.owner !== owner) throw new Denied("That character is not yours.", 403);
      return row;
    };

    switch (action) {
      case "dashboard": {
        const { data: p } = await db
          .from("creator_profiles")
          .select("stripe_account")
          .eq("owner", owner)
          .maybeSingle()
          .throwOnError();
        if (p?.stripe_account) {
          await refreshPayouts(db, owner, p.stripe_account).catch(() => false);
          await releaseDue(db, owner).catch(() => 0);
        }
        return json(await dashboard(db, owner));
      }

      case "apply": {
        const name = text("name", 60);
        const displayName = text("displayName", 60);
        const idea = text("idea", 3000);
        if (!name || !displayName || idea.length < 40)
          throw new Denied(
            "Add your name, the character's name and at least a few lines about the idea.",
          );
        if (body.agree !== true)
          throw new Denied("Confirm the character is original and the art you send is yours.");
        const { count } = await db
          .from("creator_characters")
          .select("id", { count: "exact", head: true })
          .eq("owner", owner)
          .in("status", ["applied", "accepted"])
          .throwOnError();
        if ((count ?? 0) >= 2) throw new Denied("You already have applications waiting.", 409);
        await db
          .from("creator_profiles")
          .upsert(
            { owner, display_name: displayName, bio: text("bio", 600) || null },
            { onConflict: "owner" },
          )
          .throwOnError();
        const application = {
          audience: text("audience", 600),
          links: text("links", 600),
          idea,
          references: text("references", 1200),
          email,
          agreedAt: new Date().toISOString(),
        };
        const { data } = await db
          .from("creator_characters")
          .insert({ owner, name, application })
          .select("id")
          .single()
          .throwOnError();
        await audit(db, owner, "creator.apply", data.id);
        if (env.SHOP_CONTACT)
          await mail(
            env.SHOP_CONTACT,
            "New creator application: " + name,
            origin() + "/account/creator",
          );
        return json({ id: data.id });
      }

      case "payFee": {
        const row = await mine(text("id", 60));
        if (row.status !== "accepted" || !row.fee_cents)
          throw new Denied("This character isn't waiting for payment.", 409);
        const customer = await ensureCustomer(db, owner, email);
        const session = await stripe().checkout.sessions.create(
          {
            customer,
            mode: "payment",
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "usd",
                  unit_amount: row.fee_cents,
                  product_data: {
                    name: `AnUIme creator character: ${row.name}`,
                    description: row.founding
                      ? "Founding creator · everything included"
                      : "Everything included",
                  },
                },
              },
            ],
            metadata: { owner, kind: "creator_fee", character: row.id },
            success_url: origin() + "/account/creator?paid=1",
            cancel_url: origin() + "/account/creator",
          },
          { idempotencyKey: ["creator-fee", row.id, Math.floor(Date.now() / 300_000)].join("-") },
        );
        return json({ url: session.url });
      }

      case "brief": {
        const row = await mine(text("id", 60));
        if (!["paid", "briefed"].includes(row.status))
          throw new Denied("The brief opens once the fee is paid.", 409);
        const brief = {
          look: text("look", 3000),
          personality: text("personality", 3000),
          world: text("world", 3000),
          voice: text("voice", 1000),
          signature: text("signature", 1500),
          references: text("references", 2000),
          avoid: text("avoid", 1000),
          components: text("components", 1500),
        };
        if (brief.look.length < 40 || brief.personality.length < 40)
          throw new Denied("Describe at least the look and the personality in a few sentences.");
        await db
          .from("creator_characters")
          .update({ brief, status: "briefed", updated: new Date().toISOString() })
          .eq("id", row.id)
          .throwOnError();
        if (env.SHOP_CONTACT)
          await mail(
            env.SHOP_CONTACT,
            "Creator brief in: " + row.name,
            origin() + "/account/creator",
          );
        return json({ ok: true });
      }

      case "connect": {
        const country = text("country", 2).toUpperCase();
        const { data: profile } = await db
          .from("creator_profiles")
          .select("*")
          .eq("owner", owner)
          .maybeSingle()
          .throwOnError();
        if (!profile) throw new Denied("Apply as a creator first.", 409);
        let account = profile.stripe_account as string | null;
        if (!account) {
          if (!Object.hasOwn(PAYOUT_COUNTRIES, country))
            throw new Denied(
              "Stripe can't pay out to that country from our account yet. Email us and we'll arrange your payouts by hand.",
            );
          account = (
            await stripe().accounts.create(
              {
                type: "express",
                country,
                email,
                capabilities: { transfers: { requested: true } },
                metadata: { owner },
              },
              { idempotencyKey: "creator-account-" + owner },
            )
          ).id;
          await db
            .from("creator_profiles")
            .update({ stripe_account: account, country })
            .eq("owner", owner)
            .throwOnError();
        }
        const link = await stripe().accountLinks.create({
          account,
          type: "account_onboarding",
          refresh_url: origin() + "/account/creator?connect=retry",
          return_url: origin() + "/account/creator?connect=done",
        });
        return json({ url: link.url });
      }

      case "payouts": {
        const { data: profile } = await db
          .from("creator_profiles")
          .select("stripe_account")
          .eq("owner", owner)
          .maybeSingle()
          .throwOnError();
        if (!profile?.stripe_account) throw new Denied("Set up payouts first.", 409);
        const link = await stripe().accounts.createLoginLink(profile.stripe_account);
        return json({ url: link.url });
      }

      case "listing": {
        const row = await mine(text("id", 60));
        if (!["approved", "live"].includes(row.status))
          throw new Denied("You can set the price once the character passes review.", 409);
        const price = parsePrice(text("price", 12));
        if ("error" in price) throw new Denied(price.error);
        await db
          .from("creator_characters")
          .update({ price_cents: price.cents, updated: new Date().toISOString() })
          .eq("id", row.id)
          .throwOnError();
        return json({ ok: true });
      }

      case "publish": {
        const row = await mine(text("id", 60));
        if (row.status !== "approved")
          throw new Denied("Only an approved character can be published.", 409);
        if (!row.price_cents || !row.slug) throw new Denied("Set a price first.", 409);
        if (!cleanPage(row.page).hero)
          throw new Denied("We're still finishing your character page. We'll email you.", 409);
        const { data: profile } = await db
          .from("creator_profiles")
          .select("stripe_account")
          .eq("owner", owner)
          .single()
          .throwOnError();
        if (!(await refreshPayouts(db, owner, profile.stripe_account)))
          throw new Denied("Finish payout setup with Stripe before you publish.", 409);
        const { data: release } = await db
          .from("shop_releases")
          .select("id")
          .eq("sku", kitSku(row.slug))
          .limit(1)
          .throwOnError();
        if (!release.length)
          throw new Denied("We're still uploading your kit. We'll email you when it's ready.", 409);
        await db
          .from("creator_characters")
          .update({
            status: "live",
            published: row.published ?? new Date().toISOString(),
            updated: new Date().toISOString(),
          })
          .eq("id", row.id)
          .throwOnError();
        await audit(db, owner, "creator.publish", row.id);
        return json({ url: "/creators/" + row.slug });
      }

      case "buy": {
        const slug = text("slug", 60);
        const { data: row } = await db
          .from("creator_characters")
          .select("*")
          .eq("slug", slug)
          .eq("status", "live")
          .maybeSingle()
          .throwOnError();
        if (!row?.price_cents) throw new Denied("This character isn't for sale right now.", 404);
        if (row.owner === owner) throw new Denied("This is your own character.", 409);
        const { data: owned } = await db
          .from("shop_access")
          .select("sku")
          .eq("owner", owner)
          .eq("sku", kitSku(slug))
          .throwOnError();
        if (owned.length)
          throw new Denied("You already own this kit. Find it under Purchases.", 409);
        const visit = (
          body.visit && typeof body.visit === "object" ? body.visit : null
        ) as Visit | null;
        const source = saleSource(visit, slug);
        const customer = await ensureCustomer(db, owner, email);
        const session = await stripe().checkout.sessions.create(
          {
            customer,
            mode: "payment",
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "usd",
                  unit_amount: row.price_cents,
                  product_data: {
                    name: `${row.name} character kit`,
                    description: STANDARD_LICENSE.slice(0, 500),
                  },
                },
              },
            ],
            payment_intent_data: { transfer_group: "creator-" + row.id },
            metadata: {
              owner,
              kind: "creator_sale",
              character: row.id,
              price: String(row.price_cents),
              source,
            },
            success_url: origin() + "/account/purchases?paid=1",
            cancel_url: origin() + "/creators/" + slug,
          },
          {
            idempotencyKey: [
              "creator-sale",
              owner,
              row.id,
              source,
              Math.floor(Date.now() / 300_000),
            ].join("-"),
          },
        );
        return json({ url: session.url });
      }

      case "report": {
        const reason = text("reason", 1500);
        if (reason.length < 10) throw new Denied("Tell us what's wrong in a sentence or two.");
        const { data: row } = await db
          .from("creator_characters")
          .select("id,name")
          .eq("slug", text("slug", 60))
          .maybeSingle()
          .throwOnError();
        if (!row) throw new Denied("That character was not found.", 404);
        await db
          .from("creator_reports")
          .insert({ character: row.id, reporter: owner, reason })
          .throwOnError();
        if (env.SHOP_CONTACT)
          await mail(env.SHOP_CONTACT, "Report on creator character " + row.name, reason);
        return json({ ok: true });
      }

      // ── Admin: review queue ──
      case "queue":
        if (!admin) throw new Denied("Admins only.", 403);
        return json(await adminQueue(db));

      case "decide": {
        if (!admin) throw new Denied("Admins only.", 403);
        const row = await character(db, text("id", 60));
        if (row.status !== "applied") throw new Denied("Already decided.", 409);
        const accept = body.accept === true;
        const fee = feeFor(await foundingTaken(db));
        await db
          .from("creator_characters")
          .update({
            status: accept ? "accepted" : "rejected",
            founding: accept && fee.founding,
            fee_cents: accept ? fee.cents : null,
            notes: text("notes", 2000) || row.notes,
            updated: new Date().toISOString(),
          })
          .eq("id", row.id)
          .throwOnError();
        await audit(db, owner, accept ? "creator.accept" : "creator.reject", row.id);
        const to = (row.application as { email?: string }).email;
        if (to)
          await mail(
            to,
            accept ? `${row.name} is accepted` : `About your ${row.name} application`,
            accept
              ? `Your character was accepted${fee.founding ? " as a founding creator" : ""}. Pay the $${fee.cents / 100} fee to start: ${origin()}/account/creator`
              : `Thank you for applying. We can't take ${row.name} on right now.${text("notes", 2000) ? " " + text("notes", 2000) : ""}`,
          );
        return json({ ok: true });
      }

      case "move": {
        if (!admin) throw new Denied("Admins only.", 403);
        const row = await character(db, text("id", 60));
        const to = text("status", 20) as CreatorStatus;
        if (!STATUSES.includes(to) || !adminCanMove(row.status as CreatorStatus, to))
          throw new Denied(`Can't move from ${row.status} to ${to}.`, 409);
        await db
          .from("creator_characters")
          .update({ status: to, updated: new Date().toISOString() })
          .eq("id", row.id)
          .throwOnError();
        await audit(db, owner, "creator.move", `${row.id} ${row.status}->${to}`);
        return json({ ok: true });
      }

      case "page": {
        if (!admin) throw new Denied("Admins only.", 403);
        const row = await character(db, text("id", 60));
        const wanted = slugify(text("slug", 60) || row.slug || row.name);
        if (!slugAllowed(wanted)) throw new Denied("Pick another page address.");
        const { data: clash } = await db
          .from("creator_characters")
          .select("id")
          .eq("slug", wanted)
          .neq("id", row.id)
          .throwOnError();
        if (clash.length) throw new Denied("That page address is taken.", 409);
        if (row.slug && row.slug !== wanted && ["live", "delisted"].includes(row.status))
          throw new Denied("A published character keeps its address.", 409);
        const page = cleanPage(body.page);
        await db
          .from("creator_characters")
          .update({
            slug: wanted,
            page,
            featured: body.featured === true,
            updated: new Date().toISOString(),
          })
          .eq("id", row.id)
          .throwOnError();
        return json({ slug: wanted, page });
      }

      case "release": {
        if (!admin) throw new Denied("Admins only.", 403);
        const row = await character(db, text("id", 60));
        const path = text("path", 200);
        const version = text("version", 20) || "1.0.0";
        if (!row.slug) throw new Denied("Save the page address first.", 409);
        if (!/^[\w./-]+\.zip$/u.test(path) || path.includes(".."))
          throw new Denied("Give the .zip path inside the premium storage bucket.");
        await db
          .from("shop_releases")
          .insert({ sku: kitSku(row.slug), version, path })
          .throwOnError();
        await audit(db, owner, "creator.release", `${row.slug} ${version}`);
        return json({ ok: true });
      }

      case "review": {
        if (!admin) throw new Denied("Admins only.", 403);
        const row = await character(db, text("id", 60));
        if (row.status !== "review") throw new Denied("Move it to review first.", 409);
        const given = (body.checks && typeof body.checks === "object" ? body.checks : {}) as Record<
          string,
          unknown
        >;
        const checks = Object.fromEntries(
          Object.keys(REVIEW_CHECKS).map((key) => [key, given[key] === true]),
        );
        const passed = reviewPassed(checks);
        const notes = text("notes", 3000);
        await db
          .from("creator_reviews")
          .insert({ character: row.id, reviewer: owner, checks, passed, notes: notes || null })
          .throwOnError();
        await db
          .from("creator_characters")
          .update({
            status: passed ? "approved" : "production",
            notes: notes || row.notes,
            updated: new Date().toISOString(),
          })
          .eq("id", row.id)
          .throwOnError();
        await audit(db, owner, passed ? "creator.approve" : "creator.review-fail", row.id);
        const to = (row.application as { email?: string }).email;
        if (to && passed)
          await mail(
            to,
            `${row.name} passed review`,
            `Set your price and publish: ${origin()}/account/creator`,
          );
        return json({ passed });
      }

      case "release-payouts": {
        if (!admin) throw new Denied("Admins only.", 403);
        return json({ sent: await releaseDue(db) });
      }

      default:
        throw new Denied("Unknown action");
    }
  } catch (error) {
    if (error instanceof Denied) return json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return json({ error: "Invalid request" }, 400);
    if (error instanceof Stripe.errors.StripeError) {
      console.error("Creator Stripe call failed", error.type, error.code);
      return json({ error: "Stripe couldn't do that: " + error.message }, 502);
    }
    console.error("Creator API failed", error instanceof Error ? error.message : "Unknown");
    return json(
      { error: "The creator service is unavailable right now. Try again in a minute." },
      503,
    );
  }
}
