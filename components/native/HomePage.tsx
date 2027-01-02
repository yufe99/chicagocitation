"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import type { NativeRouteProps } from "./registry";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import {
  EDITIONS,
  SOURCE_TYPES,
  SYSTEMS,
  emptyFields,
  formatCitation,
  ruleBasis,
  type ChicagoEdition,
  type ChicagoSystem,
  type SourceFields,
  type SourceType,
} from "@/lib/chicago";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

type HomeSection = {
  id: string;
  title: string;
  body?: string;
  items?: { title: string; body: string }[];
  steps?: { title: string; body: string }[];
  table?: {
    columns: string[];
    rows: { cells: string[]; observedAt?: string; sourceUrl?: string }[];
    lastCheckedAt?: string;
  };
  image?: { src: string; alt: string; credit?: string; sourceUrl?: string };
};

type FaqItem = { question: string; answer: string };

type Status = "idle" | "working" | "result";

/** The first acceptance sample, prefilled so the opening example runs on the first click. */
const FIRST_RUN: SourceFields = {
  source: "",
  author: "Jane Austen",
  title: "Pride and Prejudice",
  publisher: "T. Egerton",
  place: "London",
  year: "1813",
  volume: "",
  issue: "",
  pages: "",
  locator: "3",
};

const FIELD_DEFS: { key: keyof SourceFields; wide?: boolean }[] = [
  { key: "source", wide: true },
  { key: "author" },
  { key: "title" },
  { key: "year" },
  { key: "publisher" },
  { key: "place" },
  { key: "volume" },
  { key: "issue" },
  { key: "pages" },
  { key: "locator" },
];

const FIELD_LABELS: Record<keyof SourceFields, keyof UiStrings> = {
  source: "toolSourceLabel",
  author: "toolFieldAuthor",
  title: "toolFieldTitle",
  publisher: "toolFieldPublisher",
  place: "toolFieldPlace",
  year: "toolFieldYear",
  volume: "toolFieldVolume",
  issue: "toolFieldIssue",
  pages: "toolFieldPageRange",
  locator: "toolFieldPageCited",
};

/** Render the engine's *italic* markers as real emphasis, not asterisks. */
function rich(text: string): ReactNode[] {
  return text.split("*").map((part, i) =>
    i % 2 === 1 ? <em key={i}>{part}</em> : part,
  );
}

function TableView({ table }: { table: NonNullable<HomeSection["table"]> }) {
  const source = table.rows.find((row) => row.sourceUrl)?.sourceUrl;
  return (
    <div>
      <table className="cc-table">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.cells[0]}>
              {row.cells.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="cc-source-note">
          <time dateTime={table.lastCheckedAt}>Checked {table.lastCheckedAt}</time>
        </p>
      ) : null}
      {source ? (
        <p className="cc-source-note">
          Source:{" "}
          <a href={source} rel="noopener" target="_blank">
            Chicago Manual of Style citation guide
          </a>
        </p>
      ) : null}
    </div>
  );
}

