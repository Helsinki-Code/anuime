"use client";

import { AnuimeSheathe } from "./anuime-sheathe";

export function Preview() {
  return (
    <AnuimeSheathe
      top={
        <div className="flex min-h-11 items-center gap-4 px-4 text-sm font-semibold">
          <span className="mr-auto">Chapter four</span>
          <span>Share</span>
          <span>Export</span>
        </div>
      }
      before={<p>The bridge was longer than it looked from the road.</p>}
      after={<p>Somewhere below, water was making up its mind.</p>}
    >
      She counted the steps, lost count, and started again from one.
    </AnuimeSheathe>
  );
}
