import type { ReactNode } from "react";

/* Shared renderers for approved copy structures (sections, items, steps,
   tables, FAQ). Every page composes these in its own order. */

/* Approved copy may carry a small, trusted set of inline HTML tags (em, sup,
   strong, br, a) beside markdown emphasis/links. Render them as elements; the
   whitelist keeps raw tags out of the page. */
const INLINE_TAGS = new Set(["em", "sup", "strong", "br", "a"]);

function renderMarkdown(text: string, keyBase: number): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /\[([^\]]+)\]\(([^)]+)\)|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = keyBase;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) tokens.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      tokens.push(
        <a key={key++} href={m[2]} target="_blank" rel="noopener noreferrer">
          {m[1]}
        </a>
      );
    } else {
      tokens.push(<em key={key++}>{m[3]}</em>);
    }
    last = regex.lastIndex;
  }
  if (last < text.length) tokens.push(text.slice(last));
  return tokens;
}

function renderInlineHtml(text: string, keyBase: number): ReactNode[] {
  const out: ReactNode[] = [];
  let key = keyBase;
  let i = 0;
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    if (lt === -1) {
      out.push(...renderMarkdown(text.slice(i), key));
      key += 1;
      break;
    }
    if (lt > i) {
      out.push(...renderMarkdown(text.slice(i, lt), key));
      key += 1;
    }
    const gt = text.indexOf(">", lt);
    if (gt === -1) {
      out.push(text.slice(lt));
      break;
    }
    const tag = text.slice(lt + 1, gt);
    const isClosing = tag.startsWith("/");
    const name = tag.replace(/^\//, "").split(/[\s/>]/)[0].toLowerCase();
    if (!INLINE_TAGS.has(name) || isClosing) {
      out.push(text.slice(lt, gt + 1));
      i = gt + 1;
      continue;
    }
    if (name === "br" || tag.endsWith("/")) {
      out.push(<br key={key++} />);
      i = gt + 1;
      continue;
    }
    const close = `</${name}>`;
    const closeIdx = text.indexOf(close, gt + 1);
    if (closeIdx === -1) {
      out.push(text.slice(lt, gt + 1));
      i = gt + 1;
      continue;
    }
    const inner = text.slice(gt + 1, closeIdx);
    const children = renderInlineHtml(inner, key);
    key += children.length + 1;
    if (name === "em") {
      out.push(<em key={key++}>{children}</em>);
    } else if (name === "sup") {
      out.push(<sup key={key++}>{children}</sup>);
    } else if (name === "strong") {
      out.push(<strong key={key++}>{children}</strong>);
    } else if (name === "a") {
      const href = /\bhref\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? "";
      const safe = href.startsWith("/") || href.startsWith("https://") ? href : "#";
      if (safe.startsWith("https://")) {
        out.push(
          <a key={key++} href={safe} data-prose-link="" rel="nofollow noopener" target="_blank">
            {children}
          </a>
        );
      } else {
        out.push(
          <a key={key++} href={safe} data-prose-link="">
            {children}
          </a>
        );
      }
    }
    i = closeIdx + close.length;
  }
  return out;
}

export function RichText({ text }: { text: string }) {
  return <>{renderInlineHtml(String(text ?? ""), 0)}</>;
}

export function DataTable({ table }: { table: any }) {
  if (!table) return null;
  return (
    <div className="cc-table-wrap">
      {table.caption && <p className="cc-table-caption">{table.caption}</p>}
      <table className="cc-table">
        <thead>
          <tr>
            {table.columns.map((c: string, i: number) => (
              <th key={i} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row: any, ri: number) => (
            <tr key={ri}>
              {row.cells.map((cell: string, ci: number) => (
                <td key={ci}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt && (
        <p className="cc-table-note">
          <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      )}
    </div>
  );
}

export function Faq({
  faq,
  title,
}: {
  faq: { question: string; answer: string }[];
  title?: string;
}) {
  if (!faq?.length) return null;
  return (
    <section className="cc-section" aria-labelledby="cc-faq-title">
      <h2 id="cc-faq-title" className="cc-prose-title">
        {title ?? "Questions"}
      </h2>
      <div className="cc-faq">
        {faq.map((item, i) => (
          <details key={i} className="cc-faq__item">
            <summary className="cc-faq__q">
              <RichText text={item.question} />
            </summary>
            <p className="cc-faq__a">
              <RichText text={item.answer} />
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ItemList({ items }: { items?: any[] }) {
  if (!items || items.length === 0) return null;
  return (
    <ul
      style={{
        margin: "12px 0 0",
        paddingInlineStart: "1.2em",
        display: "grid",
        gap: "6px",
      }}
    >
      {items.map((item: any, i: number) =>
        typeof item === "string" ? (
          <li key={i}>{item}</li>
        ) : (
          <li key={i} style={{ display: "grid", gap: "2px" }}>
            <strong>{item.title}</strong>
            {item.body ? <span>{renderCopy(item.body)}</span> : null}
          </li>
        )
      )}
    </ul>
  );
}

export function ContentSections({ sections }: { sections: any[] }) {
  return sections.map((section) => (
    <section key={section.id} className="cc-section" aria-labelledby={`sec-${section.id}`}>
      <h2 id={`sec-${section.id}`} className="cc-prose-title">
        {section.title}
      </h2>
      {section.body && (
        <p className="cc-prose">
          <RichText text={section.body} />
        </p>
      )}
      {section.items && (
        <div className="cc-items">
          {section.items.map((item: any, i: number) => (
            <article key={i} className="cc-item">
              <h3 className="cc-item-title">
                <RichText text={item.title} />
              </h3>
              <p className="cc-item-body">
                <RichText text={item.body} />
              </p>
            </article>
          ))}
        </div>
      )}
      {section.steps && (
        <ol className="cc-steps">
          {section.steps.map((step: any, i: number) => (
            <li key={i}>
              <strong>
                <RichText text={step.title} />
              </strong>
              {" — "}
              <span className="cc-muted">
                <RichText text={step.body} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <DataTable table={section.table} />
    </section>
  ));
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
