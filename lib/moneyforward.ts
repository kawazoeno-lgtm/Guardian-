import crypto from "crypto";

export function base64url(input: Buffer) {
  return input
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function generateCodeVerifier() {
  return base64url(crypto.randomBytes(32));
}

export function generateCodeChallenge(verifier: string) {
  const hash = crypto.createHash("sha256").update(verifier).digest();
  return base64url(hash);
}

export function generateState() {
  return base64url(crypto.randomBytes(16));
}

export function mfConfig() {
  const clientId = process.env.MF_CLIENT_ID ?? "";
  const clientSecret = process.env.MF_CLIENT_SECRET ?? "";
  const redirectUri =
    process.env.MF_REDIRECT_URI ?? "http://localhost:3000/api/moneyforward/callback";
  const authorizeUrl =
    process.env.MF_AUTHORIZE_URL ?? "https://api.biz.moneyforward.com/authorize";
  const tokenUrl = process.env.MF_TOKEN_URL ?? "https://api.biz.moneyforward.com/token";
  const scope = process.env.MF_SCOPE ?? "openid email";

  return {
    clientId,
    clientSecret,
    redirectUri,
    authorizeUrl,
    tokenUrl,
    scope,
    isConfigured: Boolean(clientId && clientSecret),
  };
}

export async function exchangeCodeForToken(params: {
  code: string;
  codeVerifier: string;
}) {
  const config = mfConfig();

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code_verifier: params.codeVerifier,
  });

  const res = await fetch(config.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`MoneyForward token exchange failed (${res.status}): ${text}`);
  }

  return res.json() as Promise<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
  }>;
}
