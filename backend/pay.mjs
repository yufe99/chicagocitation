// Waffo checkout for Chicagocitation. Product ids come from Worker vars
// (WAFFO_PRODUCT_PRO / WAFFO_PRODUCT_PRO_PLUS, per interval); the live keys
// charge production and the test keys preview. Sales are held while the
// owner has not approved go-live: with no bound keys the routes answer 503
// payment_not_connected and no page shows a buy control.

const TIERS = {
  Pro: { monthly: 7.99, yearly: 79.9 },
  "Pro+": { monthly: 13.99, yearly: 139.9 },
};
const TIER_IDS = { Pro: "pro", "Pro+": "pro_plus" };

/** Unpadded base64url SHA-256 digest of a provider's opaque checkout/order id. */
export function orderDigest(value) {
  if (value === undefined || value === null || value === "") return undefined;
  return crypto
    .createHash("sha256")
    .update(String(value))
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
    .slice(0, 80);
}

/** probe/test flags the measurement contract allows on server-only events. */
export function eventFlags(request, env) {
  const probe = request?.headers?.get?.("x-shipsite-probe") === "1";
  const test = modeFor(env) === "test";
  return { ...(probe ? { probe: 1 } : {}), ...(test ? { test: true } : {}) };
}

function waffoKeys(env, mode) {
  if (mode === "test") {
    return {
      merchantId: String(env.WAFFO_MERCHANT_TEST_ID ?? ""),
      privateKey: String(env.WAFFO_MERCHANT_TEST_PRIVATE_KEY ?? ""),
      endpoint: "https://api.waffo.ai/api/v1/checkout",
    };
  }
  return {
    merchantId: String(env.WAFFO_MERCHANT_ID ?? ""),
    privateKey: String(env.WAFFO_MERCHANT_PRIVATE_KEY ?? ""),
    endpoint: "https://api.waffo.ai/api/v1/checkout",
  };
}

function modeFor(env) {
  return env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test";
}

/** The buyer's paid tier from their session or a completed order. */
export async function customerTier(db, email) {
  if (!db || !email) return null;
  const row = await db
    .prepare(
      `SELECT tier FROM shipsite_sessions WHERE user_email = ? AND tier != 'free' AND expires_at > ?
       ORDER BY expires_at DESC LIMIT 1`
    )
    .bind(email, Date.now())
    .first();
  if (row) return row.tier;
  const order = await db
    .prepare(`SELECT tier FROM orders WHERE email = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 1`)
    .bind(email)
    .first();
  return order ? order.tier : null;
}

/** Creates the hosted checkout; throws payment_not_connected / provider_error. */
export async function createCheckout(env, { tier, billingPeriod = "monthly", returnTo = "/", origin, metadata }) {
  const price = TIERS[tier];
  if (!price) {
    const error = new Error("unknown_tier");
    error.code = "unknown_tier";
    throw error;
  }
  const period = billingPeriod === "yearly" ? "yearly" : "monthly";
  const mode = modeFor(env);
  const keys = waffoKeys(env, mode);
  const productId = String(
    env[`WAFFO_PRODUCT_${tier === "Pro" ? "PRO" : "PRO_PLUS"}_${period.toUpperCase()}`] ??
      env[`WAFFO_PRODUCT_${tier === "Pro" ? "PRO" : "PRO_PLUS"}`] ??
      ""
  );
  if (!keys.merchantId || !keys.privateKey || !productId) {
    const error = new Error("payment_not_connected");
    error.code = "payment_not_connected";
    throw error;
  }
  const base = origin ?? new URL(returnTo).origin;
  const response = await fetch(keys.endpoint, {
    method: "POST",
    headers: {
      "X-Merchant-Id": keys.merchantId,
      "X-Merchant-Private-Key": keys.privateKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_id: productId,
      return_url: `${base}/api/pay/return`,
      success_url: `${base}/api/pay/return?order=${encodeURIComponent(returnTo)}`,
      cancel_url: `${base}/pricing/`,
      customer: { email: "" },
      ...(metadata && Object.keys(metadata).length ? { metadata } : {}),
    }),
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok || !answer?.checkout_url) {
    const error = new Error("provider_error");
    error.code = "provider_error";
    error.status = 502;
    throw error;
  }
  return answer;
}

