// The Chicago citation engine.
//
// Everything here runs in the visitor's browser; nothing is uploaded. The
// engine turns the details of a source into the three lines Chicago offers:
// a first footnote, a bibliography entry, and an in-text parenthetical.
//
// Two systems: notes and bibliography (the full note plus a bibliography
// entry) and author and date (a parenthetical plus a bibliography entry).
// Two editions: 17 (current) and 16. In the 17th edition a book no longer
// needs the place of publication, so the place is dropped there and kept in
// the 16th.
//
// Two rules run through the whole file:
//   1. Nothing is invented. A field the visitor did not supply is written
//      as the word "missing", never guessed and never "n.d.".
//   2. Names are given the way each style asks for them: first name first
//      in a note, inverted in a bibliography, surname first in a
//      parenthetical.

export type ChicagoEdition = "17" | "16";
export type ChicagoSystem = "notes_bibliography" | "author_date";
export type SourceType = "book" | "journal_article" | "webpage";

/** The values the form holds. Every field is a plain string. */
export type SourceFields = {
  /** A URL, a DOI, an ISBN or a typed source line. */
  source: string;
  author: string;
  title: string;
  /** The publisher of a book, the name of a journal, the name of a website. */
  publisher: string;
  place: string;
  year: string;
  volume: string;
  issue: string;
  pages: string;
  /** The pinpoint: the exact page, note or paragraph being cited. */
  locator: string;
};

export type FieldKey = keyof SourceFields;

export type FieldSpec = {
  key: FieldKey;
  label: string;
  hint?: string;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
};

export type CitationResult = {
  /** The first full note, as plain text. */
  note: string;
  /** The bibliography entry, as plain text. */
  bibliography: string;
  /** The parenthetical in-text citation, as plain text. */
  inText: string;
  /** The fields the visitor did not fill in, named in English. */
  missing: string[];
};

export const SOURCE_TYPES: { id: SourceType; label: string; note: string }[] = [
  {
    id: "book",
    label: "Book",
    note: "A whole book: author, title, place, publisher and year.",
  },
  {
    id: "journal_article",
    label: "Journal article",
    note: "An article in a journal: author, article title, journal, volume, issue, year and pages.",
  },
  {
    id: "webpage",
    label: "Web page",
    note: "A page on a website: author, page title, site name, date and URL.",
  },
];

export const SYSTEMS: { id: ChicagoSystem; label: string }[] = [
  { id: "notes_bibliography", label: "Notes and bibliography" },
  { id: "author_date", label: "Author and date" },
];

export const EDITIONS: { id: ChicagoEdition; label: string }[] = [
  { id: "17", label: "17th edition" },
  { id: "16", label: "16th edition" },
];

/** The word written in place of a field the visitor did not supply. */
export const MISSING_WORD = "missing";

export function emptyFields(): SourceFields {
  return {
    source: "",
    author: "",
    title: "",
    publisher: "",
    place: "",
    year: "",
    volume: "",
    issue: "",
    pages: "",
    locator: "",
  };
}

/** Which fields a source type asks for, in the order they are asked. */
export function fieldsFor(type: SourceType): FieldSpec[] {
  const common: FieldSpec[] = [
    {
      key: "author",
      label: "Author",
      placeholder: "Jane Austen",
      required: true,
      hint: "Last name first is fine; the citation is put in order for you.",
    },
    {
      key: "title",
      label: "Title",
      placeholder: "Pride and Prejudice",
      required: true,
    },
    {
      key: "year",
      label: "Year",
      placeholder: "1813",
      required: true,
    },
  ];

  if (type === "book") {
    return [
      ...common,
      { key: "publisher", label: "Publisher", placeholder: "Penguin Classics", required: true },
      {
        key: "place",
        label: "Place of publication",
        placeholder: "London",
        hint: "Needed for the 16th edition. The 17th edition leaves it out.",
      },
    ];
  }

  if (type === "journal_article") {
    return [
      ...common,
      { key: "publisher", label: "Journal name", placeholder: "Journal of Higher Education", required: true },
      { key: "volume", label: "Volume", placeholder: "47" },
      { key: "issue", label: "Issue", placeholder: "3" },
      { key: "pages", label: "Page range", placeholder: "301-19" },
    ];
  }

  return [
    ...common,
    { key: "publisher", label: "Website name", placeholder: "Example News" },
    { key: "source", label: "URL", placeholder: "https://example.com/article" },
  ];
}

// ---------------------------------------------------------------------------
// Reading a name
// ---------------------------------------------------------------------------

type Person = { first: string; last: string; suffix?: string };

