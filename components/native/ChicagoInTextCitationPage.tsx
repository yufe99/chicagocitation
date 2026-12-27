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

          <Faq faq={content.faq ?? []} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}