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
                  {section.body && <p className="cc-prose">{renderCopy(section.body)}</p>}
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
                {section.body && <p className="cc-prose">{renderCopy(section.body)}</p>}
                <ItemList items={section.items} />
              </section>
            );
          })}

          <section className="cc-section cc-section--tight" aria-labelledby="comparison-start">
            <h2 id="comparison-start" className="cc-prose-title">
              Start citing
            </h2>
            <p className="cc-prose">
              The generator is on the home page — paste one source and read the footnote and
              bibliography entry with the rule basis beside it. Wondering what changed between
              the editions?{" "}
              <a href="/chicago-17th-vs-16th-edition/" data-prose-link="">
                See Chicago 17th vs 16th Edition
              </a>
              .
            </p>
            <div className="cc-closing__ctas">
              <a className="cc-btn cc-btn--primary" href="/#tool">
                Open the citation generator
              </a>
              <a
                className="cc-btn cc-btn--secondary"
                href="/chicago-in-text-citation/"
              >
                Read the in-text citation guide
              </a>
            </div>
          </section>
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
