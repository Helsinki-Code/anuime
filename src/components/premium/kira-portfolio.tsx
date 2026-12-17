import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { AnuimeKiraBladeButton } from "../../../registry/items/components/anuime-kira-blade-button/anuime-kira-blade-button";
import { AnuimeKiraBladeReveal } from "../../../registry/items/components/anuime-kira-blade-reveal/anuime-kira-blade-reveal";
import { AnuimeKiraEmptyState } from "../../../registry/items/components/anuime-kira-empty-state/anuime-kira-empty-state";
import { AnuimeKiraKatanaDivider } from "../../../registry/items/components/anuime-kira-katana-divider/anuime-kira-katana-divider";
import { AnuimeKiraSignalInput } from "../../../registry/items/components/anuime-kira-signal-input/anuime-kira-signal-input";
import { AnuimeKiraSignalToast } from "../../../registry/items/components/anuime-kira-signal-toast/anuime-kira-signal-toast";
import { AnuimeKiraSlashNavigation } from "../../../registry/items/components/anuime-kira-slash-navigation/anuime-kira-slash-navigation";
import { AnuimeKiraTextReveal } from "../../../registry/items/components/anuime-kira-text-reveal/anuime-kira-text-reveal";
import { cssVars, oneOf, PremiumFrame, useToast } from "./premium-frame";

export interface PortfolioProject {
  slug: string;
  title: string;
  discipline: "Identity" | "Product" | "Motion";
  year: number;
  client: string;
  summary: string;
  hue: number;
  challenge: string;
  approach: string[];
  outcome: { label: string; value: string }[];
}

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "night-signal",
    title: "Night Signal",
    discipline: "Identity",
    year: 2026,
    client: "Late-night radio collective",
    summary: "An angular mark built from the pulse of a night broadcast.",
    hue: 190,
    challenge:
      "Twelve volunteer hosts, no shared look, and a station that only exists after midnight.",
    approach: [
      "Recorded a full night of the broadcast and traced its loudness into a single waveform.",
      "Cut the waveform into a slash mark that works at 16 pixels and on a forty-metre banner.",
      "Built a toolkit so every host can make a show poster in under five minutes.",
    ],
    outcome: [
      { label: "Hosts using the kit", value: "12 / 12" },
      { label: "Poster turnaround", value: "−80%" },
      { label: "New listeners", value: "+34%" },
    ],
  },
  {
    slug: "fold",
    title: "Fold",
    discipline: "Product",
    year: 2025,
    client: "Independent reading app",
    summary: "A reading room that remembers the last passage you read.",
    hue: 280,
    challenge: "Readers lost their place across devices and abandoned long essays halfway.",
    approach: [
      "Interviewed twenty readers about where and when they read long-form work.",
      "Designed a passage bookmark that follows you between phone, tablet and desktop.",
      "Prototyped the transition so returning feels like opening a folded page.",
    ],
    outcome: [
      { label: "Essays finished", value: "+41%" },
      { label: "Return visits", value: "3.2× / week" },
      { label: "App rating", value: "4.8" },
    ],
  },
  {
    slug: "horizon",
    title: "Horizon",
    discipline: "Identity",
    year: 2025,
    client: "Expedition field journal",
    summary: "A field journal with a different route mark for each expedition.",
    hue: 30,
    challenge: "Each expedition team wanted its own identity without fragmenting the brand.",
    approach: [
      "Created a grid of compass bearings that generates a unique route mark per trip.",
      "Paired the marks with a rugged, condensed type family for printed journals.",
      "Shipped a generator teams run themselves before departure.",
    ],
    outcome: [
      { label: "Route marks issued", value: "57" },
      { label: "Print runs", value: "9" },
      { label: "Brand reviews needed", value: "0" },
    ],
  },
  {
    slug: "afterimage",
    title: "Afterimage",
    discipline: "Motion",
    year: 2026,
    client: "Film festival title sequence",
    summary: "A ninety-second title sequence cut entirely on the beat.",
    hue: 330,
    challenge: "Introduce forty films in ninety seconds without a single title feeling rushed.",
    approach: [
      "Mapped every film to one frame and one colour, then cut on the score's downbeats.",
      "Used a single diagonal wipe so each cut reads as one continuous gesture.",
      "Delivered cinema, social and lobby-loop versions from one project file.",
    ],
    outcome: [
      { label: "Films introduced", value: "40" },
      { label: "Runtime", value: "90 s" },
      { label: "Festival award", value: "Best titles" },
    ],
  },
];

