import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import PricingPage from "./PricingPage";
import AboutPage from "./AboutPage";
import ContactPage from "./ContactPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import ChicagoCitationGeneratorComparisonPage from "./ChicagoCitationGeneratorComparisonPage";
import ChicagoInTextCitationPage from "./ChicagoInTextCitationPage";
import Chicago17thVs16thEditionPage from "./Chicago17thVs16thEditionPage";
import ChicagoCitationGeneratorVsZoteroScribbrPage from "./ChicagoCitationGeneratorVsZoteroScribbrPage";
import CookiesPage from "./CookiesPage";
import RefundPage from "./RefundPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/pricing/": PricingPage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/chicago-citation-generator-comparison/": ChicagoCitationGeneratorComparisonPage,
  "/chicago-in-text-citation/": ChicagoInTextCitationPage,
  "/chicago-17th-vs-16th-edition/": Chicago17thVs16thEditionPage,
  "/chicago-citation-generator-vs-zotero-scribbr/": ChicagoCitationGeneratorVsZoteroScribbrPage,
  "/cookies/": CookiesPage,
  "/refund/": RefundPage,
};
