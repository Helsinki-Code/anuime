"use client";

import { useState } from "react";

import { AnuimeRivetsRounds } from "./anuime-rivets-rounds";

type State = "working" | "broken";

export function Preview() {
  const [services, setServices] = useState<{ name: string; state: State }[]>([
    { name: "Website", state: "working" },
    { name: "Payments", state: "working" },
    { name: "Search", state: "broken" },
    { name: "Email", state: "working" },
    { name: "Backups", state: "working" },
  ]);
  const set = (name: string, state: State) =>
    setServices((now) =>
      now.map((service) => (service.name === name ? { ...service, state } : service)),
    );
  return (
    <AnuimeRivetsRounds
      label="Status. Press a service to break it."
      services={services}
      imageBase="/characters/cast/"
      onSelect={(name) => set(name, "broken")}
      onRepair={(name) => set(name, "working")}
    />
  );
}
