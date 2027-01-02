"use client";

import { useEffect, useMemo } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ItemList } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function CookiesPage({ route, content, config }: NativeRouteProps) {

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
          <section className="cc-section" aria-labelledby="cookies-heading">
            <h1 id="cookies-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
          </section>

          {sections.map((section) => (
            <section
              key={section.id}
              className={
                section.id === "what-we-use" || section.id === "how-we-use"
                  ? "cc-section cc-section--sunk"
                  : "cc-section"
              }
              aria-labelledby={`sec-${section.id}`}
            >
              <h2 id={`sec-${section.id}`} className="cc-prose-title">
                {section.title}
              </h2>
              {section.body && <p className="cc-prose">{renderCopy(section.body)}</p>}
              {section.items && <ItemList items={section.items} />}
            </section>
          ))}

          <section className="cc-section cc-section--tight" aria-labelledby="cookies-start">
            <h2 id="cookies-start" className="cc-prose-title">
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
