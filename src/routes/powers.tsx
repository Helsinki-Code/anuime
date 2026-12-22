import { createFileRoute } from "@tanstack/react-router";

import { PowersPage } from "@/components/pages/powers-page";
import { isPowerId, type PowerId } from "@/lib/anuime/powers";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/powers")({
  // The picked power is part of the address, so a link opens on the same one.
  validateSearch: (search): { move?: PowerId | "weapon-select" } =>
    isPowerId(search.move) || search.move === "weapon-select"
      ? { move: search.move }
      : { move: undefined },
  head: () =>
    getSeoHead({
      title: "Powers: 21 animated moves and sounds for React",
      description:
        "Page transitions, loading, errors, undo and launches, each played by Kira, Mochi or Atlas. Drag through every move by hand, hear it, then install it.",
      path: "/powers",
    }),
  component: PowersRoute,
});

function PowersRoute() {
  const { move = "signal-cut" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PowersPage
      picked={move}
      onPick={(next) =>
        void navigate({ search: { move: next }, replace: true, resetScroll: false })
      }
    />
  );
}
