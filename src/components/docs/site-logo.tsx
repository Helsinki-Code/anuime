import * as React from "react";

import { cn } from "../../lib/utils";

type SiteLogoProps = React.ComponentProps<"span"> & {
  compact?: boolean;
};

/**
 * The approved AnUIme logo (window, sparkle star, ^_^ face and wordmark).
 * Image files come from scripts/generate-brand-assets.py; the light-surface copy has navy
 * lettering and the dark-surface copy has off-white lettering. `compact` shows the mark only.
 */
export function SiteLogo({ className, compact = false, ...props }: SiteLogoProps) {
  const variant = compact ? "mark" : "wordmark";
  const sources = compact
    ? { light: "/logo/mark_for_light_site.png", dark: "/logo/mark_for_dark_site.png" }
    : { light: "/logo/light_theme_logo_site.png", dark: "/logo/dark_theme_logo_site.png" };
  const imageClassName = "h-full w-full object-contain object-left";

  return (
    <span
      role="img"
      aria-label="AnUIme"
      data-site-logo={variant}
      className={cn(
        "relative inline-flex shrink-0 items-center",
        compact ? "size-9" : "h-9 w-36",
        className,
      )}
      {...props}
    >
      <img
        src={sources.light}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        className={cn(imageClassName, "dark:hidden")}
      />
      <img
        src={sources.dark}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        className={cn(imageClassName, "hidden dark:block")}
      />
    </span>
  );
}