/** Enters the buyer's order so /api/pay/return can report its status. */
export async function recordOrder(env, db, { tier, billingPeriod, externalId, email }) {
  if (!db || !externalId) return;
  await db
    .prepare(
      `INSERT INTO orders (external_id, tier, interval, status, amount_usd, email, created_at)
       VALUES (?, ?, ?, 'pending', ?, ?, ?)`
    )
    .bind(externalId, tier, billingPeriod, TIERS[tier]?.[billingPeriod] ?? 0, email ?? null, Date.now())
    .run();
}

/** Writes the Worker-owned funnel events (ids evs_ + 16 hex chars). */
export async function writeFunnelEvent(db, { name, props, sid }) {
  if (!db) return;
  await db
    .prepare(
      `INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid, aggregate)
       VALUES (?, ?, ?, ?, ?, ?, 0)`
    )
    .bind(`evs_${crypto.randomBytes(8).toString("hex")}`, name, props?.path ?? "/", JSON.stringify(props ?? {}), new Date().toISOString(), sid ?? null)
    .run();
}

/** Cancels the buyer's subscription at the platform. */
export async function cancelSubscription(env, db, email) {
  if (!email) return { ok: false };
  const tier = await customerTier(db, email);
  if (!tier) return { ok: false };
  const key = modeFor(env) === "live" ? env.WAFFO_MERCHANT_PRIVATE_KEY : env.WAFFO_MERCHANT_TEST_PRIVATE_KEY;
  const merchantId = modeFor(env) === "live" ? env.WAFFO_MERCHANT_ID : env.WAFFO_MERCHANT_TEST_ID;
  if (!key || !merchantId) return { ok: false };
  const response = await fetch("https://api.waffo.ai/api/v1/subscriptions/cancel", {
    method: "POST",
    headers: { "X-Merchant-Id": merchantId, "X-Merchant-Private-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) return { ok: false };
  await db
    .prepare(`UPDATE shipsite_sessions SET tier = 'free' WHERE user_email = ?`)
    .bind(email)
    .run();
  return { ok: true };
}

/** Verifies and applies a Waffo webhook: idempotent by event_id. */
export async function handleWebhook(request, env, db) {
  const raw = await request.text();
  const signature = request.headers.get("X-Waffo-Signature") ?? "";
  const key = String(env.WAFFO_WEBHOOK_VERIFICATION_KEY ?? "");
  if (!key || !signature) {
    return { status: 400, body: { error: "invalid_signature" } };
  }
  const expected = crypto.createHmac("sha256", key).update(raw).digest("hex");
  if (!/^sha256=([a-f0-9]{64})$/i.test(signature) || signature.slice(7).toLowerCase() !== expected) {
    return { status: 400, body: { error: "invalid_signature" } };
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: "invalid_signature" } };
  }
  const eventId = String(payload?.event_id ?? "");
  if (!eventId) return { status: 400, body: { error: "invalid_signature" } };
  if (db) {
    const seen = await db.prepare(`SELECT id FROM shipsite_events WHERE name = ? AND props LIKE ?`).bind("webhook_event", `%${eventId}%`).first();
    if (seen) return { status: 200, body: { received: true, duplicate: true } };
    await db
      .prepare(`INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid, aggregate) VALUES (?, ?, ?, ?, ?, ?, 0)`)
      .bind(`evs_${crypto.randomBytes(8).toString("hex")}`, "webhook_event", "/api/pay/webhook", JSON.stringify({ event_id: eventId }), new Date().toISOString(), null)
      .run();
  }
  const type = String(payload?.type ?? "");
  const data = payload?.data ?? {};
  const tier = typeof data.tier === "string" ? data.tier : typeof data.product_tier === "string" ? data.product_tier : null;
  const amountUsd = Number(data.amount_usd ?? data.amount ?? 0);
  const email = typeof data.customer?.email === "string" ? data.customer.email : null;
  const externalId = String(data.order_id ?? data.id ?? "");
  const meta = data.metadata && typeof data.metadata === "object" ? data.metadata : payload?.metadata && typeof payload.metadata === "object" ? payload.metadata : {};
  const orderDigestValue = orderDigest(externalId);
  const attribution = {
    ...(typeof meta.shipsite_offer === "string" ? { offer_id: meta.shipsite_offer } : {}),
    ...(typeof meta.shipsite_variant === "string" ? { variant: meta.shipsite_variant } : {}),
    ...(typeof meta.shipsite_moment === "string" ? { moment: meta.shipsite_moment } : {}),
    ...(typeof meta.shipsite_ref === "string" ? { ref: meta.shipsite_ref } : {}),
  };
  const webhookFlags = { ...(modeFor(env) === "test" ? { test: true } : {}) };
  if (type === "purchase" || type === "plan_change") {
    if (db && tier && TIERS[tier]) {
      await db
        .prepare(
          `INSERT INTO orders (external_id, tier, interval, status, amount_usd, email, created_at)
           VALUES (?, ?, ?, 'completed', ?, ?, ?)
           ON CONFLICT (external_id) DO UPDATE SET status = 'completed', tier = excluded.tier, amount_usd = excluded.amount_usd`
        )
        .bind(externalId || `local-${Date.now()}`, tier, data.billing_period ?? "monthly", amountUsd, email, Date.now())
        .run();
      if (email) {
        await db.prepare(`UPDATE shipsite_sessions SET tier = ? WHERE user_email = ?`).bind(tier, email).run();
      }
      await writeFunnelEvent(db, { name: "purchase", props: { path: "/api/pay/webhook", tier, amount_usd: amountUsd, ...(orderDigestValue ? { order_id: orderDigestValue } : {}), provider: "waffo", ...attribution, ...webhookFlags } });
      if (externalId) {
        const { results: completedRows } = await db
          .prepare("SELECT props FROM shipsite_events WHERE name = 'checkout_completed'")
          .all();
        const already = completedRows.some((row) => {
          try {
            return orderDigestValue !== undefined && JSON.parse(row.props)?.order_id === orderDigestValue;
          } catch {
            return false;
          }
        });
        if (!already) {
          await writeFunnelEvent(db, {
            name: "checkout_completed",
            props: { path: "/api/pay/webhook", plan: tier, amount_usd: amountUsd, ...webhookFlags, ...(orderDigestValue ? { order_id: orderDigestValue } : {}), provider: "waffo" },
          });
        }
      }
    }
  } else if (type === "refund") {
    if (db && externalId) {
      await db.prepare(`UPDATE orders SET status = 'refunded' WHERE external_id = ?`).bind(externalId).run();
      if (email) await db.prepare(`UPDATE shipsite_sessions SET tier = 'free' WHERE user_email = ?`).bind(email).run();
      const refundId = String(data.refund_id ?? "");
      let duplicateRefund = false;
      if (refundId) {
        const { results: refundRows } = await db
          .prepare("SELECT props FROM shipsite_events WHERE name = 'refund'")
          .all();
        duplicateRefund = refundRows.some((row) => {
          try {
            return JSON.parse(row.props)?.refund_id === refundId;
          } catch {
            return false;
          }
        });
      }
      if (!duplicateRefund) {
        await writeFunnelEvent(db, { name: "refund", props: { path: "/api/pay/webhook", tier, amount_usd: amountUsd, ...(orderDigestValue ? { order_id: orderDigestValue } : {}), provider: "waffo", ...(refundId ? { refund_id: refundId } : {}), ...attribution, ...webhookFlags } });
      }
    }
  }
  return { status: 200, body: { received: true } };
}
