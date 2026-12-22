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

const componentLinks = [
  { href: "/components", label: "All components" },
  { href: "/powers", label: "Powers" },
  { href: "/blocks", label: "Application blocks" },
  { href: "/characters", label: "Characters" },
  { href: "/creators", label: "Creator characters" },
  { href: "/story", label: "The story" },
  { href: "/utilities", label: "Utilities" },
  { href: "/gallery", label: "Examples" },
];

const templateLinks = [
  { href: "/templates", label: "All templates" },
  { href: "/templates/kira", label: "Kira · Portfolio" },
  { href: "/templates/mochi", label: "Mochi · Community" },
  { href: "/templates/atlas", label: "Atlas · SaaS" },
  { href: "/pro", label: "Pro flows" },
];

/** Everything the full header links to. The menu shows it when the full header does not fit. */
const menuLinks = [
  { href: "/studio", label: "Studio" },
  { href: "/pricing", label: "Pricing" },
  { href: "/pro", label: "Get Pro" },
  { href: "/login", label: "Sign in" },
  { href: "/account", label: "Account" },
];

/*
 * Labels never wrap, so each step only shows what fits beside the widest version of the rest:
 * the search box from 640px, Get Pro from 768px, Studio and Pricing from 1024px, and the full menu
 * from 1200px. tests/browser/site-header.spec.ts checks every 20px.
 */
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
          <SheetTrigger
            render={<Button variant="ghost" size="icon" className="min-[1200px]:hidden" />}
          >
            <IconMenu2 data-icon />
            <span className="sr-only">Toggle menu</span>
          </SheetTrigger>
          <SheetContent side="left" className="w-66! bg-background/96 p-0 backdrop-blur-lg">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex flex-col gap-4 px-4 pt-10 text-sm">
              <MenuLinks links={menuLinks} />
              <MenuLinks title="Components" links={componentLinks} />
              <MenuLinks title="Templates" links={templateLinks} />
            </div>
            <DocsSidebar
              sections={visibleSections}
              pathname={pathname}
              className="overflow-y-auto p-4"
              onNavigate={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <Link to="/" className="shrink-0" aria-label={`${siteConfig.name} home`}>
          <SiteLogo compact className="sm:hidden" />
          <SiteLogo className="hidden sm:inline-block" />
        </Link>

        <nav className="hidden shrink-0 items-center gap-1 whitespace-nowrap min-[1200px]:flex">
          <details className="site-flyout">
            <summary>Components</summary>
            <div>
              {componentLinks.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
            </div>
          </details>
          <details className="site-flyout">
            <summary>Templates</summary>
            <div>
              {templateLinks.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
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
          className="hidden lg:inline-flex"
          render={<Link to="/studio" />}
        >
          <IconSparkles data-icon="inline-start" />
          Studio
        </Button>

        <div className="ml-auto flex min-w-0 items-center gap-1 whitespace-nowrap">
          <a href="/pricing" className="hidden px-2 text-sm font-semibold lg:inline-flex">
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
            className="hidden rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground md:block"
          >
            Get Pro ↗
          </a>
        </div>
      </div>
    </header>
  );
}

function MenuLinks({
  title,
  links,
}: {
  title?: string;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {title && <p className="font-medium">{title}</p>}
      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </div>
    </div>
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
