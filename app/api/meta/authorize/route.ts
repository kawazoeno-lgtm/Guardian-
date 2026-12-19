import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generateState, metaConfig } from "@/lib/meta";

export async function GET(req: Request) {
  const config = metaConfig();

  if (!config.isConfigured) {
    return NextResponse.redirect(new URL("/settings/sns?error=not_configured", req.url));
  }

  const state = generateState();
  cookies().set("meta_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  const url = new URL(config.dialogUrl);
  url.searchParams.set("client_id", config.appId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", config.scope);
  url.searchParams.set("response_type", "code");

  return NextResponse.redirect(url.toString());
}
