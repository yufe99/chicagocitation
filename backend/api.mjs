// Chicagocitation's API router: the ten routes the plan's backend contract
// names and nothing else. Sales are held while the owner has not approved
// go-live: checkout, portal and account routes stay wired and answer 503 /
// 409 until the keys are bound; the metadata lookup is sold only to Pro and
// Pro+ buyers.

import { planAnswer, tierForCookies, usedQuota, consumeQuota, insertContact, insertEvent, grantEntitlement, orderFor, sessionForToken } from "./db.mjs";
import { googleConfig, startGoogle, callbackGoogle, me, logout } from "./auth.mjs";
import { createCheckout, handleWebhook, customerTier, writeFunnelEvent, orderDigest, eventFlags } from "./pay.mjs";
import { lookup } from "./metadata.mjs";
import { formatCitation, ruleBasis } from "../lib/chicago.ts";

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders },
  });
}

function errorBody(code, status) {
  return json({ error: code }, status);
}

/** Browser navigation (Accept text/html or Sec-Fetch-Mode navigate) vs script (JSON). */
function wantsJson(request) {
  const accept = request.headers.get("Accept") ?? "";
  const mode = request.headers.get("Sec-Fetch-Mode") ?? "";
  return !(accept.includes("text/html") || mode === "navigate");
}

/** Crawler User-Agent (named tokens on word boundaries) → 403 before any provider session. */
const CRAWLER = /(?:^|\s)(?:HeadlessChrome|PhantomJS|Playwright|Puppeteer|Cypress|selenium|Googlebot|bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot)(?:\s|$)/i;
function crawlerBlock(request) {
  return CRAWLER.test(request.headers.get("User-Agent") ?? "");
}

// Simple in-memory rate limits (per Worker isolate): metadata 30/min + 60/hour
// per account; pay/plan 60/min/IP; checkout 10/min/IP; contact 5/hour/IP.
const hits = new Map();
function rateLimit(key, { perMinute, perHour }) {
  const now = Date.now();
  const entry = hits.get(key) ?? { min: [], hour: [] };
  entry.min = entry.min.filter((t) => now - t < 60_000);
  entry.hour = entry.hour.filter((t) => now - t < 3_600_000);
  if (entry.min.length >= perMinute || entry.hour.length >= perHour) return false;
  entry.min.push(now);
  entry.hour.push(now);
  hits.set(key, entry);
  return true;
}

const TIER_ALLOWANCE = { free: 0, pro: 150, pro_plus: 300 };
const TIER_NAMES = { pro: "Pro", pro_plus: "Pro+" };

function paywallFor(tier) {
  return { id: "intro-pro", tierId: "pro", limits: TIER_ALLOWANCE, allowance: TIER_ALLOWANCE.pro };
}

