"use client";

import { useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");

  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setStatus("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          subject: String(data.get("subject") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus(t.contactSuccess);
      form.reset();
    } catch {
      setStatus(t.contactError);
    } finally {
      setSending(false);
    }
  }

  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="cc-main">
        <div className="cc-container">
          <section className="cc-section" aria-labelledby="contact-heading">
            <h1 id="contact-heading" className="cc-hero__title">
              {content.h1 ?? route.title}
            </h1>
            <p className="cc-lede">{renderCopy(content.heroText)}</p>
          </section>

          <section className="cc-section" aria-labelledby="contact-form-heading">
            <h2 id="contact-form-heading" className="cc-prose-title">
              {t.contactFormTitle ?? "Write to us"}
            </h2>
            <form className="cc-card cc-card--tint" data-shipsite-contact onSubmit={onSubmit}>
              <div className="cc-field">
                <label className="cc-field__label" htmlFor="contact-name">
                  {t.contactName}
                </label>
                <input
                  id="contact-name"
                  name="name"
                  className="cc-input"
                  type="text"
                  autoComplete="name"
                />
              </div>
              <div className="cc-field">
                <label className="cc-field__label" htmlFor="contact-email">
                  {t.contactEmail}
                </label>
                <input
                  id="contact-email"
                  name="email"
                  className="cc-input"
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>
              <div className="cc-field">
                <label className="cc-field__label" htmlFor="contact-subject">
                  {t.contactSubject}
                </label>
                <input id="contact-subject" name="subject" className="cc-input" type="text" />
              </div>
              <div className="cc-field">
                <label className="cc-field__label" htmlFor="contact-message">
                  {t.contactMessage}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  className="cc-input"
                  rows={6}
                  required
                />
              </div>
              <button
                type="submit"
                className="cc-btn cc-btn--primary cc-btn--block"
                disabled={sending}
              >
                {sending ? t.contactSending : t.contactSubmit}
              </button>
              <p data-shipsite-status role="status" aria-live="polite" className="cc-status">
                {status}
              </p>
            </form>
          </section>

          {sections.map((section) => (
            <section key={section.id} className="cc-section" aria-labelledby={`sec-${section.id}`}>
              <h2 id={`sec-${section.id}`} className="cc-prose-title">
                {section.title}
              </h2>
              {section.body && <p className="cc-prose">{renderCopy(section.body)}</p>}
            </section>
          ))}

          <section className="cc-section cc-section--tight" aria-labelledby="contact-start">
            <h2 id="contact-start" className="cc-prose-title">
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
