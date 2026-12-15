// The selling funnel's one delegate (lib/shipsite-funnel.js): it reports paywall_shown and cta_click from the
// data-shipsite-paywall / data-shipsite-cta marks; the first install on a page wins. Written for this tree where the
// platform's build step did not emit it; the API stays the one lib/shipsite-events.ts and components/SiteEvents.tsx
// import (see lib/shipsite-funnel.d.ts).
//
//   - eventAliases: the names a page or an older script may send, mapped onto the canonical ones.
//   - installShipsiteFunnel(track, mayReport): one click listener (cta_click on a press of a
//     [data-shipsite-cta] control, before the browser navigates away) and one visibility watcher
//     (paywall_shown the first time a [data-shipsite-paywall] card meets the viewport). It also keeps the
//     visit's first-party order reference on window.__shipsiteFunnel.ref, which lib/shipsite-events.ts carries
//     on page_view when the visitor consented, so a returned checkout can be tied back to the visit.

export const eventAliases = {
  paywall: "paywall_shown",
  paywall_show: "paywall_shown",
  paywallShown: "paywall_shown",
  cta: "cta_click",
  ctaClick: "cta_click",
  plan_view: "price_view",
  planView: "price_view",
  first_paid: "first_paid_use",
  firstPaidUse: "first_paid_use",
};

const ATTRS = [
  ["data-shipsite-moment", "moment"],
  ["data-shipsite-offer", "offer_id"],
  ["data-shipsite-variant", "variant"],
  ["data-product", "product"],
  ["data-experiment", "experiment"],
  ["data-variant", "experiment_variant"],
];

function marks(el) {
  const props = {};
  for (const [attr, key] of ATTRS) {
    const value = el.getAttribute(attr);
    if (value) props[key] = value;
  }
  return props;
}

function newRef() {
  const bytes = new Uint8Array(8);
  (globalThis.crypto ?? {}).getRandomValues?.(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return hex;
}

export function installShipsiteFunnel(track, mayReport) {
  if (typeof window === "undefined") return undefined;
  if (window.__shipsiteFunnelInstalled) return window.__shipsiteFunnel;
  window.__shipsiteFunnelInstalled = true;

  const seen = new WeakSet();
  let ref = null;
  try {
    ref = window.sessionStorage?.getItem("shipsiteFunnelRef");
    if (!/^[0-9a-f]{16}$/.test(ref ?? "")) {
      ref = newRef();
      window.sessionStorage?.setItem("shipsiteFunnelRef", ref);
    }
  } catch { /* private mode: no reference, the events still report */ }

  const report = (name, el) => {
    if (typeof mayReport === "function" && !mayReport()) return;
    track(name, marks(el));
  };

  document.addEventListener("click", (event) => {
    const target = event.target;
    const control = target && typeof target.closest === "function" ? target.closest("[data-shipsite-cta]") : null;
    if (!control || seen.has(control)) return;
    seen.add(control);
    report("cta_click", control);
  }, true);

  function reportOnce(el) {
    if (seen.has(el)) return;
    seen.add(el);
    report("paywall_shown", el);
  }

  const watchPaywalls = () => {
    if (typeof IntersectionObserver !== "function") {
      document.querySelectorAll("[data-shipsite-paywall]").forEach(reportOnce);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) reportOnce(entry.target);
    }, { threshold: 0.25 });
    document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => observer.observe(el));
  };

  watchPaywalls();
  // New cards can mount after the first scan (a paywall that renders with its result); refresh also runs
  // when the visitor consents, which is when reporting may turn on.
  const refresh = () => watchPaywalls();

  window.__shipsiteFunnel = { ref, refresh };
  return window.__shipsiteFunnel;
}
