import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { AnuimeMochiBloomInput } from "../../../registry/items/components/anuime-mochi-bloom-input/anuime-mochi-bloom-input";
import { AnuimeMochiDreamLoader } from "../../../registry/items/components/anuime-mochi-dream-loader/anuime-mochi-dream-loader";
import { AnuimeMochiEmptyState } from "../../../registry/items/components/anuime-mochi-empty-state/anuime-mochi-empty-state";
import { AnuimeMochiMagicalReveal } from "../../../registry/items/components/anuime-mochi-magical-reveal/anuime-mochi-magical-reveal";
import { AnuimeMochiOrbitNavigation } from "../../../registry/items/components/anuime-mochi-orbit-navigation/anuime-mochi-orbit-navigation";
import { AnuimeMochiPearlButton } from "../../../registry/items/components/anuime-mochi-pearl-button/anuime-mochi-pearl-button";
import { AnuimeMochiPetalDivider } from "../../../registry/items/components/anuime-mochi-petal-divider/anuime-mochi-petal-divider";
import { AnuimeMochiSuccess } from "../../../registry/items/components/anuime-mochi-success/anuime-mochi-success";
import { AnuimeMochiWishToast } from "../../../registry/items/components/anuime-mochi-wish-toast/anuime-mochi-wish-toast";
import { cssVars, oneOf, PremiumFrame, useToast } from "./premium-frame";

export const reactions = [
  { key: "sparkle", glyph: "✦", label: "Sparkle" },
  { key: "bloom", glyph: "❀", label: "Bloom" },
  { key: "hug", glyph: "♡", label: "Hug" },
] as const;
type ReactionKey = (typeof reactions)[number]["key"];

export interface Member {
  id: string;
  name: string;
  hue: number;
  title: string;
  points: number;
  bio: string;
}
export interface Post {
  id: string;
  author: string;
  text: string;
  at: string;
  counts: Record<ReactionKey, number>;
  mine: ReactionKey[];
}
export interface Achievement {
  id: string;
  title: string;
  description: string;
  goal: number;
  metric: "posts" | "reactions" | "events";
}

export const members: Member[] = [
  {
    id: "emi",
    name: "Emi",
    hue: 330,
    title: "Pixel gardener",
    points: 1280,
    bio: "Draws tiny worlds in 32 colours.",
  },
  {
    id: "kai",
    name: "Kai",
    hue: 200,
    title: "Sunset streamer",
    points: 1140,
    bio: "Hosts the Sunday lo-fi stream.",
  },
  {
    id: "noa",
    name: "Noa",
    hue: 140,
    title: "Tea historian",
    points: 960,
    bio: "Collects stories about every leaf.",
  },
  {
    id: "ren",
    name: "Ren",
    hue: 40,
    title: "Lantern maker",
    points: 720,
    bio: "Builds paper lanterns for every festival.",
  },
];
export const achievements: Achievement[] = [
  {
    id: "first-post",
    title: "First whisper",
    description: "Share your first post.",
    goal: 1,
    metric: "posts",
  },
  {
    id: "kind-heart",
    title: "Kind heart",
    description: "React to three posts.",
    goal: 3,
    metric: "reactions",
  },
  {
    id: "party-goer",
    title: "Party goer",
    description: "RSVP to two events.",
    goal: 2,
    metric: "events",
  },
];
const initialPosts: Post[] = [
  {
    id: "p1",
    author: "emi",
    text: "Finished the moonlit tea house! Share your pixel art below ✿",
    at: "2 min ago",
    counts: { sparkle: 12, bloom: 8, hug: 3 },
    mine: [],
  },
  {
    id: "p2",
    author: "kai",
    text: "Stream begins at sunset. Bring a warm drink and a project you want to finish.",
    at: "1 h ago",
    counts: { sparkle: 5, bloom: 2, hug: 9 },
    mine: [],
  },
];
const events = [
  { id: "sketch-jam", title: "Sketch jam", when: "Sat · 18:00", host: "emi", spots: 20 },
  { id: "sunset-stream", title: "Sunset stream", when: "Sun · 19:30", host: "kai", spots: 50 },
  { id: "lantern-night", title: "Lantern night", when: "Fri · 20:00", host: "ren", spots: 12 },
];
const interests = ["Pixel art", "Music", "Tea", "Writing", "Games", "Crafts"];

