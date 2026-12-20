import { createFileRoute } from "@tanstack/react-router";

import { CreatorReviewPage } from "@/components/creators/review-queue";

export const Route = createFileRoute("/account/creator-review")({
  component: CreatorReviewPage,
  head: () => ({
    meta: [{ title: "Creator review · AnUIme" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});