export const portfolioArticles = [
  {
    slug: "cutting-on-the-beat",
    title: "Cutting on the beat",
    minutes: 6,
    excerpt: "Why every transition in a portfolio should land on something.",
    body: [
      "A transition is a promise that the next thing matters. When it lands on a beat, the promise is kept.",
      "I plan portfolio transitions like a title sequence: one gesture, one direction, and a clear landing frame.",
      "The rule I keep coming back to is simple. If you cannot describe the cut in one verb, it is two cuts.",
    ],
  },
  {
    slug: "marks-that-scale",
    title: "Marks that survive 16 pixels",
    minutes: 4,
    excerpt: "Testing an identity at favicon size before anything else.",
    body: [
      "Every mark I design starts as a 16 pixel square. If it reads there, it reads everywhere.",
      "Large applications forgive detail. Tiny ones expose structure, so I design the structure first.",
    ],
  },
];

const pages = ["work", "case", "writing", "contact"] as const;
type Page = (typeof pages)[number];
function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}
const disciplines = ["All", "Identity", "Product", "Motion"] as const;

/** Signal Cut: a diagonal wipe between pages. Reduced motion swaps it for an instant change. */
function useSignalCut(key: string) {
  const [cutting, setCutting] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    setCutting(true);
    const timer = window.setTimeout(() => setCutting(false), 420);
    return () => window.clearTimeout(timer);
  }, [key]);
  return cutting;
}

function ProjectArt({ project, large = false }: { project: PortfolioProject; large?: boolean }) {
  return (
    <div
      className="kp-art"
      data-large={large || undefined}
      style={cssVars({ "--kp-hue": project.hue })}
      aria-hidden="true"
    >
      <span>{project.title.slice(0, 2)}</span>
    </div>
  );
}

