// Google sign-in for Chicagocitation. The site needs no account for the free
// tool; sign-in exists so Pro/Pro+ buyers get their metered lookups tied to one
// person. Without GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET the start route
// answers honestly (a script gets 409, a browser is sent back to the page with
// a sign-in= query) and the site keeps its free path.

const STATE_TTL_MS = 10 * 60 * 1000;

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

function randomId() {
  return crypto.randomUUID();
}

/** The site's own sign-in readiness for /api/auth/config. */
export function googleConfig(env) {
  const clientId = String(env.GOOGLE_CLIENT_ID ?? "");
  const secret = String(env.GOOGLE_CLIENT_SECRET ?? "");
  return { connected: Boolean(clientId && secret), clientId: clientId || "" };
}

function wantsJson(request) {
  const accept = String(request.headers.get("Accept") ?? "");
  const mode = String(request.headers.get("Sec-Fetch-Mode") ?? "");
  return accept.includes("application/json") || mode === "cors";
}

/** Browser start: 302 to Google, or back to the page when not connected. */
export async function startGoogle(request, env, returnTo = "/") {
  const config = googleConfig(env);
  if (!config.connected) {
    if (wantsJson(request)) {
      return { status: 409, body: { status: "error", code: "google_auth_not_configured" } };
    }
    const target = new URL(returnTo, new URL(request.url).origin);
    target.searchParams.set("sign_in", "google_auth_not_configured");
    return { status: 302, headers: { Location: target.href } };
  }
  const state = b64url(randomId());
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: new URL(request.url).origin + "/api/auth/google/callback",
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    prompt: "select_account",
  });
  return {
    status: 302,
    headers: {
      Location: `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
      "Set-Cookie": `gcs=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    },
  };
}

async function exchangeCode(env, code, redirectUri) {
  const body = new URLSearchParams({
    code,
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok || !answer?.access_token) {
    const err = new Error(`google_token_${response.status}`);
    err.code = "auth_failed";
    throw err;
  }
  const userResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${answer.access_token}` },
  });
  const user = await userResponse.json().catch(() => null);
  if (!userResponse.ok || !user?.email) {
    const err = new Error("google_userinfo_failed");
    err.code = "auth_failed";
    throw err;
  }
  return { email: user.email, name: user.name ?? user.email, sub: user.sub };
}

/** Establishes the session from the OAuth code, then redirects home. */
export async function callbackGoogle(request, env, db) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookies = request.headers.get("Cookie") ?? "";
  const expected = /(?:^|;\s*)gcs=([^;]+)/.exec(cookies)?.[1];
  if (!code || !state || state !== expected || !db) {
    return { status: 400, body: { status: "error", code: "auth_state" } };
  }
  let profile;
  try {
    profile = await exchangeCode(env, code, url.origin + "/api/auth/google/callback");
  } catch (error) {
    return { status: 401, body: { status: "error", code: error.code ?? "auth_failed" } };
  }
  const token = randomId();
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
  await db
    .prepare(
      `INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, name, tier, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, 'free', ?, ?)`
    )
    .bind(hash, hash, profile.sub, profile.email, profile.name, expiresAt, Date.now())
    .run();
  await db
    .prepare(
      `INSERT INTO users (id, email, google_sub, name, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (email) DO UPDATE SET google_sub = excluded.google_sub, name = excluded.name`
    )
    .bind(randomId(), profile.email, profile.sub, profile.name, Date.now())
    .run();
  return {
    status: 302,
    headers: {
      Location: "/?auth=signed_in",
      "Set-Cookie": `shipsite_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
    },
  };
}

/** /api/auth/me's {authenticated, user} shape. */
export async function me(db, cookieHeader) {
  const session = await (await import("./db.mjs")).sessionForToken(db, cookieHeader);
  if (!session) return { status: 200, body: { authenticated: false, user: null } };
  return {
    status: 200,
    body: { authenticated: true, user: { email: session.user_email, name: session.name } },
  };
}

/** Clears the session cookie; the caller answers {ok:true}. */
export function logout() {
  return {
    status: 200,
    headers: {
      "Set-Cookie": "shipsite_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    },
  };
}
