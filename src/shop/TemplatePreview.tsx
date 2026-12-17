import { useState } from "react";

import { AnuimeButton as Button } from "@/components/ui/anuime-button";
import { AnuimeInput as Input } from "@/components/ui/anuime-input";
import { AnuimeTextarea as Textarea } from "@/components/ui/anuime-textarea";
import type { CharacterId } from "@/lib/anuime/characters";

const works = [
  ["Night signal", "Identity", "An angular mark built from the pulse of a night radio broadcast."],
  ["Fold", "Product", "A reading room that remembers the last passage you read."],
  ["Horizon", "Identity", "A field journal with a different route mark for each expedition."],
];
function Portfolio() {
  const [filter, setFilter] = useState("All");
  const [selected, select] = useState("");
  return (
    <>
      <small>Kira / Independent design practice</small>
      <h2>Selected projects</h2>
      {["All", "Identity", "Product"].map((x) => (
        <Button
          character="kira"
          variant="secondary"
          key={x}
          aria-pressed={filter === x}
          onClick={() => {
            setFilter(x);
            select("");
          }}
        >
          {x}
        </Button>
      ))}
      {works
        .filter(([, category]) => filter === "All" || filter === category)
        .map(([title, category, story]) => (
          <article key={title}>
            <small>{category}</small>
            <h3>{title}</h3>
            <Button
              character="kira"
              aria-expanded={selected === title}
              onClick={() => select(selected === title ? "" : title)}
            >
              {selected === title ? "Close" : "Read case study"}
            </Button>
            {selected === title && <p>{story}</p>}
          </article>
        ))}
    </>
  );
}
function Community() {
  const [posts, setPosts] = useState([
    "Emi · Share your pixel art below!",
    "Kai · Stream begins at sunset.",
  ]);
  const [joined, join] = useState(false);
  const [text, write] = useState("");
  return (
    <>
      <small>Mochi / Community club</small>
      <h2>Sunday party</h2>
      <article>
        <h3>Sketch jam</h3>
        <Button character="mochi" aria-pressed={joined} onClick={() => join(!joined)}>
          {joined ? "Leave event" : "RSVP"}
        </Button>
      </article>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            setPosts(["You · " + text.trim(), ...posts]);
            write("");
          }
        }}
      >
        <Textarea
          character="mochi"
          label="Share a thought"
          value={text}
          required
          maxLength={300}
          onChange={(e) => write(e.target.value)}
        />
        <Button character="mochi" type="submit" disabled={!text.trim()}>
          Post
        </Button>
      </form>
      <div aria-live="polite">
        {posts.map((p, i) => (
          <article key={i}>{p}</article>
        ))}
      </div>
    </>
  );
}
function Workspace() {
  const [teams, setTeams] = useState(["Orbit Studio", "Field research"]);
  const [name, setName] = useState("");
  const duplicate = teams.some((t) => t.toLowerCase() === name.trim().toLowerCase());
  return (
    <>
      <small>Atlas / Team operations</small>
      <h2>Mission control</h2>
      <p aria-live="polite">{teams.length} workspaces · Free plan</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && !duplicate) {
            setTeams([...teams, name.trim()]);
            setName("");
          }
        }}
      >
        <Input
          character="atlas"
          label="Workspace name"
          value={name}
          required
          maxLength={48}
          error={duplicate ? "Choose a unique name" : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        <Button character="atlas" type="submit" disabled={!name.trim() || duplicate}>
          Create workspace
        </Button>
      </form>
      {teams.map((team) => (
        <article key={team}>
          <h3>{team}</h3>
          <Button
            character="atlas"
            variant="secondary"
            onClick={() => setTeams(teams.filter((t) => t !== team))}
          >
            Remove
          </Button>
        </article>
      ))}
    </>
  );
}
export function TemplatePreview({ character }: { character: CharacterId }) {
  const [phone, setPhone] = useState(false);
  return (
    <section className="demo kit-preview">
      <div className="bar">
        <small>Interactive preview</small>
        {["Desktop", "Phone"].map((label, i) => (
          <Button
            key={label}
            character={character}
            variant="secondary"
            aria-pressed={phone === Boolean(i)}
            onClick={() => setPhone(Boolean(i))}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="kit-frame" style={{ maxWidth: phone ? 390 : undefined }}>
        <div className="kit-layout">
          <img alt="" src={"/characters/" + character + "-key-art.webp"} />
          <section>
            {character === "kira" ? (
              <Portfolio />
            ) : character === "mochi" ? (
              <Community />
            ) : (
              <Workspace />
            )}
          </section>
        </div>
      </div>
      <p>Try this sample with local data. Changes reset when you leave.</p>
    </section>
  );
}
