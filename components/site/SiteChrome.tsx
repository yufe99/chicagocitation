"use client";

// The shared chrome: a header the nav lives in, and a footer that maps every
// page the site publishes.
//
// The header reads its links from config.nav, so the owner moves a link in
// lib/site-config.json and both the desktop row and the phone drawer follow.
// The footer's groups come from config.footerGroups for the same reason.
//
// Everything a visitor sees here is written in the site's own system: one
// hairline under the bar, links that darken on hover, a drawer that slides
// down on a phone. No gradient, no shadow at rest.

import { useEffect, useState } from "react";

import { usePathname } from "next/navigation";

import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

export type SiteChromeProps = {
  config: SiteConfig;
  /** The path of the page being shown, used for aria-current. A page may
   * pass it, but the header works without it: it reads the current route
   * itself, so aria-current never depends on the page. */
  currentPath?: string;
};

function isCurrent(href: string, pathname: string | undefined): boolean {
  if (!pathname) return false;
  const clean = (value: string) => value.replace(/\/+$/, "") || "/";
  return clean(href) === clean(pathname);
}

function BrandMark({ config }: { config: SiteConfig }) {
  const logo = config.brandLogo;
  if (!logo) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="cc-brand__mark" src={logo} alt="" width={28} height={28} />
  );
}

export function SiteHeader({ config, currentPath }: SiteChromeProps) {
  const [open, setOpen] = useState(false);
  const nav = config.nav ?? [];
  const strings = uiStringsFor(config.language ?? "en");

  // The header reads the current route itself, so aria-current works on
  // every page even when the page passes no currentPath.
  const routePathname = usePathname();
  const pathname = currentPath ?? routePathname;

  // A drawer left open across a navigation would cover the page it opens.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="cc-header">
      <div className="cc-container cc-header__inner">
        <a className="cc-brand" href="/" aria-label={`${config.brandName} home`}>
          <BrandMark config={config} />
          <span className="cc-brand__name">{config.brandName}</span>
        </a>

        <nav className="cc-header__nav" aria-label="Main">
          {nav.map((item) => (
            <a
              key={item.href}
              className="cc-navlink"
              href={item.href}
              aria-current={isCurrent(item.href, pathname) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="cc-header__actions">
          <a
            className="cc-btn cc-btn--secondary cc-header__cta"
            href="/pricing/"
            data-shipsite-cta="page"
            data-shipsite-moment="page"
            data-shipsite-offer="pro"
            data-product="pro"
          >
            See plans
          </a>
          <button
            type="button"
            className="cc-menu-button"
            aria-expanded={open}
            aria-controls="cc-drawer"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="cc-menu-button__bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="cc-visually-hidden">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>

      <div
        id="cc-drawer"
        className="cc-drawer"
        data-open={open ? "true" : "false"}
        hidden={!open}
      >
        <nav className="cc-container" aria-label="Site">
          <ul className="cc-drawer__list">
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={isCurrent(item.href, pathname) ? "page" : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="cc-footer">
      <div className="cc-container cc-footer__grid">
        <div className="cc-footer__about">
          <a className="cc-brand" href="/">
            <BrandMark config={config} />
            <span className="cc-brand__name">{config.brandName}</span>
          </a>
          <p className="cc-footer__tagline">
            Chicago citations built in your browser, with the rule behind every
            result shown.
          </p>
        </div>

        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="cc-footer__heading">{group.title}</h2>
            <ul className="cc-footer__list">
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="cc-container cc-footer__bottom">
        <p className="cc-footer__legal">{config.footerNote}</p>
      </div>
    </footer>
  );
}