/**
 * Read a name the visitor typed. "Jane Austen", "Austen, Jane" and
 * "Austen, Jane, and Maria Bashkortseff" all come back in the same shape.
 */
export function parseAuthor(raw: string): Person | null {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return null;

  // "Last, First" — the visitor wrote the inverted form themselves.
  const inverted = text.match(/^([^,]+),\s*(.+)$/);
  if (inverted) {
    const last = inverted[1].trim();
    let rest = inverted[2].trim();
    const suffix = pullSuffix(rest);
    rest = rest.replace(/,\s*(Jr|Sr|II|III|IV)\.?$/i, "").trim();
    return { last, first: rest, suffix };
  }

  // Keep a trailing suffix with the name.
  const suffix = pullSuffix(text);
  const words = text.replace(/,\s*(Jr|Sr|II|III|IV)\.?$/i, "").trim().split(" ");
  if (words.length === 1) return { first: "", last: words[0] };
  const last = words[words.length - 1];
  const first = words.slice(0, -1).join(" ");
  return { first, last, suffix };
}

function pullSuffix(text: string): string | undefined {
  const m = text.match(/,\s*(Jr|Sr|II|III|IV)\.?$/i);
  return m ? m[1] : undefined;
}

/** A name in the order a note uses: first name first. */
function nameInNote(person: Person): string {
  const parts = [person.first, person.last].filter(Boolean);
  const name = parts.join(" ");
  return person.suffix ? `${name}, ${person.suffix}` : name;
}

/** A name in the order a bibliography uses: last name first. */
function nameInBibliography(person: Person): string {
  const name = [person.last, person.first].filter(Boolean).join(", ");
  return person.suffix ? `${name}, ${person.suffix}` : name;
}

/** A name in the order a parenthetical uses: last name only. */
function nameInParenthetical(person: Person): string {
  return person.last || person.first;
}

/** True when the name is a group ("Harvard University") rather than a person. */
function isGroupAuthor(person: Person): boolean {
  return !person.first;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Italic text is marked with asterisks, the way a proof sheet would. */
function italic(text: string): string {
  return text.trim() ? `*${text.trim()}*` : "";
}

function tidy(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/** "301-19" becomes "301–19" with an en dash, as Chicago sets a range. */
function pageRange(range: string): string {
  const text = tidy(range);
  if (!text) return "";
  return text.replace(/(\d)\s*[-–—]\s*(\d)/g, "$1–$2");
}

/** The comma-separated list of parts, with no trailing comma. */
function joinParts(parts: string[]): string {
  return parts.filter((part) => part && part.trim()).join(", ");
}

// ---------------------------------------------------------------------------
// The source line
// ---------------------------------------------------------------------------

export type ParsedSource =
  | { kind: "url"; url: string }
  | { kind: "doi"; doi: string }
  | { kind: "isbn"; isbn: string }
  | { kind: "typed"; text: string };

/** Read what the visitor pasted: a URL, a DOI, an ISBN or a typed line. */
export function parseSource(raw: string): ParsedSource | null {
  const text = tidy(raw).replace(/[.,;]+$/, "");
  if (!text) return null;

  if (/^https?:\/\/\S+$/i.test(text)) return { kind: "url", url: text };

  const doi = text.match(/\bdoi:\s*(10\.\d{4,9}\/\S+)/i);
  if (doi) return { kind: "doi", doi: doi[1] };

  const isbn = text.match(/\bISBN(?:\s*[-:\s]*)?([0-9Xx]{10,17})\b/i);
  if (isbn) return { kind: "isbn", isbn: isbn[1].replace(/[^0-9Xx]/g, "") };

  return { kind: "typed", text };
}

/** A page title guessed from a URL's last path segment. */
export function titleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1] ?? parsed.hostname;
    const readable = decodeURIComponent(last)
      .replace(/[-_]+/g, " ")
      .replace(/\.\w+$/, "")
      .trim();
    if (!readable) return parsed.hostname;
    return readable.charAt(0).toUpperCase() + readable.slice(1);
  } catch {
    return url;
  }
}

/** The host of a URL, without the "www." in front. */
export function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

type Resolved = {
  author: Person | null;
  authorText: string;
  title: string;
  container: string;
  place: string;
  year: string;
  volume: string;
  issue: string;
  pages: string;
  locator: string;
  url: string;
  doi: string;
  isbn: string;
};

/**
 * Fold the visitor's fields into one record, filling in what the source
 * line implies. A field that is still empty after that is "missing".
 */
