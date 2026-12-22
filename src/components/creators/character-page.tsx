import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

import { loginUrl, post, useSession } from "@/account/client";
import type { PublicCreatorCharacter } from "@/creators/public.server";
import { rememberVisit, visitFor } from "@/creators/visit";

import "./creators.css";

export function CreatorCharacterPage({ character }: { character: PublicCreatorCharacter }) {
  useEffect(() => rememberVisit(location.search), []);
  const state = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { page } = character;

  async function buy() {
    if (state.status !== "in") {
      location.assign(loginUrl(`/creators/${character.slug}`));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { url } = await post<{ url: string }>("/api/creators", {
        action: "buy",
        slug: character.slug,
        visit: visitFor(character.slug),
      });
      location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout is unavailable. Try again.");
      setBusy(false);
    }
  }

  const bible = [
    ["Personality", page.personality],
    ["World", page.world],
    ["Voice", page.voice],
  ].filter((entry): entry is [string, string] => !!entry[1]);

  return (
    <main className="cr cr-char" style={{ "--char-accent": page.accent } as CSSProperties}>
      <div className="cr-wrap">
        <section className="cr-char-hero" data-enter>
          <div>
            <p className="page-eyebrow">Creator character · by {character.creator}</p>
            <h1>{character.name}</h1>
            {page.tagline && <p className="cr-lede">{page.tagline}</p>}
            <div className="cr-badges">
              {character.founding && (
                <span className="cr-badge" data-tone="accent">
                  Founding creator
                </span>
              )}
              <span className="cr-badge">Component kit + theme</span>
              <span className="cr-badge">Drawn poses and powers</span>
            </div>
            <p className="cr-price">${(character.priceCents / 100).toLocaleString("en-US")}</p>
            <div className="cr-actions">
              <button
                type="button"
                className="cr-btn primary"
                disabled={busy}
                onClick={() => void buy()}
              >
                {busy ? "Opening checkout…" : `Buy the ${character.name} kit`}
              </button>
              <a className="cr-btn" href="#license">
                Read the license
              </a>
            </div>
            <p className="cr-status" role="status" data-tone={error ? "error" : undefined}>
              {error}
            </p>
          </div>
          <div className="cr-char-art">
            <img src={page.hero} alt={`${character.name}, by ${character.creator}`} />
          </div>
        </section>

        {(page.story || bible.length > 0) && (
          <section>
            <p className="page-eyebrow">Who {character.name} is</p>
            <h2>The story behind {character.name}.</h2>
            {page.story && <p className="cr-story">{page.story}</p>}
            {bible.length > 0 && (
              <div className="cr-bible">
                {bible.map(([title, body]) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {!!page.gallery?.length && (
          <section>
            <p className="page-eyebrow">Reference sheets</p>
            <h2>{character.name} from every side.</h2>
            <div className="cr-gallery">
              {page.gallery.map((src, i) => (
                <figure key={src}>
                  <img src={src} alt={`${character.name} reference ${i + 1}`} loading="lazy" />
                </figure>
              ))}
            </div>
          </section>
        )}

        <section id="license" className="cr-included">
          <div>
            <p className="page-eyebrow">In the kit</p>
            <h2>What you get with {character.name}.</h2>
            <ul className="cr-list">
              {page.includes?.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: 22, fontWeight: 650 }}>License</h3>
            <p className="cr-story" style={{ fontSize: 16 }}>
              {character.license}
            </p>
            {character.creatorBio && (
              <>
                <h3 style={{ fontSize: 22, fontWeight: 650, marginTop: 28 }}>
                  About {character.creator}
                </h3>
                <p className="cr-story" style={{ fontSize: 16 }}>
                  {character.creatorBio}
                </p>
              </>
            )}
            <Report slug={character.slug} signedIn={state.status === "in"} />
          </div>
        </section>
      </div>
    </main>
  );
}

function Report({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  if (!signedIn)
    return (
      <p className="cr-muted" style={{ marginTop: 28, fontSize: 14 }}>
        Think this copies someone else's character?{" "}
        <a href={loginUrl(`/creators/${slug}`)} style={{ textDecoration: "underline" }}>
          Sign in to report it
        </a>
        .
      </p>
    );
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("reason");
    const reason = typeof value === "string" ? value : "";
    try {
      await post("/api/creators", { action: "report", slug, reason });
      setMessage("Thanks. We review every report.");
      setOpen(false);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not send the report.");
    }
  }
  return (
    <div style={{ marginTop: 28 }}>
      {open ? (
        <form className="cr-form" onSubmit={(e) => void send(e)}>
          <label>
            What's wrong?
            <textarea name="reason" required minLength={10} maxLength={1500} />
          </label>
          <button type="submit" className="cr-btn">
            Send report
          </button>
        </form>
      ) : (
        <button type="button" className="cr-btn" onClick={() => setOpen(true)}>
          Report this character
        </button>
      )}
      <p className="cr-status" role="status">
        {message}
      </p>
    </div>
  );
}
