// Automatic metadata lookup for Pro/Pro+ buyers: Crossref for DOI and ISBN,
// the owner's Gemini key for anything else. The free tool never calls this —
// it formats what the visitor types.

const CROSSREF_TIMEOUT_MS = 8000;

function crossrefFetch(url) {
  return fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Chicagocitation/1.0 (mailto:hello@chicagocitation.example)" },
    signal: AbortSignal.timeout(CROSSREF_TIMEOUT_MS),
  }).then((response) => response.json());
}

function crossrefWork(doi) {
  return crossrefFetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
}

/** Crossref's ISBN filter (the approved provider for book metadata). */
async function crossrefIsbn(isbn) {
  const answer = await crossrefFetch(
    `https://api.crossref.org/works?filter=isbn:${encodeURIComponent(isbn)}&rows=1`
  );
  const item = answer?.message?.items?.[0];
  if (!item?.title?.length) return null;
  return {
    title: item.title[0],
    authors: (item.author ?? [])
      .map((author) => (author.given && author.family ? `${author.given} ${author.family}` : author.family ?? author.given))
      .filter(Boolean),
    publisher: item.publisher,
    year: item.issued?.["date-parts"]?.[0]?.[0],
    type: "book",
  };
}

/** Crossref first, the owner's Gemini model as the fallback. */
export async function geminiFallback(env, query) {
  const apiKey = String(env.LLM_API_KEY ?? "");
  if (!apiKey) {
    const error = new Error("api_key_missing");
    error.code = "api_key_missing";
    throw error;
  }
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text:
                "You are a bibliographic metadata assistant. Return ONLY a JSON object with keys " +
                "title, authors (array of full names), publisher, year (number or null), type " +
                "(book|journal_article|webpage|book_chapter|thesis|report), and container for a " +
                "journal or chapter. If a field is not given in the query, use null. Query: " +
                JSON.stringify(query),
            },
          ],
          role: "user",
        },
      ],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    }),
    signal: AbortSignal.timeout(15000),
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok || !answer?.candidates) {
    const error = new Error(`metadata_llm_${response.status}`);
    error.code = "metadata_failed";
    throw error;
  }
  const text = answer.candidates[0]?.content?.parts?.[0]?.text ?? "{}";
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error("metadata_unparseable");
    error.code = "metadata_failed";
    throw error;
  }
}

/** One lookup by DOI, ISBN or URL. Returns a normalized source or throws. */
export async function lookup(env, { sourceType, identifier }) {
  const clean = String(identifier ?? "").trim();
  if (!clean) {
    const error = new Error("metadata_empty");
    error.code = "metadata_empty";
    throw error;
  }
  if (sourceType === "doi") {
    const work = await crossrefWork(clean);
    const message = work?.message;
    if (!message?.title?.length) {
      const error = new Error("metadata_not_found");
      error.code = "metadata_not_found";
      throw error;
    }
    return {
      type: message.type === "journal-article" ? "journal_article" : message.type === "book-chapter" ? "book_chapter" : "book",
      title: message.title[0],
      authors: (message.author ?? []).map((author) =>
        author.given && author.family ? `${author.given} ${author.family}` : author.family ?? author.given
      ),
      container: message["container-title"]?.[0],
      publisher: message.publisher,
      year: message.issued?.["date-parts"]?.[0]?.[0],
      volume: message.volume,
      issue: message.issue,
      pages: message.page,
      doi: message.DOI,
    };
  }
  if (sourceType === "isbn") {
    const book = await openLibraryIsbn(clean);
    if (!book) {
      const error = new Error("metadata_not_found");
      error.code = "metadata_not_found";
      throw error;
    }
    return book;
  }
  // URL and anything else: the model reads the page's own metadata.
  return await geminiFallback(env, {
    url: clean,
    ask: "Extract the bibliographic metadata of the web page at this URL.",
  });
}