async function handle(request, env, ctx) {
  const url = new URL(request.url);
  const db = env.DB;
  const method = request.method;

  // POST /api/metadata/lookup — automatic source metadata (Pro/Pro+ only).
  if (url.pathname === "/api/metadata/lookup" && method === "POST") {
    if (!rateLimit(`meta:${url.searchParams.get("email") ?? request.headers.get("X-Forwarded-For") ?? "ip"}`, { perMinute: 30, perHour: 60 })) {
      return errorBody("rate_limited", 429);
    }
    const body = await request.json().catch(() => null);
    if (!body) return errorBody("bad_request", 400);
    const { sourceType, identifier } = body;
    if (!sourceType || !identifier) return errorBody("metadata_empty", 400);
    const tier = tierForCookies(db, request.headers.get("Cookie"));
    if (!tier || tier === "free") {
      const limits = TIER_ALLOWANCE;
      return json({ error: tier ? "upgrade_required" : "auth_required", limits }, tier ? 402 : 401);
    }
    const allowance = TIER_ALLOWANCE[tier] ?? 0;
    const email = (await sessionForToken(db, request.headers.get("Cookie")))?.user_email;
    const used = await usedQuota(db, email, new Date().toISOString().slice(0, 7));
    if (used >= allowance) return errorBody("quota_exceeded", 429);
    let metadata;
    try {
      metadata = await lookup(env, { sourceType, identifier });
    } catch (error) {
      if (error.code === "metadata_not_found") return errorBody("metadata_not_found", 404);
      if (error.code === "api_key_missing") return errorBody("metadata_not_connected", 503);
      return errorBody("metadata_provider_error", 502);
    }
    await consumeQuota(db, email, new Date().toISOString().slice(0, 7));
    // The engine formats what the lookup found: a first footnote and a
    // bibliography entry, with the rule basis beside them.
    const type =
      metadata.type === "journal_article" || metadata.type === "webpage"
        ? metadata.type
        : "book";
    const system = "notes_bibliography";
    const edition = "17";
    const source = {
      source: metadata.doi || "",
      author: (metadata.authors ?? []).join("; "),
      title: metadata.title ?? "",
      publisher: metadata.container ?? metadata.publisher ?? "",
      place: "",
      year: metadata.year != null ? String(metadata.year) : "",
      volume: metadata.volume ?? "",
      issue: metadata.issue ?? "",
      pages: metadata.pages ?? "",
      locator: "",
    };
    const formatted = formatCitation(source, type, system, edition);
    const missing = [];
    if (!metadata.title) missing.push("title");
    if (!metadata.authors?.length) missing.push("author");
    return json({
      metadata,
      footnote: formatted.note,
      bibliography: formatted.bibliography,
      rule_basis: ruleBasis(system, edition),
      edition,
      missing_fields: missing,
    });
  }

  // GET /api/pay/plan — the pricing contract, server-side.
  if (url.pathname === "/api/pay/plan" && method === "GET") {
    if (!rateLimit(`plan:${request.headers.get("X-Forwarded-For") ?? "ip"}`, { perMinute: 60, perHour: 60 })) {
      return errorBody("rate_limited", 429);
    }
    const tier = tierForCookies(db, request.headers.get("Cookie"));
    const paid = tier && tier !== "free";
    const limits = TIER_ALLOWANCE;
    const email = (await sessionForToken(db, request.headers.get("Cookie")))?.user_email;
    const used = paid ? await usedQuota(db, email, new Date().toISOString().slice(0, 7)) : { lookups: 0, documents: 0 };
    const plan = paid ? TIER_NAMES[tier] ?? null : null;
    return json({
      paid,
      plan,
      limits,
      used,
      plans: planAnswer().tiers.map((t) => ({ id: t.id, name: t.name, price: t.price, limits: t.limits, metadata_allowance: t.limits.metadata_allowance })),
      offers: [{ id: "intro-pro", tierId: "pro", limits: TIER_ALLOWANCE.pro }],
    });
  }

  // GET /api/auth/config — whether sign-in is connected.
  if (url.pathname === "/api/auth/config" && method === "GET") {
    const config = googleConfig(env);
    return json({ sign_in_ready: config.connected });
  }

  // GET /api/auth/me — the visitor's identity.
  if (url.pathname === "/api/auth/me" && method === "GET") {
    const session = tierForCookies(db, request.headers.get("Cookie"));
    const user = session ? { email: session.user_email, name: session.name ?? null } : null;
    return json({ authenticated: Boolean(session), user });
  }

  // POST /api/auth/logout — end the session.
  if (url.pathname === "/api/auth/logout" && method === "POST") {
    const result = logout();
    return json({ ok: result.ok });
  }

  // GET /api/auth/google/start — redirect to Google, or the not-configured page.
  if (url.pathname === "/api/auth/google/start" && method === "GET") {
    const config = googleConfig(env);
    if (!config.connected) {
      if (wantsJson(request)) return errorBody("sign_in_not_configured", 409);
      const target = new URL("/?sign_in=google_auth_not_configured", url.origin);
      target.searchParams.set("return_to", url.searchParams.get("return_to") ?? "/");
      return Response.redirect(target.href, 302);
    }
    const result = await startGoogle(env, url.searchParams.get("return_to") ?? "/");
    return new Response(null, { status: result.status, headers: result.headers });
  }

  // GET /api/auth/google/callback — exchange the code, set the cookie.
  if (url.pathname === "/api/auth/google/callback" && method === "GET") {
    return callbackGoogle(request, env, db);
  }

  // GET /api/pay/checkout — create the hosted checkout.
  if (url.pathname === "/api/pay/checkout" && method === "GET") {
    if (crawlerBlock(request)) return errorBody("crawler_blocked", 403);
    if (!rateLimit(`checkout:${request.headers.get("X-Forwarded-For") ?? "ip"}`, { perMinute: 10, perHour: 10 })) {
      return errorBody("rate_limited", 429);
    }
    const tier = url.searchParams.get("tier");
    const billingPeriod = url.searchParams.get("billing_period");
    if (!tier || !["monthly", "yearly"].includes(billingPeriod)) return errorBody("bad_request", 400);
    const session = tierForCookies(db, request.headers.get("Cookie"));
    if (!session) {
      const target = new URL("/api/auth/google/start", url.origin);
      target.searchParams.set("return_to", url.pathname + url.search);
      if (wantsJson(request)) return errorBody("auth_required", 401);
      return Response.redirect(target.href, 302);
    }
    const planId = tier === "Pro" ? "pro" : tier === "Pro+" ? "pro_plus" : tier;
    const siteVersion = String(env.SHIPSITE_EVENT_VERSION ?? "");
    const MOMENTS = ["wait", "limit", "result", "export", "return", "page"];
    const rawOffer = url.searchParams.get("offer");
    const offer = rawOffer && /^[a-z0-9_\-]{1,40}$/i.test(rawOffer) ? rawOffer : billingPeriod;
    const rawVariant = url.searchParams.get("variant");
    const variant = rawVariant && /^[a-z0-9_\-]{1,40}$/i.test(rawVariant) ? rawVariant : "control";
    const rawMoment = url.searchParams.get("moment");
    const moment = rawMoment && MOMENTS.includes(rawMoment) ? rawMoment : "page";
    const rawRef = url.searchParams.get("sfr");
    const ref = rawRef && /^[0-9a-f]{16}$/i.test(rawRef) ? rawRef.toLowerCase() : undefined;
    const attribution = { offer_id: offer, variant, moment, ...(ref ? { ref } : {}) };
    const flags = eventFlags(request, env);
    const metadata = {
      shipsite_project_id: String(env.SHIPSITE_PROJECT_ID ?? ""),
      shipsite_tier_id: planId,
      shipsite_offer: offer,
      shipsite_variant: variant,
      shipsite_moment: moment,
      ...(ref ? { shipsite_ref: ref } : {}),
    };
    try {
      const result = await createCheckout(env, {
        tier,
        billingPeriod,
        returnTo: url.searchParams.get("return_to") ?? "/",
        metadata,
      });
      // Server-only funnel event, written once the provider checkout exists.
      const opaqueId = String(result.order_id ?? result.id ?? result.checkout_id ?? result.checkout_url ?? "");
      await writeFunnelEvent(db, {
        name: "checkout_started",
        props: {
          path: "/api/pay/checkout",
          plan_id: planId,
          ...attribution,
          order_id: orderDigest(opaqueId),
          provider: "waffo",
          ...(siteVersion ? { site_version_id: siteVersion } : {}),
          ...flags,
        },
      });
      return Response.redirect(result.checkout_url, 302);
    } catch (error) {
      await writeFunnelEvent(db, {
        name: "checkout_error",
        props: {
          path: "/api/pay/checkout",
          plan_id: planId,
          ...attribution,
          reason:
            error.code === "unknown_tier"
              ? "invalid_plan"
              : error.code === "timeout" || error.code === "network"
                ? "timeout_or_network"
                : "other",
          ...(siteVersion ? { site_version_id: siteVersion } : {}),
          ...flags,
        },
      });
      if (error.code === "payment_not_connected") return errorBody("payment_not_connected", 503);
      if (error.code === "provider_error") return errorBody("provider_error", 502);
      if (error.code === "unknown_tier") return errorBody("unknown_tier", 400);
      return errorBody("provider_error", 502);
    }
  }

  // GET /api/pay/return — where Waffo sends the buyer back.
  if (url.pathname === "/api/pay/return" && method === "GET") {
    const order = url.searchParams.get("order_id") ? await orderFor(db, url.searchParams.get("order_id")) : null;
    const status = order?.status === "completed" ? "complete" : order?.status === "refunded" ? "failed" : "pending";
    return json({ status });
  }

  // POST /api/pay/webhook — Waffo notifications (idempotent by event_id).
  if (url.pathname === "/api/pay/webhook" && method === "POST") {
    const result = await handleWebhook(request, env, db);
    return json(result.body, result.status);
  }

  // GET /api/pay/portal — the buyer's platform self-service page.
  if (url.pathname === "/api/pay/portal" && method === "GET") {
    const session = tierForCookies(db, request.headers.get("Cookie"));
    if (!session) {
      const target = new URL("/api/auth/google/start", url.origin);
      target.searchParams.set("return_to", url.pathname);
      if (wantsJson(request)) return errorBody("auth_required", 401);
      return Response.redirect(target.href, 302);
    }
    const tier = await customerTier(db, session.user_email);
    if (!tier) return json({ signed_in: true, portal_url: null });
    const key = env.SHIPSITE_ENVIRONMENT === "production" ? env.WAFFO_MERCHANT_PRIVATE_KEY : env.WAFFO_MERCHANT_TEST_PRIVATE_KEY;
    const merchantId = env.SHIPSITE_ENVIRONMENT === "production" ? env.WAFFO_MERCHANT_ID : env.WAFFO_MERCHANT_TEST_ID;
    if (!key || !merchantId) return errorBody("payment_not_connected", 503);
    const response = await fetch("https://api.waffo.ai/api/v1/portal", {
      headers: { "X-Merchant-Id": merchantId, "X-Merchant-Private-Key": key, "Accept": "application/json" },
    });
    const answer = await response.json().catch(() => null);
    if (!response.ok || !answer?.portal_url) return errorBody("provider_error", 502);
    return json({ signed_in: true, portal_url: answer.portal_url });
  }

  // POST /api/_site/contact — the contact form's storage.
  if (url.pathname === "/api/_site/contact" && method === "POST") {
    if (!rateLimit(`contact:${request.headers.get("X-Forwarded-For") ?? "ip"}`, { perMinute: 5, perHour: 5 })) {
      return errorBody("rate_limited", 429);
    }
    const body = await request.json().catch(() => null);
    const form = body?.form ?? body;
    const name = String(form?.name ?? "").trim();
    const email = String(form?.email ?? "").trim();
    const message = String(form?.message ?? "").trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      return errorBody("bad_request", 400);
    }
    if (!db) {
      return errorBody("database_unavailable", 503);
    }
    const messageId = await insertContact(db, { path: url.searchParams.get("path") ?? "/contact/", name, email, message });
    return json({ ok: true, messageId });
  }

  // POST /api/_site/events — the site's own analytics events. The server-only
  // funnel names (written by this Worker into shipsite_events) are refused
  // here: a page can never report them.
  if (url.pathname === "/api/_site/events" && method === "POST") {
    const body = await request.json().catch(() => null);
    const forbidden = [
      "checkout_started",
      "checkout_completed",
      "checkout_error",
      "checkout_expired",
      "purchase",
      "refund",
      "payment_failed",
      "paid_task",
      "webhook_event",
    ];
    if (!body || typeof body.name !== "string" || forbidden.includes(body.name)) {
      return errorBody("forbidden_name", 400);
    }
    if (!db) {
      // No event storage bound: acknowledge the failure, never a false ok.
      return errorBody("database_unavailable", 503);
    }
    try {
      await insertEvent(db, { name: body.name, path: body.path ?? "/", props: body.props ?? {}, sid: body.sid, aggregate: true });
    } catch (error) {
      if (error?.code === "database_unavailable") return errorBody("database_unavailable", 503);
      return errorBody("event_write_failed", 500);
    }
    return json({ ok: true });
  }

  return errorBody("not_found", 404);
}

export { handle as handleApi };
