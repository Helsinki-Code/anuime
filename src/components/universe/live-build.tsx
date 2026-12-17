import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeInput } from "@/components/ui/anuime-input";
import { AnuimeProgress } from "@/components/ui/anuime-progress";
import { AnuimeSwitch } from "@/components/ui/anuime-switch";
import { CopyButton } from "@/components/ui/copy-button";
import { characterCanon } from "@/lib/anuime/universe";
import type { CharacterId } from "@/lib/anuime/universe";

import { useUniverse } from "./universe-provider";

/**
 * Scene 05, "Watch the interface come alive". The selected character assembles a real form
 * from registry components: Kira slices panels into place, Mochi materialises them from
 * pearls, Atlas docks modular structures. The result is live, editable and copyable.
 */

const copy: Record<
  CharacterId,
  { title: string; field: string; toggle: string; action: string; done: string }
> = {
  kira: {
    title: "Release checkpoint",
    field: "Release name",
    toggle: "Notify the team",
    action: "Deploy release",
    done: "A clean finish. Release deployed.",
  },
  mochi: {
    title: "Share a dream",
    field: "Collection name",
    toggle: "Invite friends",
    action: "Publish collection",
    done: "We did it! Your collection is ready.",
  },
  atlas: {
    title: "Resolve a task",
    field: "Task reference",
    toggle: "Page the on-call",
    action: "Resolve task",
    done: "Everything checks out. Task resolved.",
  },
};

export function liveBuildSource(character: CharacterId) {
  const text = copy[character];
  return `import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeInput } from "@/components/ui/anuime-input";
import { AnuimeProgress } from "@/components/ui/anuime-progress";
import { AnuimeSwitch } from "@/components/ui/anuime-switch";

export function ${text.title.replaceAll(/[^A-Za-z]/g, "")}() {
  const [name, setName] = useState("");
  const [progress, setProgress] = useState<number | undefined>();
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setProgress(100);
      }}
    >
      <AnuimeInput character="${character}" label="${text.field}" value={name} onChange={(e) => setName(e.target.value)} required />
      <AnuimeSwitch character="${character}" label="${text.toggle}" defaultChecked />
      <AnuimeProgress character="${character}" label="Progress" value={progress} />
      <AnuimeButton character="${character}" type="submit">${text.action}</AnuimeButton>
    </form>
  );
}
`;
}

export function LiveBuild() {
  const { character, request, say, sfx } = useUniverse();
  const text = copy[character];
  const canon = characterCanon[character];
  const [run, setRun] = useState(0);
  const [name, setName] = useState("");
  const [progress, setProgress] = useState<number | undefined>(0);
  const [done, setDone] = useState(false);
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setDone(false);
    setProgress(0);
    setName("");
  }, [character, run]);

  return (
    <section
      ref={section}
      className="live-build"
      data-character={character}
      aria-labelledby="live-build-title"
    >
      <div className="live-build-copy">
        <p className="world-eyebrow">Watch the interface come alive</p>
        <h2 id="live-build-title">{canon.name} builds a working screen.</h2>
        <p>
          {canon.interaction.motion} motion, {canon.interaction.buttons.toLowerCase()},{" "}
          {canon.interaction.inputs.toLowerCase()}. Every piece below is a real registry component
          you can use, change and copy.
        </p>
        <div className="live-build-buttons">
          <button
            type="button"
            onClick={() => {
              setRun((value) => value + 1);
              request("signature");
              sfx("signature");
              say("signature", 4);
            }}
          >
            Replay {canon.ability.name}
          </button>
          <Link to="/studio" search={{ component: "switch" }}>
            Open in Studio
          </Link>
          <CopyButton value={() => liveBuildSource(character)} showLabel copyLabel="Copy source" />
        </div>
      </div>
      <form
        key={`${character}-${run}`}
        className="live-build-stage"
        data-assembling={visible}
        onSubmit={(event) => {
          event.preventDefault();
          setProgress(30);
          sfx("loading");
          request("interaction");
          window.setTimeout(() => setProgress(100), 500);
          window.setTimeout(() => {
            setDone(true);
            sfx("success");
            request("success");
            say("success", 3);
          }, 900);
        }}
      >
        <h3 className="live-build-piece" style={{ "--i": 0 } as React.CSSProperties}>
          {text.title}
        </h3>
        <div className="live-build-piece" style={{ "--i": 1 } as React.CSSProperties}>
          <AnuimeInput
            character={character}
            label={text.field}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
            placeholder={
              character === "atlas" ? "OPS-1042" : character === "mochi" ? "Moon garden" : "v2.5.0"
            }
          />
        </div>
        <div className="live-build-piece" style={{ "--i": 2 } as React.CSSProperties}>
          <AnuimeSwitch character={character} label={text.toggle} defaultChecked />
        </div>
        <div className="live-build-piece" style={{ "--i": 3 } as React.CSSProperties}>
          <AnuimeProgress character={character} label="Progress" value={progress} />
        </div>
        <div className="live-build-piece" style={{ "--i": 4 } as React.CSSProperties}>
          <AnuimeButton character={character} type="submit">
            {text.action}
          </AnuimeButton>
        </div>
        <p className="live-build-result" role="status">
          {done ? text.done : ""}
        </p>
      </form>
    </section>
  );
}