const pages = ["feed", "events", "members", "achievements"] as const;
type Page = (typeof pages)[number];
const pearls = Array.from({ length: 14 }, (_, i) => i);

/** Progress for an achievement from the visitor's activity; pure, so it is easy to test. */
export function achievementProgress(
  achievement: Achievement,
  activity: { posts: number; reactions: number; events: number },
) {
  return Math.min(1, activity[achievement.metric] / achievement.goal);
}

function Avatar({ member, size = 40 }: { member: Pick<Member, "name" | "hue">; size?: number }) {
  return (
    <span
      className="mc-avatar"
      aria-hidden="true"
      style={{ ...cssVars({ "--mc-hue": member.hue }), width: size, height: size }}
    >
      {member.name[0]}
    </span>
  );
}

function Onboarding({
  onDone,
}: {
  onDone: (profile: { name: string; picks: string[]; hue: number }) => void;
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [picks, setPicks] = useState<string[]>([]);
  const [hue, setHue] = useState(300);
  const [error, setError] = useState("");
  const next = (event: FormEvent) => {
    event.preventDefault();
    if (step === 0 && !name.trim()) return setError("Choose a name the club will see.");
    if (step === 1 && picks.length === 0) return setError("Pick at least one thing you love.");
    setError("");
    if (step === 2) return onDone({ name: name.trim(), picks, hue });
    return setStep(step + 1);
  };
  return (
    <form className="mc-onboarding" onSubmit={next} aria-labelledby="mc-onboarding-title">
      <p className="mc-eyebrow">Step {step + 1} of 3</p>
      <h2 id="mc-onboarding-title">
        {["Welcome to the dream club", "What makes you glow?", "Choose your aura"][step]}
      </h2>
      <div className="mc-steps" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} data-done={i <= step || undefined} />
        ))}
      </div>
      <AnuimeMochiMagicalReveal key={step}>
        {step === 0 && (
          <AnuimeMochiBloomInput
            label="Display name"
            value={name}
            maxLength={24}
            error={error || undefined}
            onChange={(event) => setName(event.target.value)}
          />
        )}
        {step === 1 && (
          <fieldset className="mc-chips">
            <legend>Interests</legend>
            {interests.map((interest) => (
              <label key={interest}>
                <input
                  type="checkbox"
                  checked={picks.includes(interest)}
                  onChange={() =>
                    setPicks((current) =>
                      current.includes(interest)
                        ? current.filter((x) => x !== interest)
                        : [...current, interest],
                    )
                  }
                />
                {interest}
              </label>
            ))}
            {error && <p role="alert">{error}</p>}
          </fieldset>
        )}
        {step === 2 && (
          <div className="mc-aura">
            <Avatar member={{ name: name || "?", hue }} size={72} />
            <label>
              Aura colour
              <input
                type="range"
                min={0}
                max={359}
                value={hue}
                onChange={(event) => setHue(Number(event.target.value))}
              />
            </label>
          </div>
        )}
      </AnuimeMochiMagicalReveal>
      <div className="mc-row">
        {step > 0 && (
          <AnuimeMochiPearlButton type="button" variant="soft" onClick={() => setStep(step - 1)}>
            Back
          </AnuimeMochiPearlButton>
        )}
        <AnuimeMochiPearlButton type="submit">
          {step === 2 ? "Join the club" : "Continue"}
        </AnuimeMochiPearlButton>
      </div>
    </form>
  );
}

