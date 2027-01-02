import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ContentSections, Faq, RichText } from "./PageParts";
import type { NativeRouteProps } from "./registry";

export default function ChicagoInTextCitationPage({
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
          <section className="cc-section" aria-labelledby="intext-heading">
            <h1 id="intext-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
            {content.heroText && (
              <p className="cc-lede">
                <RichText text={content.heroText} />
              </p>
            )}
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

          <ContentSections sections={sections} />

          <section
            className="cc-section cc-section--tight"
            aria-labelledby="intext-editions"
          >
            <h2 id="intext-editions" className="cc-prose-title">
              Editions
            </h2>
            <p className="cc-prose">
              Wondering what actually changed between the Chicago editions?{" "}
              <a href="/chicago-17th-vs-16th-edition/" data-prose-link="">
                See Chicago 17th vs 16th Edition
              </a>
              .
            </p>
            <p className="cc-prose">
              Comparing the tools?{" "}
              <a
                href="/chicago-citation-generator-vs-zotero-scribbr/"
                data-prose-link=""
              >
                See how Chicagocitation compares with Zotero, Scribbr and
                Citewrite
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