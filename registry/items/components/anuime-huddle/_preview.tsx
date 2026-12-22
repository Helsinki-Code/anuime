"use client";

import { useEffect, useState } from "react";

import { AnuimeHuddle } from "./anuime-huddle";

export function Preview() {
  const [people, setPeople] = useState([
    { name: "Ana", at: 0 },
    { name: "Lou", at: 2 },
    { name: "Theo", at: 2 },
  ]);
  useEffect(() => {
    let turn = 0;
    const timer = setInterval(() => {
      const mover = turn % 3;
      turn += 1;
      if (turn > 12) clearInterval(timer);
      setPeople((now) =>
        now.map((person, index) =>
          index === mover ? { ...person, at: (person.at + 1) % 4 } : person,
        ),
      );
    }, 2600);
    return () => clearInterval(timer);
  }, []);
  return (
    <AnuimeHuddle
      label="The plan"
      sections={["What we're making", "Who it's for", "The scary budget bit", "Dates"]}
      people={people}
      defaultValue={1}
      onWave={() => {}}
    />
  );
}
