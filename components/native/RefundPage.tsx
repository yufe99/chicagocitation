"use client";

import { useEffect, useMemo } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "./registry";

export default function RefundPage({ route, content, config }: NativeRouteProps) {

  useEffect(() => {
    document.title = content.title ?? route.title;
    const desc = content.description ?? route.description;
    if (desc) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", desc);
    }
  }, [content.title, content.description, route]);

  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="cc-main">
        <div className="cc-container">
          <section className="cc-section" aria-labelledby="refund-heading">
            <h1 id="refund-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
          </section>

          {sections.map((section) => (
            <section
              key={section.id}
              className={
                section.id === "refund-window" || section.id === "how-to-request"
                  ? "cc-section cc-section--sunk"
                  : "cc-section"
              }
              aria-labelledby={`sec-${section.id}`}
            >
              <h2 id={`sec-${section.id}`} className="cc-prose-title">
                {section.title}
              </h2>
              {section.body && <p className="cc-prose">{section.body}</p>}
              {section.items && (
                <ul
                  style={{
                    margin: "12px 0 0",
                    paddingInlineStart: "1.2em",
                    display: "grid",
                    gap: "6px",
                  }}
                >
                  {section.items.map((item: any) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.steps && (
                <ol
                  style={{
                    margin: "12px 0 0",
                    paddingInlineStart: "1.2em",
                    display: "grid",
                    gap: "8px",
                  }}
                >
                  {section.steps.map((step: any, i: number) => (
                    <li key={i}>
                      <strong>{step.title}</strong>
                      {step.body && <span className="cc-muted"> — {step.body}</span>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}

          <section className="cc-section cc-section--tight" aria-labelledby="refund-start">
            <h2 id="refund-start" className="cc-prose-title">
              Start citing
            </h2>
            <p className="cc-prose">
              The generator is on the home page — paste one source and read the footnote and
              bibliography entry with the rule basis beside it.
            </p>
            <a className="cc-btn cc-btn--primary" href="/#tool">
              Open the citation generator
            </a>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
