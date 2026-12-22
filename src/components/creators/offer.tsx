import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { loginUrl, post, useSession } from "@/account/client";
import {
  CREATOR_FEE_CENTS,
  CREATOR_SHARE,
  CREATOR_SHARE_MARKETED,
  FOUNDING_FEE_CENTS,
  FOUNDING_SLOTS,
  INCLUDED,
  MIN_PRICE_CENTS,
  PAYOUT_HOLD_DAYS,
} from "@/creators/catalog";
import type { PublicCreatorCharacter } from "@/creators/public.server";
import { rememberVisit } from "@/creators/visit";
import { characterIds, characterSystems } from "@/lib/anuime/characters";
import { characterCutout, conceptArt } from "@/lib/anuime/concept-art";

import { CreatorCard } from "./card";

import "./creators.css";

const dollars = (cents: number) => "$" + (cents / 100).toLocaleString("en-US");

export function CreatorsOffer({
  characters,
  foundingLeft,
}: {
  characters: PublicCreatorCharacter[];
  foundingLeft: number;
}) {
  useEffect(() => rememberVisit(location.search), []);
  const founding = foundingLeft > 0;
  const fee = founding ? FOUNDING_FEE_CENTS : CREATOR_FEE_CENTS;

  return (
    <main className="cr">
      <div className="cr-wrap">
        <section className="cr-hero" data-enter>
          <div>
            <p className="page-eyebrow">AnUIme creators</p>
            <h1>Your own anime character, built with us and sold on AnUIme.</h1>
            <p className="cr-lede">
              Pay once. We design your character, draw its poses and powers, build its component kit
              and give it a page. You set the price and keep {CREATOR_SHARE}% of every sale.
            </p>
            <div className="cr-fact">
              <span>
                <b>{dollars(CREATOR_FEE_CENTS)}</b>one time, everything included
              </span>
              <span>
                <b>{CREATOR_SHARE}%</b>of each sale is yours
              </span>
              {founding && (
                <span>
                  <b>
                    {foundingLeft} of {FOUNDING_SLOTS}
                  </b>
                  founding spots left at {dollars(FOUNDING_FEE_CENTS)}
                </span>
              )}
            </div>
            <div className="cr-actions">
              <a className="cr-btn primary" href="#apply">
                Apply for {founding ? "a founding spot" : "the waitlist"}
                <IconArrowRight size={18} aria-hidden />
              </a>
              <a className="cr-btn" href="#included">
                See what's included
              </a>
            </div>
          </div>
          <div className="cr-cast">
            {characterIds.map((id) => (
              <img
                key={id}
                src={characterCutout(id)}
                alt={characterSystems[id].keyArt.alt}
                data-character={id}
              />
            ))}
          </div>
        </section>

        <section id="included" className="cr-included">
          <div>
            <p className="page-eyebrow">One tier, everything in it</p>
            <h2>The same production Kira, Mochi and Atlas got.</h2>
            <ul className="cr-list">
              {INCLUDED.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="cr-sheet">
            <img
              src={conceptArt.kira.scene.night}
              alt="Kira at night, facing forward in her black high-collared coat"
              width={1376}
              height={576}
              loading="lazy"
            />
          </div>
        </section>

        <section>
          <p className="page-eyebrow">How it works</p>
          <h2>From idea to a live character page in four steps.</h2>
          <ol className="cr-steps">
            <li>
              <b>Apply</b>Tell us who you are, who follows you and the character you have in mind.
            </li>
            <li>
              <b>Pay and brief</b>Once accepted, pay {dollars(fee)} and write the brief: look,
              personality, world and voice.
            </li>
            <li>
              <b>We build, you approve</b>Reference sheets first, then the poses, powers, components
              and story. Every character passes our review and originality check.
            </li>
            <li>
              <b>Price and publish</b>Connect Stripe for payouts, set your price and go live with
              homepage promotion.
            </li>
          </ol>
        </section>

        <section>
          <p className="page-eyebrow">Your share</p>
          <h2>You keep most of every sale.</h2>
          <div className="cr-split">
            <div>
              <b>{CREATOR_SHARE}%</b>
              <p>Of each sale goes to you, including every buyer you bring with your own link.</p>
            </div>
            <div>
              <b>{CREATOR_SHARE_MARKETED}%</b>
              <p>
                When our marketing brought the buyer: our ads, newsletter or homepage features in
                the last 30 days.
              </p>
            </div>
            <div>
              <b>{PAYOUT_HOLD_DAYS} days</b>
              <p>
                After each sale your share is paid to your bank through Stripe, once the refund
                window has passed.
              </p>
            </div>
          </div>
        </section>

        {characters.length > 0 && (
          <section>
            <p className="page-eyebrow">Live now</p>
            <h2>Characters by our creators.</h2>
            <div className="cr-grid">
              {characters.map((c) => (
                <CreatorCard key={c.slug} character={c} />
              ))}
            </div>
          </section>
        )}

        <section id="apply" className="cr-apply">
          <div>
            <p className="page-eyebrow">{founding ? "Founding creators" : "Waitlist"}</p>
            <h2>Apply for your character.</h2>
            <p className="cr-lede">
              {founding
                ? `The first ${FOUNDING_SLOTS} accepted creators pay ${dollars(FOUNDING_FEE_CENTS)} instead of ${dollars(CREATOR_FEE_CENTS)} and get a Founding creator badge.`
                : `Founding spots are gone. Apply now and we'll invite you as places open, at ${dollars(CREATOR_FEE_CENTS)}.`}{" "}
              You pay nothing until we accept you.
            </p>
            <div className="cr-faq">
              <details>
                <summary>Who owns the character?</summary>
                <p>
                  You do. AnUIme gets the right to host, sell and promote it. Its design is yours
                  alone: we never reuse it for anyone else.
                </p>
              </details>
              <details>
                <summary>What can I charge?</summary>
                <p>
                  Any whole-dollar price from {dollars(MIN_PRICE_CENTS)}. Buyers get a standard
                  license for one end product, like our own templates.
                </p>
              </details>
              <details>
                <summary>Where can you pay me?</summary>
                <p>
                  Stripe pays creators in the US, UK, Canada, Australia, Singapore, Switzerland and
                  most of Europe. If you live elsewhere, including India, apply anyway: we arrange
                  those payouts with you directly.
                </p>
              </details>
              <details>
                <summary>What if my character copies an existing one?</summary>
                <p>
                  It won't go live. Every character passes an originality and trademark check, and
                  anything that copies an existing anime, game or brand character is turned down.
                </p>
              </details>
            </div>
          </div>
          <ApplyForm />
        </section>
      </div>
    </main>
  );
}

function ApplyForm() {
  const state = useSession();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: "" });
  const [done, setDone] = useState(false);

  if (state.status === "out" || state.status === "off")
    return (
      <div className="cr-form">
        <p>Sign in first, so we can reach you about your application.</p>
        <a className="cr-btn primary" href={loginUrl("/creators#apply")}>
          Sign in to apply
        </a>
      </div>
    );

  if (done)
    return (
      <div className="cr-form">
        <h3 style={{ fontSize: 22, fontWeight: 650 }}>Application received.</h3>
        <p className="cr-muted">
          We read every application and reply by email, usually within a week. You can follow it in
          your account.
        </p>
        <Link className="cr-btn primary" to="/account/creator">
          Open your creator dashboard
        </Link>
      </div>
    );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === "string" ? value : "";
    };
    setBusy(true);
    setStatus({ text: "" });
    try {
      await post("/api/creators", {
        action: "apply",
        displayName: field("displayName"),
        bio: field("bio"),
        name: field("name"),
        idea: field("idea"),
        audience: field("audience"),
        links: field("links"),
        references: field("references"),
        agree: form.get("agree") === "on",
      });
      setDone(true);
    } catch (e) {
      setStatus({ text: e instanceof Error ? e.message : "Something went wrong.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="cr-form" onSubmit={(e) => void submit(e)}>
      <label>
        Your creator name
        <input name="displayName" required maxLength={60} />
      </label>
      <label>
        A line about you <small>Shown on your character page</small>
        <input name="bio" maxLength={600} />
      </label>
      <label>
        Your audience <small>Where people follow you, and roughly how many</small>
        <input name="audience" maxLength={600} required />
      </label>
      <label>
        Links <small>Your channel, social profiles or portfolio</small>
        <input name="links" maxLength={600} />
      </label>
      <label>
        Character name
        <input name="name" required maxLength={60} />
      </label>
      <label>
        The idea <small>Who they are, how they look, what they do</small>
        <textarea name="idea" required minLength={40} maxLength={3000} />
      </label>
      <label>
        References <small>Optional: links to your own sketches or mood images</small>
        <textarea name="references" maxLength={1200} />
      </label>
      <label className="cr-check">
        <input type="checkbox" name="agree" required />
        The character is my own idea, not based on an existing anime, game or brand character, and
        any art I send is mine.
      </label>
      <button type="submit" className="cr-btn primary" disabled={busy}>
        {busy ? "Sending…" : "Send application"}
      </button>
      <p className="cr-status" role="status" data-tone={status.error ? "error" : undefined}>
        {status.text}
      </p>
    </form>
  );
}