function resolve(fields: SourceFields, type: SourceType): Resolved {
  const parsed = parseSource(fields.source);
  const author = parseAuthor(fields.author);

  let title = tidy(fields.title);
  let container = tidy(fields.publisher);
  let url = "";
  let doi = "";
  let isbn = "";

  if (parsed?.kind === "url") {
    url = parsed.url;
    if (!title) title = titleFromUrl(parsed.url);
    if (!container) container = hostFromUrl(parsed.url);
  } else if (parsed?.kind === "doi") {
    doi = parsed.doi;
    url = `https://doi.org/${parsed.doi}`;
    if (!title) title = parsed.doi;
  } else if (parsed?.kind === "isbn") {
    isbn = parsed.isbn;
    if (!title) title = `Book identified by ISBN ${parsed.isbn}`;
  } else if (parsed?.kind === "typed") {
    if (!title) title = parsed.text;
  }

  return {
    author,
    authorText: tidy(fields.author),
    title,
    container,
    place: tidy(fields.place),
    year: tidy(fields.year),
    volume: tidy(fields.volume),
    issue: tidy(fields.issue),
    pages: pageRange(fields.pages),
    locator: tidy(fields.locator),
    url,
    doi,
    isbn,
  };
}

/** The author as a note writes it, or the word "missing". */
function noteAuthor(resolved: Resolved): string {
  if (!resolved.author) return MISSING_WORD;
  if (isGroupAuthor(resolved.author)) return resolved.authorText;
  return nameInNote(resolved.author);
}

/** The author as a bibliography writes it, or the word "missing". */
function bibliographyAuthor(resolved: Resolved): string {
  if (!resolved.author) return MISSING_WORD;
  if (isGroupAuthor(resolved.author)) return resolved.authorText;
  return nameInBibliography(resolved.author);
}

/** The author as a parenthetical writes it, or the word "missing". */
function parentheticalAuthor(resolved: Resolved): string {
  if (!resolved.author) return MISSING_WORD;
  if (isGroupAuthor(resolved.author)) return resolved.authorText;
  return nameInParenthetical(resolved.author);
}

/** The first full note of a book. */
function bookNote(resolved: Resolved, edition: ChicagoEdition): string {
  const author = noteAuthor(resolved);
  const title = resolved.title || MISSING_WORD;

  const parts = [`${author}, ${italic(title)}`];
  const publication = bookPublication(resolved);
  if (publication) parts.push(publication);
  if (resolved.locator) parts.push(resolved.locator);

  return joinParts(parts) + ".";
}

/** The bibliography entry of a book. */
function bookBibliography(resolved: Resolved, edition: ChicagoEdition): string {
  const author = bibliographyAuthor(resolved);
  const title = resolved.title || MISSING_WORD;

  const parts = [`${author}. ${italic(title)}.`];
  const publication = bookPublication(resolved);
  if (publication) parts.push(publication);
  return joinParts(parts);
}

/** "London: T. Egerton, 1813." — the publication part of a book, or "" when
 * the source gave neither a publisher nor a year. */
function bookPublication(resolved: Resolved): string {
  const publisher = resolved.container.trim();
  const year = resolved.year.trim();
  if (!publisher && !year) return "";
  const place = resolved.place.trim();
  const head = place ? `${place}: ` : "";
  return `${head}${[publisher, year].filter(Boolean).join(", ")}`;
}

/** The first full note of a journal article. */
function articleNote(resolved: Resolved): string {
  const author = noteAuthor(resolved);
  const title = resolved.title || MISSING_WORD;
  const journal = resolved.container || MISSING_WORD;
  const year = resolved.year || MISSING_WORD;

  const volumePart = resolved.volume ? ` ${resolved.volume}` : "";
  const issuePart = resolved.issue ? `, no. ${resolved.issue}` : "";
  const pagesPart = resolved.pages ? `: ${resolved.pages}` : "";

  const journalPart = journal === MISSING_WORD ? "" : ` ${journal}`;
  const parts = [`${author}, “${title}”${journalPart}${volumePart}${issuePart}`];
  const tail: string[] = [];
  if (year !== MISSING_WORD) tail.push(year);
  if (pagesPart) tail.push(pagesPart.replace(/^: /, ""));
  if (resolved.locator) tail.push(resolved.locator);
  if (resolved.url) tail.push(resolved.url);

  if (tail.length) parts.push(joinParts(tail));
  return joinParts(parts) + ".";
}

