"use client";

import { AnuimeEdgeCompare } from "./anuime-edge-compare";

export function Preview() {
  return (
    <AnuimeEdgeCompare
      label="Plans"
      rows={["People", "Storage", "Works offline", "Export any time", "History", "Help"]}
      plans={[
        {
          name: "Solo",
          price: "$8 a month",
          values: ["1", "10 GB", "Yes", "Yes", "30 days", "Email"],
        },
        {
          name: "Team",
          price: "$24 a month",
          values: ["10", "10 GB", "Yes", "Yes", "1 year", "Email"],
        },
        {
          name: "Studio",
          price: "$70 a month",
          values: ["50", "2 TB", "Yes", "Yes", "1 year", "By phone"],
        },
      ]}
    />
  );
}
