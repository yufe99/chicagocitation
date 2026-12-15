import { useMemo } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DataTable, ItemList } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function ChicagoCitationGeneratorComparisonPage({
  route,
  content,
  config,
}: NativeRouteProps) {
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="cc-main">
        <div className="cc-container">
          <section className="cc-section" aria-labelledby="comparison-heading">
            <h1 id="comparison-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
          </section>

          {sections.map((section) => {
            if (section.table) {
              return (
                <section
                  key={section.id}
                  className="cc-section cc-section--sunk"
                  aria-labelledby={`sec-${section.id}`}
                >
                  <h2 id={`sec-${section.id}`} className="cc-prose-title">
                    {section.title}
                  </h2>
                  {section.body && <p className="cc-prose">{section.body}</p>}
                  <DataTable table={section.table} />
                </section>
              );
            }
            return (
              <section
                key={section.id}
                className={
                  section.id === "what-matters" || section.id === "how-we-compare"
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
              </section>
            );
          })}

          <section className="cc-section cc-section--tight" aria-labelledby="comparison-start">
            <h2 id="comparison-start" className="cc-prose-title">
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
