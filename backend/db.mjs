// D1 access for Chicagocitation's Worker. One binding (DB) serves every
// table; the schema lives in migrations/. Email is the stable identity a
// buyer is metered by, so lookups key on it wherever a visitor is signed in.

function periodFor(now) {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function eventId() {
  return `evs_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

/** The pricing contract's tiers for /api/pay/plan. */
export function planAnswer() {
  return {
    paid: false,
    plan: null,
    limits: {},
    used: {},
    plans: {
      free: { tier: "free", name: "Free", metadata_allowance: 0, price_usd: 0 },
      pro: { tier: "pro", name: "Pro", metadata_allowance: 150, price_usd: 7.99 },
      pro_plus: { tier: "pro_plus", name: "Pro+", metadata_allowance: 300, price_usd: 13.99 },
    },
    offers: [],
  };
}

/** Tier by the signed session cookie (shipsite_session cookie token). */
export async function tierForCookies(db, cookieHeader) {
  const token = String(cookieHeader ?? "").match(/shipsite_session=([^;]+)/)?.[1];
  if (!token || !db) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const { results } = await db
    .prepare(
      "SELECT tier, expires_at FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ?"
    )
    .bind(hash, Date.now())
    .all();
  return results[0]?.tier ?? null;
}

export async function sessionForToken(db, cookieHeader) {
  const token = String(cookieHeader ?? "").match(/shipsite_session=([^;]+)/)?.[1];
  if (!token || !db) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const { results } = await db
    .prepare(
      "SELECT id, user_email, name, tier FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ?"
    )
    .bind(hash, Date.now())
    .all();
  return results[0] ?? null;
}

/** Lookups used this billing month for one email. */
export async function usedQuota(db, userId, now = new Date()) {
  const period = periodFor(now);
  const { results } = await db
    .prepare("SELECT used FROM metadata_usage WHERE user_id = ? AND period = ?")
    .bind(userId, period)
    .all();
  return results[0]?.used ?? 0;
}

/** One more lookup for one email this billing month; returns the new count. */
export async function consumeQuota(db, userId, now = new Date()) {
  const period = periodFor(now);
  const used = (await usedQuota(db, userId, now)) + 1;
  await db
    .prepare(
      `INSERT INTO metadata_usage (id, user_id, period, used, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, period) DO UPDATE SET used = excluded.used, updated_at = excluded.updated_at`
    )
    .bind(eventId(), userId, period, used, Date.now())
    .run();
  return used;
}

/** A paid tier granted from a verified webhook, keyed by the buyer's email. */
export async function grantEntitlement(db, { email, tier, interval, amountUsd, externalId }) {
  if (!email || !tier) return;
  const id = eventId();
  await db
    .prepare(
      `INSERT INTO orders (id, external_id, tier, interval, status, amount_usd, email, created_at)
       VALUES (?, ?, ?, ?, 'completed', ?, ?, ?)`
    )
    .bind(id, externalId ?? null, tier, interval ?? "monthly", amountUsd ?? 0, email, Date.now())
    .run();
  await db
    .prepare(
      `UPDATE shipsite_sessions SET tier = ? WHERE user_email = ? AND tier != ?`
    )
    .bind(tier, email, tier)
    .run();
}

/** The order row for an external id, or null. */
export async function orderFor(db, externalId) {
  if (!db || !externalId) return null;
  const { results } = await db
    .prepare(
      "SELECT * FROM orders WHERE external_id = ? ORDER BY created_at DESC LIMIT 1"
    )
    .bind(externalId)
    .all();
  return results[0] ?? null;
}

/** The tier a buyer's email is entitled to (a completed order or a live session). */
export async function entitlementForEmail(db, email) {
  if (!email || !db) return null;
  const { results } = await db
    .prepare(
      `SELECT tier FROM shipsite_sessions WHERE user_email = ? AND tier != 'free' AND expires_at > ?
       UNION SELECT tier FROM orders WHERE email = ? AND status = 'completed' AND tier != 'free'
       LIMIT 1`
    )
    .bind(email, Date.now(), email)
    .all();
  return results[0]?.tier ?? null;
}

export async function orderStatus(db, externalId) {
  if (!externalId || !db) return "pending";
  const { results } = await db
    .prepare("SELECT status FROM orders WHERE external_id = ? ORDER BY created_at DESC LIMIT 1")
    .bind(externalId)
    .all();
  return results[0]?.status ?? "pending";
}

export async function insertContact(db, { path, name, email, message }) {
  const id = `msg_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
  await db
    .prepare(
      "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)"
    )
    .bind(id, path, JSON.stringify({ name, email, message }), new Date().toISOString())
    .run();
  return id;
}

/** One event row; the four Worker-written funnel names get their own id. */
export async function insertEvent(db, { name, path, props = {}, sid = null, aggregate = false }) {
  if (!db) {
    const error = new Error("event storage is not bound");
    error.code = "database_unavailable";
    throw error;
  }
  const id = eventId();
  await db
    .prepare(
      "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid, aggregate) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(id, name, path, JSON.stringify(props), new Date().toISOString(), sid, aggregate ? 1 : 0)
    .run();
  return id;
}

/** Plans table rows as a snapshot of the pricing contract. */
export async function plansSnapshot(db) {
  if (!db) return [];
  const { results } = await db.prepare("SELECT * FROM plans ORDER BY created_at").all();
  return results;
}
