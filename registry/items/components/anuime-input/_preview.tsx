"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeInput } from "./anuime-input";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [email, setEmail] = useState("hello@anuime");
  const complete = /^\S+@\S+\.\S+$/u.test(email);
  return (
    <div className="mx-auto grid w-full max-w-sm gap-5">
      <AnuimeInput
        character={character}
        label="Call sign"
        hint="This is how your party will know you."
        placeholder="Starlight"
      />
      <AnuimeInput
        character={character}
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        hint={complete ? "That works." : "Where to reach you."}
        error={email && !complete ? "The end of the address is missing." : undefined}
      />
      <AnuimeInput character={character} label="Team" defaultValue="Lattice" disabled />
    </div>
  );
}
