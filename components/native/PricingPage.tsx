"use client";

import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ItemList } from "./PageParts";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "@/lib/ui-strings";

type PlanCard = {
  id: string;
  name: string;
  /** Big price line shown for this card. */
  price: string;
  /** Small line under the price (terms). */
  terms: string;
  /** Secondary line (intro strike-through, savings note). */
  note: string;
  blurb: string;
  features: string[];
  /** Checkout plan id; null = free, links home. */
  ctaPlan: string | null;
  /** Entry offer id for the funnel attributes. */
  offer: string | null;
  popular?: boolean;
};

/** The five cards the pricing contract requires: Free, Pro monthly, Pro
 *  yearly, Pro+ monthly, Pro+ yearly — each with its own checkout. */
const PLANS: PlanCard[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    terms: "Forever, no card",
    note: "",
    blurb: "The full generator in your browser: no sign-up, no daily count, no ads.",
    features: [
      "Both Chicago systems and both editions",
      "Every rule basis printed beside the result",
      "Missing fields marked, not guessed",
      "1 saved reference list",
      "0 automatic metadata lookups",
    ],
    ctaPlan: null,
    offer: null,
  },
  {
    id: "pro-monthly",
    name: "Pro — monthly",
    price: "$1.99",
    terms: "for your first month",
    note: "then $7.99/mo",
    blurb: "Automatic metadata lookups for a whole term of sources.",
    features: [
      "Everything in Free",
      "150 automatic metadata lookups a month",
      "Up to 10 saved reference lists",
    ],
    ctaPlan: "pro",
    offer: "intro",
    popular: true,
  },
  {
    id: "pro-annual",
    name: "Pro — yearly",
    price: "$6.66",
    terms: "/mo, billed $79.90 yearly",
    note: "Two months free versus paying monthly",
    blurb: "The same lookups, paid once a year.",
    features: [
      "Everything in Pro monthly",
      "150 automatic metadata lookups a month",
      "Up to 10 saved reference lists",
    ],
    ctaPlan: "pro-annual",
    offer: null,
  },
  {
    id: "pro-plus-monthly",
    name: "Pro+ — monthly",
    price: "$13.99",
    terms: "/mo",
    note: "",
    blurb: "Heavy lookup months and faster filing.",
    features: [
      "Everything in Pro",
      "300 automatic metadata lookups a month",
      "Up to 30 saved reference lists",
      "Priority support",
    ],
    ctaPlan: "pro-plus",
    offer: null,
  },
  {
    id: "pro-plus-annual",
    name: "Pro+ — yearly",
    price: "$11.66",
    terms: "/mo, billed $139.90 yearly",
    note: "Two months free versus paying monthly",
    blurb: "The same lookups, paid once a year.",
    features: [
      "Everything in Pro+ monthly",
      "300 automatic metadata lookups a month",
      "Up to 30 saved reference lists",
      "Priority support",
    ],
    ctaPlan: "pro-plus-annual",
    offer: null,
  },
];

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    document.title = content.title ?? route.title;
    const desc = content.description ?? route.description;
    if (desc) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", desc);
    }
  }, [content.title, content.description, route]);

  const sections = content.sections ?? [];
  const faq = (content as any).faq ?? [];
  const opening = sections.find((s) => s.id === "opening");

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="cc-main">
        <div className="cc-container">
          <section className="cc-section" aria-labelledby="pricing-heading">
            <p className="cc-eyebrow">{strings.navPricing}</p>
            <h1 id="pricing-heading" className="cc-hero__title">
              {opening?.title ?? "Chicagocitation Pricing"}
            </h1>
            <p className="cc-lede">{opening?.body ?? ""}</p>

            <div className="cc-plans" style={{ marginTop: "28px" }}>
              {PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`cc-card ${plan.popular ? "cc-card--accent" : "cc-card--tint"}`}
                  style={plan.popular ? { borderColor: "var(--accent)" } : undefined}
                  aria-labelledby={`plan-${plan.id}-title`}
                >
                  <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap" }}>
                    <h2 id={`plan-${plan.id}-title`} style={{ margin: 0, fontSize: "1.25rem" }}>{plan.name}</h2>
                    {plan.popular && (
                      <span className="cc-badge" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
                        {strings.planMostPopular}
                      </span>
                    )}
                  </header>
                  <p className="cc-muted" style={{ margin: "4px 0 0" }}>{plan.blurb}</p>
                  <p style={{ margin: "16px 0 4px", fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
                    {plan.price}
                    <span className="cc-small" style={{ fontWeight: 400, marginLeft: "6px" }}>{plan.terms}</span>
                  </p>
                  {plan.note && (
                    <p className="cc-small" style={{ margin: "0 0 12px", color: "var(--accent)" }}>{plan.note}</p>
                  )}
                  <ul style={{ margin: "12px 0 0", paddingInlineStart: "1.2em", display: "grid", gap: "6px" }}>
                    {plan.features.map((f) => <li key={f}>{f}</li>)}
                  </ul>
                  {plan.ctaPlan === null ? (
                    <a className="cc-btn cc-btn--primary cc-btn--block" href="/" style={{ marginTop: "20px" }}>
                      {strings.pricingStartFree}
                    </a>
                  ) : (
                    // The site launches free first: a paid plan stays on the
                    // page as "Coming soon" — nothing to buy today, so no
                    // checkout control.
                    <button
                      type="button"
                      disabled
                      className="cc-btn cc-btn--primary cc-btn--block"
                      style={{ marginTop: "20px" }}
                    >
                      {strings.pricingComingSoon}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>

          {sections.filter((s) => s.id !== "opening").map((section) => (
            <section key={section.id} className="cc-section" aria-labelledby={`sec-${section.id}`}>
              <h2 id={`sec-${section.id}`} className="cc-prose-title">{section.title}</h2>
              {section.body && <p className="cc-prose">{renderCopy(section.body)}</p>}
              {section.items && <ItemList items={section.items} />}
              {section.table && (
                <div className="cc-table-wrap">
                  <table className="cc-table">
                    <thead>
                      <tr>
                        {section.table.columns.map((column: string) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row: any) => (
                        <tr key={row.cells[0]}>
                          {row.cells.map((cell: string, i: number) => (
                            <td key={i}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="cc-source-note">
                    <time dateTime={section.table.lastCheckedAt ?? undefined}>
                      {section.table.lastCheckedAt ? `Checked ${section.table.lastCheckedAt}` : ""}
                    </time>
                  </p>
                </div>
              )}
            </section>
          ))}

          {faq.length > 0 && (
            <section className="cc-section" aria-labelledby="pricing-faq-title">
              <h2 id="pricing-faq-title" className="cc-prose-title">{strings.faqTitle}</h2>
              <div className="cc-faq">
                {faq.map((item: any, i: number) => (
                  <div key={i} className="cc-faq__item">
                    <h3>
                      <button
                        type="button"
                        className="cc-faq__q"
                        aria-expanded={openFaq === String(i)}
                        onClick={() => setOpenFaq(openFaq === String(i) ? null : String(i))}
                      >
                        {item.question}
                      </button>
                    </h3>
                    {openFaq === String(i) && <p className="cc-faq__a">{renderCopy(item.answer)}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