export function MochiCommunity() {
  const [profile, setProfile] = useState<{ name: string; picks: string[]; hue: number } | null>(
    null,
  );
  const [page, setPage] = useState<Page>("feed");
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState("");
  const [rsvps, setRsvps] = useState<string[]>([]);
  const [reacted, setReacted] = useState(0);
  const [posted, setPosted] = useState(0);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [celebrate, setCelebrate] = useState<Achievement | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [toast, showToast, dismiss] = useToast<{ title: string; description?: string }>();
  const celebrationTimer = useRef(0);

  const check = (activity: { posts: number; reactions: number; events: number }) => {
    for (const a of achievements)
      if (!unlocked.includes(a.id) && achievementProgress(a, activity) >= 1) {
        setUnlocked((current) => [...current, a.id]);
        setCelebrate(a);
        window.clearTimeout(celebrationTimer.current);
        celebrationTimer.current = window.setTimeout(() => setCelebrate(null), 2600);
        showToast({ title: `Achievement unlocked: ${a.title}`, description: a.description });
        return;
      }
  };
  const activity = { posts: posted, reactions: reacted, events: rsvps.length };

  if (!profile)
    return (
      <PremiumFrame character="mochi" title="Mochi community hub">
        <Onboarding
          onDone={(p) => {
            setProfile(p);
            showToast({ title: `Welcome, ${p.name}!`, description: "Say hello in the feed." });
          }}
        />
        {toast && (
          <div className="premium-toast">
            <AnuimeMochiWishToast
              title={toast.title}
              description={toast.description}
              onDismiss={dismiss}
            />
          </div>
        )}
      </PremiumFrame>
    );

  const me: Member = {
    id: "me",
    name: profile.name,
    hue: profile.hue,
    title: "New dreamer",
    points: 40 * posted + 10 * reacted + 25 * rsvps.length,
    bio: profile.picks.join(" · "),
  };
  const everyone = [...members, me].toSorted((a, b) => b.points - a.points);
  const find = (id: string) => (id === "me" ? me : (members.find((m) => m.id === id) ?? me));

  const react = (id: string, key: ReactionKey) => {
    const target = posts.find((post) => post.id === id);
    if (!target) return;
    const has = target.mine.includes(key);
    setPosts((current) =>
      current.map((post) =>
        post.id !== id
          ? post
          : {
              ...post,
              counts: { ...post.counts, [key]: post.counts[key] + (has ? -1 : 1) },
              mine: has ? post.mine.filter((k) => k !== key) : [...post.mine, key],
            },
      ),
    );
    if (!has) {
      const next = reacted + 1;
      setReacted(next);
      check({ ...activity, reactions: next });
    }
  };
  const share = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setPosts((current) => [
      {
        id: `p${Date.now()}`,
        author: "me",
        text,
        at: "just now",
        counts: { sparkle: 0, bloom: 0, hug: 0 },
        mine: [],
      },
      ...current,
    ]);
    setDraft("");
    const next = posted + 1;
    setPosted(next);
    check({ ...activity, posts: next });
  };
  const rsvp = (id: string) => {
    const going = rsvps.includes(id);
    const next = going ? rsvps.filter((x) => x !== id) : [...rsvps, id];
    setRsvps(next);
    showToast({
      title: going ? "RSVP cancelled" : "You're going!",
      description: events.find((e) => e.id === id)?.title,
    });
    if (!going) check({ ...activity, events: next.length });
  };

  return (
    <PremiumFrame character="mochi" title="Mochi community hub">
      <div className="mc">
        <header className="mc-header">
          <strong className="mc-logo">Moonlit Club</strong>
          <AnuimeMochiOrbitNavigation
            aria-label="Community"
            value={page}
            onValueChange={(value) => {
              setPage(oneOf(pages, value) ?? "feed");
              setMember(null);
            }}
            items={[
              { value: "feed", label: "Feed" },
              { value: "events", label: "Events" },
              { value: "members", label: "Members" },
              { value: "achievements", label: "Achievements" },
            ]}
          />
          <span className="mc-me">
            <Avatar member={me} size={32} />
            <span>{me.points} pts</span>
          </span>
        </header>
        {page === "feed" && (
          <section aria-labelledby="mc-feed">
            <h2 id="mc-feed">Community feed</h2>
            <form className="mc-compose" onSubmit={share}>
              <AnuimeMochiBloomInput
                label="Share a thought"
                value={draft}
                maxLength={280}
                hint={`${280 - draft.length} characters left`}
                onChange={(event) => setDraft(event.target.value)}
              />
              <AnuimeMochiPearlButton type="submit" disabled={!draft.trim()}>
                Post
              </AnuimeMochiPearlButton>
            </form>
            <ul className="mc-posts">
              {posts.map((post) => {
                const author = find(post.author);
                return (
                  <li key={post.id} className="mc-post">
                    <Avatar member={author} />
                    <div>
                      <p className="mc-post-meta">
                        <strong>{author.name}</strong> · {post.at}
                      </p>
                      <p>{post.text}</p>
                      <div
                        className="mc-reactions"
                        role="group"
                        aria-label={`React to ${author.name}'s post`}
                      >
                        {reactions.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            aria-pressed={post.mine.includes(r.key)}
                            aria-label={`${r.label}, ${post.counts[r.key]}`}
                            onClick={() => react(post.id, r.key)}
                          >
                            <span aria-hidden="true">{r.glyph}</span> {post.counts[r.key]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {loadingMore ? (
              <AnuimeMochiDreamLoader label="Gathering older posts" />
            ) : (
              <AnuimeMochiPearlButton
                variant="soft"
                onClick={() => {
                  setLoadingMore(true);
                  window.setTimeout(() => {
                    setLoadingMore(false);
                    showToast({
                      title: "You're all caught up",
                      description: "No older posts yet.",
                    });
                  }, 900);
                }}
              >
                Load older posts
              </AnuimeMochiPearlButton>
            )}
          </section>
        )}
        {page === "events" && (
          <section aria-labelledby="mc-events">
            <h2 id="mc-events">Upcoming events</h2>
            <ul className="mc-events">
              {events.map((event) => {
                const going = rsvps.includes(event.id);
                return (
                  <li key={event.id}>
                    <p className="mc-eyebrow">{event.when}</p>
                    <h3>{event.title}</h3>
                    <p>
                      Hosted by {find(event.host).name} · {event.spots - (going ? 1 : 0)} spots left
                    </p>
                    <AnuimeMochiPearlButton
                      variant={going ? "soft" : "solid"}
                      aria-pressed={going}
                      onClick={() => rsvp(event.id)}
                    >
                      {going ? "Going ✓" : "RSVP"}
                    </AnuimeMochiPearlButton>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {page === "members" &&
          (member ? (
            <AnuimeMochiMagicalReveal key={member.id}>
              <article className="mc-profile">
                <Avatar member={member} size={88} />
                <h2>{member.name}</h2>
                <p className="mc-eyebrow">{member.title}</p>
                <p>{member.bio || "Still settling in."}</p>
                <p>{member.points} points</p>
                <AnuimeMochiPearlButton variant="soft" onClick={() => setMember(null)}>
                  All members
                </AnuimeMochiPearlButton>
              </article>
            </AnuimeMochiMagicalReveal>
          ) : (
            <section aria-labelledby="mc-board">
              <h2 id="mc-board">Leaderboard</h2>
              <ol className="mc-board">
                {everyone.map((m, i) => (
                  <li key={m.id} data-me={m.id === "me" || undefined}>
                    <span className="mc-rank">{i + 1}</span>
                    <Avatar member={m} />
                    <button type="button" onClick={() => setMember(m)}>
                      {m.name}
                      <small>{m.title}</small>
                    </button>
                    <span>{m.points}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        {page === "achievements" && (
          <section aria-labelledby="mc-ach">
            <h2 id="mc-ach">Achievements</h2>
            {achievements.length === 0 ? (
              <AnuimeMochiEmptyState title="No achievements yet" />
            ) : (
              <ul className="mc-achievements">
                {achievements.map((a) => {
                  const progress = achievementProgress(a, activity);
                  return (
                    <li key={a.id} data-unlocked={unlocked.includes(a.id) || undefined}>
                      <h3>{a.title}</h3>
                      <p>{a.description}</p>
                      <progress max={1} value={progress} aria-label={`${a.title} progress`} />
                      <small>
                        {unlocked.includes(a.id) ? "Unlocked" : `${Math.round(progress * 100)}%`}
                      </small>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
        <AnuimeMochiPetalDivider label="Be kind · Be curious" />
        {celebrate && (
          <div className="mc-celebrate" aria-hidden="true">
            {pearls.map((i) => (
              <span key={i} style={cssVars({ "--i": i })} />
            ))}
            <AnuimeMochiSuccess label={celebrate.title} />
          </div>
        )}
        {toast && (
          <div className="premium-toast">
            <AnuimeMochiWishToast
              title={toast.title}
              description={toast.description}
              tone="success"
              onDismiss={dismiss}
            />
          </div>
        )}
      </div>
    </PremiumFrame>
  );
}
