"use client";

// Loads the owner's analytics tags (lib/site-config.json analyticsTags) on the
// production build only. Shipsite keeps analyticsTags current; each tag is
// appended once to document.head with the vendor's own bootstrap in ordinary
// code (never script text), so a tag renders exactly once per page load.
import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { domain?: string; src?: string };
};

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;
    const head = document.head;
    const w = window as AnalyticsWindow;
    const add = (src: string, attrs: Record<string, string> = {}) => {
      if (head.querySelector(`script[src="${src}"]`)) return;
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
      head.appendChild(script);
    };

    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      if (!w.gtag) {
        w.gtag = function gtag() {
          w.dataLayer!.push(arguments);
        };
      }
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.clarity) {
      if (!w.clarity) {
        const clarity = ((...args: unknown[]) => {
          (clarity.q = clarity.q || []).push(args);
        }) as ((...args: unknown[]) => void) & { q?: unknown[] };
        w.clarity = clarity;
      }
      add(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      add(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.cloudflare) {
      add("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    const plausible = tags.plausible;
    if (plausible?.domain && plausible?.src) {
      try {
        if (new URL(plausible.src).protocol === "https:") {
          add(plausible.src, { "data-domain": plausible.domain });
        }
      } catch {
        // An unparseable src is skipped rather than injected.
      }
    }
  }, []);

  return null;
}