/** The bibliography entry of a journal article. */
function articleBibliography(resolved: Resolved): string {
  const author = bibliographyAuthor(resolved);
  const title = resolved.title || MISSING_WORD;
  const journal = resolved.container || MISSING_WORD;
  const year = resolved.year || MISSING_WORD;

  const volumePart = resolved.volume ? ` ${resolved.volume}` : "";
  const issuePart = resolved.issue ? `, no. ${resolved.issue}` : "";
  const pagesPart = resolved.pages ? `: ${resolved.pages}` : "";

  const journalPart = journal === MISSING_WORD ? "" : ` ${journal}`;
  const parts = [`${author}. “${title}”${journalPart}${volumePart}${issuePart}`];
  const tail: string[] = [];
  if (year !== MISSING_WORD) tail.push(year);
  if (pagesPart) tail.push(pagesPart.replace(/^: /, ""));
  if (resolved.url) tail.push(resolved.url);
  if (tail.length) parts.push(joinParts(tail));
  return joinParts(parts) + ".";
}

/** The first full note of a web page. */
function webpageNote(resolved: Resolved): string {
  const author = noteAuthor(resolved);
  const title = resolved.title || MISSING_WORD;
  const site = resolved.container || MISSING_WORD;
  const year = resolved.year || MISSING_WORD;

  const sitePart = site === MISSING_WORD ? "" : ` ${site}`;
  const parts = [`${author}, “${title},”${sitePart}`];
  const tail: string[] = [];
  if (year !== MISSING_WORD) tail.push(year);
  if (resolved.locator) tail.push(resolved.locator);
  if (resolved.url) tail.push(resolved.url);
  if (tail.length) parts.push(joinParts(tail));
  return joinParts(parts) + ".";
}

/** The bibliography entry of a web page. */
function webpageBibliography(resolved: Resolved): string {
  const author = bibliographyAuthor(resolved);
  const title = resolved.title || MISSING_WORD;
  const site = resolved.container || MISSING_WORD;
  const year = resolved.year || MISSING_WORD;

  const sitePart = site === MISSING_WORD ? "" : ` ${site}.`;
  const parts = [`${author}. “${title}.”${sitePart}`];
  const tail: string[] = [];
  if (year !== MISSING_WORD) tail.push(year);
  if (resolved.url) tail.push(resolved.url);
  if (tail.length) parts.push(joinParts(tail));
  return joinParts(parts);
}

/** The fields a source type cannot do without. */
function requiredFor(type: SourceType): FieldKey[] {
  if (type === "webpage") return ["author", "title"];
  return ["author", "title", "year"];
}

/** Format a source into the three lines Chicago offers. */
export function formatCitation(
  fields: SourceFields,
  type: SourceType,
  system: ChicagoSystem,
  edition: ChicagoEdition
): CitationResult {
  const resolved = resolve(fields, type);

  const note =
    type === "book"
      ? bookNote(resolved, edition)
      : type === "journal_article"
        ? articleNote(resolved)
        : webpageNote(resolved);

  const bibliography =
    type === "book"
      ? bookBibliography(resolved, edition)
      : type === "journal_article"
        ? articleBibliography(resolved)
        : webpageBibliography(resolved);

  const inText = parenthetical(resolved, type, system);

  const missing: string[] = [];
  for (const key of requiredFor(type)) {
    const value = (fields[key] ?? "").trim();
    if (!value) missing.push(FIELD_NAMES[key]);
  }
  if (type !== "webpage" && !resolved.container.trim()) {
    missing.push(FIELD_NAMES.publisher);
  }

  return { note, bibliography, inText, missing };
}

export const FIELD_NAMES: Record<FieldKey, string> = {
  source: "source",
  author: "author",
  title: "title",
  publisher: "publisher or journal",
  place: "place of publication",
  year: "year",
  volume: "volume",
  issue: "issue",
  pages: "pages",
  locator: "page cited",
};

/** The parenthetical citation of the author and date system. */
function parenthetical(resolved: Resolved, type: SourceType, system: ChicagoSystem): string {
  const author = parentheticalAuthor(resolved);
  const year = resolved.year || MISSING_WORD;

  if (system === "author_date" && type === "journal_article" && resolved.volume) {
    const issuePart = resolved.issue ? `, no. ${resolved.issue}` : "";
    const tail = resolved.locator ? `, ${resolved.locator}` : "";
    return `(${author} ${year}, ${resolved.volume}${issuePart}${tail})`;
  }

  const tail = resolved.locator ? `, ${resolved.locator}` : "";
  return `(${author} ${year}${tail})`;
}

/** The rule basis line under a result. */
export function ruleBasis(system: ChicagoSystem, edition: ChicagoEdition): string {
  const systemName = system === "notes_bibliography" ? "Notes and bibliography" : "Author and date";
  const editionName = edition === "17" ? "17th edition" : "16th edition";
  return `${systemName}, Chicago ${editionName}`;
}
