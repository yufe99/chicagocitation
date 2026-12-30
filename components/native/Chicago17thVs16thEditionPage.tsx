import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Faq } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function Chicago17thVs16thEditionPage({
  route,
  content,
  config,
}: NativeRouteProps) {
  const sections = content.sections ?? [];
  const ctas = content.ctas ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="cc-main">
        <div className="cc-container">
          <section className="cc-section" aria-labelledby="compare-editions-heading">
            <h1 id="compare-editions-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
            {content.heroText ? (
              <p className="cc-lede">{renderCopy(content.heroText)}</p>
            ) : null}
            {ctas.length > 0 ? (
              <div className="cc-closing__ctas">
                {ctas.map((cta) => (
                  <a
                    key={cta.label}
                    className={
                      cta.primary
                        ? "cc-btn cc-btn--primary"
                        : "cc-btn cc-btn--secondary"
                    }
                    href={cta.href}
                  >
                    {cta.label}
                  </a>
                ))}
              </div>
            ) : null}
          </section>

          {sections.map((section) => (
            <section
              key={section.id}
              className="cc-section"
              aria-labelledby={`sec-${section.id}`}
            >
              <h2 id={`sec-${section.id}`} className="cc-prose-title">
                {section.title}
              </h2>
              {section.body ? (
                <p className="cc-prose">{renderCopy(section.body)}</p>
              ) : null}
              {section.items && section.items.length > 0 ? (
                <div className="cc-items">
                  {section.items.map((item: any, index: number) => (
                    <article key={index} className="cc-item">
                      {item.title ? (
                        <h3 className="cc-item-title">{renderCopy(item.title)}</h3>
                      ) : null}
                      {item.body ? (
                        <p className="cc-item-body">{renderCopy(item.body)}</p>
                      ) : null}
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          ))}

          <section
            className="cc-section cc-section--tight"
            aria-labelledby="vs-tools-link"
          >
            <h2 id="vs-tools-link" className="cc-prose-title">
              Compare the tools
            </h2>
            <p className="cc-prose">
              Not sure which tool formats your Chicago citations?{" "}
              <a
                href="/chicago-citation-generator-vs-zotero-scribbr/"
                data-prose-link=""
              >
                See how Chicagocitation, Zotero, Scribbr and Citewrite compare
              </a>
              .
            </p>
          </section>

          <Faq faq={content.faq ?? []} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|\n)/g
  );
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const italic = /^\*([^*]+)\*$/.exec(chunk);
    if (italic) return <em key={index}>{italic[1]}</em>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(chunk);
    if (link) {
      const label = link[1];
      const href = link[2];
      if (href.startsWith("https://")) {
        return (
          <a
            key={index}
            href={href}
            data-prose-link=""
            rel="nofollow noopener"
            target="_blank"
          >
            {label}
          </a>
        );
      }
      return (
        <a key={index} href={href} data-prose-link="">
          {label}
        </a>
      );
    }
    if (chunk === "\n") return <br key={index} />;
    return chunk;
  });
}