export function KiraPortfolio() {
  const [page, setPage] = useState<Page>("work");
  const [filter, setFilter] = useState<(typeof disciplines)[number]>("All");
  const [project, setProject] = useState(portfolioProjects[0]);
  const [article, setArticle] = useState<(typeof portfolioArticles)[number] | null>(null);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, showToast, dismiss] = useToast<{ title: string; tone: "success" | "error" }>();
  const cutting = useSignalCut(page + project.slug + (article?.slug ?? ""));
  const heading = useRef<HTMLHeadingElement>(null);
  const go = (next: Page) => {
    setPage(next);
    setArticle(null);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const open = (next: PortfolioProject) => {
    setProject(next);
    go("case");
  };
  const visible = portfolioProjects.filter((p) => filter === "All" || p.discipline === filter);
  const index = portfolioProjects.indexOf(project);
  const nextProject = portfolioProjects[(index + 1) % portfolioProjects.length];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    const name = field(data, "name");
    const email = field(data, "email");
    const message = field(data, "message");
    if (!name) next.name = "Tell me who you are.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      next.email = "Use an email address I can reply to.";
    if (message.length < 20) next.message = "A sentence or two about the project, please.";
    setErrors(next);
    if (Object.keys(next).length) {
      showToast({ title: "Check the highlighted fields", tone: "error" });
      return;
    }
    setSending(true);
    const form = event.currentTarget;
    window.setTimeout(() => {
      setSending(false);
      form.reset();
      showToast({ title: `Message sent. Talk soon, ${name}.`, tone: "success" });
    }, 900);
  };

  return (
    <PremiumFrame character="kira" title="Kira creator portfolio">
      <div className="kp" data-cutting={cutting || undefined}>
        <header className="kp-header">
          <button type="button" className="kp-logo" onClick={() => go("work")}>
            REN / KAGE
          </button>
          <AnuimeKiraSlashNavigation
            aria-label="Portfolio"
            value={page === "case" ? "work" : page}
            onValueChange={(value) => go(oneOf(pages, value) ?? "work")}
            items={[
              { value: "work", label: "Work" },
              { value: "writing", label: "Writing" },
              { value: "contact", label: "Contact" },
            ]}
          />
        </header>
        <span className="kp-cut" aria-hidden="true" />
        <main className="kp-page">
          {page === "work" && (
            <>
              <p className="kp-eyebrow">Independent design practice · Tokyo / remote</p>
              <h2 ref={heading} tabIndex={-1} className="kp-display">
                <AnuimeKiraTextReveal>Identity, product and motion</AnuimeKiraTextReveal>
              </h2>
              <AnuimeKiraKatanaDivider label={`Selected work · ${visible.length}`} />
              <div className="kp-filters" role="group" aria-label="Filter projects">
                {disciplines.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={filter === d}
                    onClick={() => setFilter(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
              {visible.length === 0 ? (
                <AnuimeKiraEmptyState
                  title="No projects here yet"
                  description="Try another discipline."
                />
              ) : (
                <ul className="kp-grid">
                  {visible.map((p) => (
                    <li key={p.slug}>
                      <button
                        type="button"
                        className="kp-card"
                        onClick={() => open(p)}
                        aria-label={`${p.title}, ${p.discipline} ${p.year}. Open case study`}
                      >
                        <ProjectArt project={p} />
                        <span className="kp-card-meta">
                          {p.discipline} · {p.year}
                        </span>
                        <strong>{p.title}</strong>
                        <span>{p.summary}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {page === "case" && (
            <article className="kp-case">
              <AnuimeKiraBladeReveal key={project.slug}>
                <ProjectArt project={project} large />
                <p className="kp-eyebrow">
                  {project.discipline} · {project.client} · {project.year}
                </p>
                <h2 ref={heading} tabIndex={-1} className="kp-display">
                  {project.title}
                </h2>
              </AnuimeKiraBladeReveal>
              <AnuimeKiraKatanaDivider label="Challenge" />
              <p className="kp-lead">{project.challenge}</p>
              <AnuimeKiraKatanaDivider label="Approach" />
              <ol className="kp-steps">
                {project.approach.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <AnuimeKiraKatanaDivider label="Outcome" />
              <dl className="kp-stats">
                {project.outcome.map((o) => (
                  <div key={o.label}>
                    <dt>{o.label}</dt>
                    <dd>{o.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="kp-actions">
                <AnuimeKiraBladeButton variant="outline" onClick={() => go("work")}>
                  All work
                </AnuimeKiraBladeButton>
                <AnuimeKiraBladeButton onClick={() => open(nextProject)}>
                  Next: {nextProject.title}
                </AnuimeKiraBladeButton>
              </div>
            </article>
          )}
          {page === "writing" &&
            (article ? (
              <article className="kp-article">
                <p className="kp-eyebrow">{article.minutes} minute read</p>
                <h2 ref={heading} tabIndex={-1} className="kp-display">
                  {article.title}
                </h2>
                {article.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                <AnuimeKiraBladeButton variant="outline" onClick={() => setArticle(null)}>
                  All writing
                </AnuimeKiraBladeButton>
              </article>
            ) : (
              <>
                <h2 ref={heading} tabIndex={-1} className="kp-display">
                  Writing
                </h2>
                <ul className="kp-articles">
                  {portfolioArticles.map((a) => (
                    <li key={a.slug}>
                      <button type="button" onClick={() => setArticle(a)}>
                        <strong>{a.title}</strong>
                        <span>{a.excerpt}</span>
                        <small>{a.minutes} min</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ))}
          {page === "contact" && (
            <>
              <h2 ref={heading} tabIndex={-1} className="kp-display">
                Start a project
              </h2>
              <p className="kp-lead">Booking identity and motion work from next quarter.</p>
              <form className="kp-form" noValidate onSubmit={submit}>
                <AnuimeKiraSignalInput
                  name="name"
                  label="Name"
                  error={errors.name}
                  autoComplete="name"
                />
                <AnuimeKiraSignalInput
                  name="email"
                  type="email"
                  label="Email"
                  error={errors.email}
                  autoComplete="email"
                />
                <AnuimeKiraSignalInput
                  name="message"
                  label="Project in a sentence"
                  hint="Timeline and budget help."
                  error={errors.message}
                />
                <AnuimeKiraBladeButton type="submit" loading={sending}>
                  {sending ? "Sending" : "Send message"}
                </AnuimeKiraBladeButton>
              </form>
            </>
          )}
        </main>
        {toast && (
          <div className="premium-toast">
            <AnuimeKiraSignalToast title={toast.title} tone={toast.tone} onDismiss={dismiss} />
          </div>
        )}
      </div>
    </PremiumFrame>
  );
}
