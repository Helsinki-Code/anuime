import { IconBrandGithub, IconMenu2, IconSparkles } from "@tabler/icons-react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as React from "react";

import { HeaderAccount } from "@/components/account/header-account";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { SearchDialog } from "@/components/docs/search-dialog";
import { SiteLogo } from "@/components/docs/site-logo";
import { ThemeToggle } from "@/components/docs/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { getSiteNavigationSections, type SiteNavigationSection } from "../../lib/navigation";
import { siteConfig } from "../../lib/site-config";
import { cn } from "../../lib/utils";

export function SiteHeader() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const [open, setOpen] = React.useState(false);
  const visibleSections = getSiteNavigationSections();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-4 px-4">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" />}>
            <IconMenu2 data-icon />
            <span className="sr-only">Toggle menu</span>
          </SheetTrigger>
          <SheetContent side="left" className="w-66! bg-background/96 p-0 backdrop-blur-lg">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex flex-wrap gap-3 px-4 pt-10 text-sm">
              <a href="/studio">Studio</a>
              <a href="/templates">Templates</a>
              <a href="/pricing">Pricing</a>
              <a href="/pro">Get Pro</a>
              <a href="/login">Sign in</a>
              <a href="/account">Account</a>
            </div>
            <DocsSidebar
              sections={visibleSections}
              pathname={pathname}
              className="overflow-y-auto p-4 pt-12"
              onNavigate={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <Link to="/" className="shrink-0" aria-label={`${siteConfig.name} home`}>
          <SiteLogo compact className="sm:hidden" />
          <SiteLogo className="hidden sm:inline-block" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          <details className="site-flyout">
            <summary>Components</summary>
            <div>
              <a href="/components">All components</a>
              <a href="/blocks">Application blocks</a>
              <a href="/characters">Characters</a>
              <a href="/creators">Creator characters</a>
              <a href="/story">The story</a>
              <a href="/utilities">Utilities</a>
              <a href="/gallery">Examples</a>
            </div>
          </details>
          <details className="site-flyout">
            <summary>Templates</summary>
            <div>
              <a href="/templates">All templates</a>
              <a href="/templates/kira">Kira · Portfolio</a>
              <a href="/templates/mochi">Mochi · Community</a>
              <a href="/templates/atlas">Atlas · SaaS</a>
              <a href="/pro">Pro flows</a>
            </div>
          </details>
          {visibleSections
            .filter((section) => section.id === "docs")
            .map((section) => (
              <HeaderSectionLink key={section.id} section={section} pathname={pathname} />
            ))}
        </nav>

        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="hidden md:inline-flex"
          render={<Link to="/studio" />}
        >
          <IconSparkles data-icon="inline-start" />
          Studio
        </Button>

        <div className="ml-auto flex items-center gap-1">
          <a href="/pricing" className="hidden px-2 text-sm font-semibold md:inline-flex">
            Pricing
          </a>
          <SearchDialog />
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={
              <a
                href={siteConfig.repositoryUrl}
                title={`View ${siteConfig.repository} on GitHub`}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <IconBrandGithub data-icon />
            <span className="sr-only">View {siteConfig.repository} on GitHub</span>
          </Button>
          <ThemeToggle />
          <HeaderAccount />
          <a
            href="/pro"
            className="hidden rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground sm:block"
          >
            Get Pro ↗
          </a>
        </div>
      </div>
    </header>
  );
}

function HeaderSectionLink({
  section,
  pathname,
}: {
  section: SiteNavigationSection;
  pathname: string;
}) {
  const className = cn(
    "rounded-md px-3 py-1.5 text-sm transition-colors hover:text-foreground",
    isSectionActive(section, pathname) ? "text-foreground" : "text-muted-foreground",
  );

  switch (section.id) {
    case "docs":
      return (
        <Link to="/docs" className={className}>
          {section.title}
        </Link>
      );
    case "components":
    case "blocks":
    case "utilities":
      return (
        <Link to="/$section" params={{ section: section.id }} className={className}>
          {section.title}
        </Link>
      );
    case "registry":
      return (
        <Link to="/registry" className={className}>
          {section.title}
        </Link>
      );
  }

  return null;
}

function isSectionActive(section: SiteNavigationSection, pathname: string) {
  return pathname === section.basePath || pathname.startsWith(`${section.basePath}/`);
}
