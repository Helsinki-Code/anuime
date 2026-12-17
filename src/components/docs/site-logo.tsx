import * as React from "react";

import { cn } from "../../lib/utils";

type SiteLogoProps = React.ComponentProps<"span"> & {
  compact?: boolean;
};

export function SiteLogo({ className, compact = false, ...props }: SiteLogoProps) {
  return (
    <span
      role="img"
      aria-label="AnUIme"
      className={cn(
        "inline-flex shrink-0 items-center font-semibold tracking-[-0.055em]",
        compact ? "text-lg" : "text-xl",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="mr-1 text-[var(--anuime-accent-foreground)]">
        {"//"}
      </span>
      AnUIme
    </span>
  );
}