function SectionView({ section }: { section: HomeSection }) {
  return (
    <section className="cc-section" id={section.id}>
      <div className="cc-container">
        <h2>{section.title}</h2>
        {section.body ? <p className="cc-lede">{renderCopy(section.body)}</p> : null}
        {section.items && section.items.length > 0 ? (
          section.items.map((item) => (
            <div key={item.title}>
              <h3>{item.title}</h3>
              <p>{renderCopy(item.body)}</p>
            </div>
          ))
        ) : null}
        {section.steps && section.steps.length > 0 ? (
          <ol className="cc-prose">
            {section.steps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                {renderCopy(step.body)}
              </li>
            ))}
          </ol>
        ) : null}
        {section.table ? <TableView table={section.table} /> : null}
        {section.image ? (
          <figure className="cc-section__figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={section.image.src} alt={section.image.alt} loading="lazy" />
            {section.image.credit ? (
              <figcaption>
                {section.image.credit}
                {section.image.sourceUrl ? (
                  <>
                    {" "}
                    (<a href={section.image.sourceUrl} rel="noopener" target="_blank">
                      source
                    </a>)
                  </>
                ) : null}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </div>
    </section>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const sections = (content.sections ?? []) as HomeSection[];
  const faq = (content.faq ?? []) as FaqItem[];
  const ctas = content.ctas ?? [];

  const [sourceType, setSourceType] = useState<SourceType>("book");
  const [system, setSystem] = useState<ChicagoSystem>("notes_bibliography");
  const [edition, setEdition] = useState<ChicagoEdition>("16");
  const [fields, setFields] = useState<SourceFields>(FIRST_RUN);
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState<string | null>(null);

  const result = useMemo(
    () => formatCitation(fields, sourceType, system, edition),
    [fields, sourceType, system, edition],
  );

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A field the visitor has not supplied is marked "missing" in the sheet —
    // the tool never guesses, so it formats what it has and points at the
    // first field still to fill in.
    const first = result.missing[0];
    if (first) {
      document
        .querySelector<HTMLInputElement>(`[data-tool-input="${first}"]`)
        ?.focus();
    }
    setStatus("working");
    window.setTimeout(() => setStatus("result"), 350);
  }

  function update(key: keyof SourceFields, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  function clear() {
    setFields(emptyFields());
    setStatus("idle");
  }

  async function copy(text: string, name: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(name);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      // The clipboard is unavailable; the sheet keeps the text to select by hand.
    }
  }

  function download() {
    const lines =
      system === "author_date"
        ? [result.inText, result.bibliography]
        : [result.note, result.bibliography];
    const blob = new Blob([lines.join("\n\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "chicago-citation.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const publisherLabel =
    sourceType === "webpage"
      ? strings.toolFieldWebsiteName
      : sourceType === "journal_article"
        ? strings.toolFieldJournalName
        : strings.toolFieldPublisher;

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="cc-main">
        <section className="cc-tool" aria-labelledby="cc-tool-title">
          <div className="cc-container">
            <h1 id="cc-tool-title" className="cc-tool__title">
              {content.h1}
            </h1>
            <p className="cc-tool__lede">{strings.toolLede}</p>
            <div
              id="cc-frame"
              className="cc-frame"
              data-capability="chicago-citation-formatter"
              data-operation="tool-spec"
              data-state={status}
            >
              <form className="cc-form" onSubmit={run}>
                <div className="cc-frame__controls">
                  <label className="cc-field">
                    <span className="cc-field__label">
                      {strings.toolSourceTypeLabel}
                    </span>
                    <select
                      className="cc-select"
                      data-tool-input="source-type"
                      value={sourceType}
                      onChange={(event) => {
                        setSourceType(event.target.value as SourceType);
                        // A different source type asks for different fields;
                        // stale ones would be guessed, so start clean.
                        setFields(emptyFields());
                      }}
                    >
                      {SOURCE_TYPES.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="cc-field">
                    <span className="cc-field__label">
                      {strings.toolSystemLabel}
                    </span>
                    <select
                      className="cc-select"
                      data-tool-input="system"
                      value={system}
                      onChange={(event) =>
                        setSystem(event.target.value as ChicagoSystem)
                      }
                    >
                      {SYSTEMS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="cc-field">
                    <span className="cc-field__label">
                      {strings.toolEditionLabel}
                    </span>
                    <select
                      className="cc-select"
                      data-tool-input="edition"
                      value={edition}
                      onChange={(event) =>
                        setEdition(event.target.value as ChicagoEdition)
                      }
                    >
                      {EDITIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="cc-frame__fields">
                  {FIELD_DEFS.map((def) => (
                    <label
                      key={def.key}
                      className={`cc-field${def.wide ? " cc-field--wide" : ""}`}
                    >
                      <span className="cc-field__label">
                        {def.key === "publisher"
                          ? publisherLabel
                          : strings[FIELD_LABELS[def.key]]}
                      </span>
                      <input
                        className="cc-input"
                        data-tool-input={def.key}
                        value={fields[def.key]}
                        placeholder={
                          def.key === "source"
                            ? strings.toolSourcePlaceholder
                            : undefined
                        }
                        onChange={(event) => update(def.key, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
                <div className="capability-actions">
                  <button
                    type="submit"
                    className="cc-btn cc-btn--primary primary"
                    data-jtbd-action="generate"
                  >
                    {status === "working"
                      ? strings.toolWork
                      : strings.toolStart}
                  </button>
                  <button
                    type="button"
                    className="cc-btn cc-btn--quiet"
                    onClick={clear}
                  >
                    {strings.toolClear}
                  </button>
                </div>
                <p className="cc-frame__note">{strings.toolExampleNote}</p>
              </form>
              {status === "result" ? (
                <div className="cc-result">
                  <div
                    className="cc-sheet"
                    data-tool-output="chicago-citation-formatter"
                    data-result-state="success"
                  >
                    <p className="cc-sheet__basis">
                      {ruleBasis(system, edition)}
                    </p>
                    {system === "notes_bibliography" ? (
                      <div className="cc-sheet__line">
                        <div>
                          <span className="cc-rule-label">
                            {strings.toolFootnoteLabel}
                          </span>
                          <p className="cc-sheet__text">
                            <span className="cc-sheet__num">1.</span>{" "}
                            {rich(result.note)}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="cc-btn cc-btn--secondary cc-sheet__copy"
                          onClick={() => copy(result.note, "note")}
                        >
                          {copied === "note" ? strings.toolCopied : strings.toolCopy}
                        </button>
                      </div>
                    ) : (
                      <div className="cc-sheet__line">
                        <div>
                          <span className="cc-rule-label">
                            {strings.toolParentheticalLabel}
                          </span>
                          <p className="cc-sheet__text">{rich(result.inText)}</p>
                        </div>
                        <button
                          type="button"
                          className="cc-btn cc-btn--secondary cc-sheet__copy"
                          onClick={() => copy(result.inText, "inText")}
                        >
                          {copied === "inText" ? strings.toolCopied : strings.toolCopy}
                        </button>
                      </div>
                    )}
                    <div className="cc-sheet__line">
                      <div>
                        <span className="cc-rule-label">
                          {strings.toolBibliographyLabel}
                        </span>
                        <p className="cc-sheet__text">{rich(result.bibliography)}</p>
                      </div>
                      <button
                        type="button"
                        className="cc-btn cc-btn--secondary cc-sheet__copy"
                        onClick={() => copy(result.bibliography, "bib")}
                      >
                        {copied === "bib" ? strings.toolCopied : strings.toolCopy}
                      </button>
                    </div>
                    {result.missing.length > 0 ? (
                      <p className="cc-sheet__missing">
                        {strings.toolFieldMissingLabel}: {result.missing.join(", ")}
                      </p>
                    ) : null}
                    <div className="cc-sheet__actions">
                      <button
                        type="button"
                        className="cc-btn cc-btn--secondary"
                        onClick={download}
                      >
                        {strings.toolDownload}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
        {sections.map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        {faq.length > 0 ? (
          <section className="cc-section" id="faq">
            <div className="cc-container">
              <h2>{strings.faqTitle}</h2>
              <div className="cc-faq">
                {faq.map((item) => (
                  <details key={item.question} open>
                    <summary>{item.question}</summary>
                    <p>{renderCopy(item.answer)}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        {ctas.length > 0 ? (
          <div className="cc-closing cc-container" id="closing">
            <div className="cc-closing__ctas">
              {ctas.map((cta) => (
                <a
                  key={cta.label}
                  className={
                    cta.primary
                      ? "cc-btn cc-btn--primary"
                      : "cc-btn cc-btn--secondary"
                  }
                  href={cta.href === "/" ? "#cc-frame" : cta.href}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          </div>
        ) : null}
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
