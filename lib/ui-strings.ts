// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // ---- chrome: header and footer ----
  skipToContent: "Skip to content",
  headerMenu: "Menu",
  headerClose: "Close",
  navHome: "Citation generator",
  navPricing: "Pricing",
  navAbout: "About",
  navContact: "Contact",
  accountArea: "Account",
  headerSeePlans: "See plans",
  headerCloseMenu: "Close menu",
  headerOpenMenu: "Open menu",
  headerNavMain: "Main navigation",
  headerNavSite: "Site navigation",
  footerTagline:
    "Chicago citations built in your browser, with the rule behind every result shown.",

  // ---- tool: the workbench frame ----
  toolTitle: "Chicago citation generator",
  toolSourceType: "Source type",
  toolSystem: "Citation system",
  toolEdition: "Chicago edition",
  systemNotes: "Notes and bibliography",
  systemAuthorDate: "Author and date",
  edition17: "17th edition",
  edition16: "16th edition",
  toolFields: "Source details",
  toolFieldAuthor: "Author",
  toolFieldTitle: "Title",
  toolFieldContainer: "Container",
  toolFieldPublisher: "Publisher",
  toolFieldPlace: "Place",
  toolFieldYear: "Year",
  toolFieldVolume: "Volume",
  toolFieldIssue: "Issue",
  toolFieldPages: "Pages",
  toolFieldEditor: "Editor",
  toolFieldUrl: "URL",
  toolFieldAccessed: "Date accessed",
  toolFieldDoi: "DOI",
  toolFieldChapterAuthor: "Chapter author",
  toolFieldChapterTitle: "Chapter title",
  toolFieldInstitution: "Institution",
  toolFieldArticleTitle: "Article title",
  toolFieldJournalName: "Journal name",
  toolFieldWebsiteName: "Website name",
  toolFieldBookTitle: "Book title",
  toolFieldPageCited: "Page cited",
  toolFieldPageRange: "Page range",
  toolFieldPageTitle: "Page title",
  toolFieldPlaceOfPublication: "Place of publication",
  toolFieldTitleField: "Title",
  toolFieldYearField: "Year",
  toolFieldSourceTitle: "Title",
  toolFieldSourceTitleHint: "The title of the work you are citing.",
  toolOptional: "Optional",
  toolRequired: "Required",
  toolFieldMissingLabel: "Missing",
  toolMoreOptions: "More options",
  toolShowOptions: "Show options",
  toolHideOptions: "Hide options",

  // ---- tool: actions and states ----
  toolStart: "Generate citation",
  toolStartShort: "Generate",
  toolStartMissing: "Add the source details first",
  toolSourceLabel: "Source",
  toolSourcePlaceholder: "URL, DOI, ISBN, or book title",
  toolExampleNote:
    "This example is prefilled — clear it and type your own source.",
  toolClear: "Clear",
  toolExample: "Try an example",
  toolWork: "Formatting…",
  toolCopied: "Copied",
  toolCopy: "Copy",
  toolCopyFootnote: "Copy footnote",
  toolCopyBibliography: "Copy bibliography",
  toolCopyParenthetical: "Copy parenthetical",
  toolDownload: "Download",
  toolDownloadTxt: "Download .txt",
  toolDownloadBib: "Download .bib",
  toolReset: "Start over",
  toolError: "That citation could not be formatted",
  toolErrorHint: "Check the fields and try again.",
  toolWorkbenchLabel: "Citation workbench",
  toolResultsLabel: "Formatted citation",
  toolEmptyResult: "Your formatted citation appears here.",
  toolEmptyResultHint: "Fill in the source details, then format.",
  toolMissingListTitle: "Missing fields",
  toolMissingListHint: "These were not supplied, so they are marked rather than guessed.",
  toolRuleBasis: "Rule basis",
  toolFootnoteTab: "Footnote",
  toolBibliographyTab: "Bibliography",
  toolParentheticalTab: "Parenthetical",
  toolFootnoteLabel: "First footnote",
  toolBibliographyLabel: "Bibliography entry",
  toolParentheticalLabel: "In-text citation",
  toolCopyDone: "Copied to the clipboard",
  toolCopyFailed: "Copy failed — select the text and copy it by hand.",
  toolDownloaded: "Download started",
  toolFieldGroupLabel: "Source details",
  toolSourceTypeLabel: "Source type",
  toolSystemLabel: "Citation system",
  toolEditionLabel: "Chicago edition",
  toolWorkbenchNote: "Everything stays in your browser. Nothing you type is uploaded.",
  toolLede: "Enter one source — a book, journal article, or webpage — and get a Chicago footnote and bibliography entry, free, in your browser.",
  faqTitle: "FAQ",

  // ---- pricing page ----
  billingPeriodLabel: "Billing period",
  billingMonthly: "Monthly",
  billingAnnual: "Annual",
  planMostPopular: "Most popular",
  pricingStartFree: "Start formatting free",
  pricingChoosePlan: "Choose this plan",
  pricingCheckoutPending: "Opening checkout…",
  pricingComingSoon: "Coming soon",

  // ---- paywall and account ----
  paywallTitleResult: "You formatted a citation for free",
  paywallTitleLimit: "This is where the free plan stops",
  paywallDismiss: "Not now",
  paywallDismissed: "The offer is dismissed. The tool keeps working.",
  paywallBulletOne: "Fetch a source from a URL, DOI or ISBN and read its details back",
  paywallBulletTwo: "Save your citations and come back to them on any device",
  paywallBulletThree: "Unlimited source types, with a BibTeX file you can import",
  paywallTerms: "Then {price}. Cancel any time.",
  paywallWaitLine: "Paid formatting returns in about {paid}. Yours is running now.",
  paywallWaitDismiss: "See Pro",
  signInLabel: "Sign in",
  signOutLabel: "Sign out",

  // ---- contact form ----
  contactFormTitle: "Write to us",
  contactName: "Your name",
  contactEmail: "Your email",
  contactSubject: "What is it about",
  contactMessage: "Your message",
  contactSubmit: "Send message",
  contactSending: "Sending…",
  contactSuccess: "Thank you. Your message was stored and we will reply to the address you gave.",
  contactError: "Your message was not stored. Please try again.",
  contactFieldRequired: "This field is required.",
  contactFieldEmail: "Please write a valid email address.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
