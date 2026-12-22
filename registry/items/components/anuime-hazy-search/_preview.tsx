"use client";

import { AnuimeHazySearch } from "./anuime-hazy-search";

export function Preview() {
  return (
    <AnuimeHazySearch
      defaultClues={["blue"]}
      suggestions={["spring", "duck", "cake", "rain", "grandpa", "yellow", "summer"]}
      items={[
        { title: "The pond, Ana's birthday", words: ["blue", "spring", "duck", "cake"] },
        { title: "Yellow raincoat, bus stop", words: ["rain", "autumn"] },
        { title: "Grandpa's workshop", words: ["brown", "wood", "summer", "radio"] },
        { title: "Snow on the tram line", words: ["white", "winter"] },
        { title: "Lemon cake, disaster", words: ["yellow", "kitchen", "spring"] },
        { title: "Night market lanterns", words: ["red", "summer", "food"] },
        { title: "Blue door in Porto", words: ["summer", "holiday"] },
        { title: "The duck in the lift", words: ["work", "funny", "winter"] },
      ]}
    />
  );
}
