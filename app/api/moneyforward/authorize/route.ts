import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  generateCodeChallenge,
  generateCodeVerifier,
  generateState,
  mfConfig,
} from "@/lib/moneyforward";

export async function GET() {
  const config = mfConfig();

  if (!config.isConfigured) {
    return NextResponse.redirect(
      new URL(
        "/settings/moneyforward?error=not_configured",
        process.env.MF_REDIRECT_URI ?? "http://localhost:3000"
      )
    );
  }

  const verifier = generateCodeVerifier();
  const challenge = generateCodeChallenge(verifier);
  const state = generateState();

  const cookieStore = cookies();
  cookieStore.set("mf_code_verifier", verifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  cookieStore.set("mf_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  const authorizeUrl = new URL(config.authorizeUrl);
  authorizeUrl.searchParams.set("client_id", config.clientId);
  authorizeUrl.searchParams.set("redirect_uri", config.redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", config.scope);
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("code_challenge", challenge);
  authorizeUrl.searchParams.set("code_challenge_method", "S256");

  return NextResponse.redirect(authorizeUrl.toString());
}
