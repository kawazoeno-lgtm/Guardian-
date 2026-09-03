import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeCodeForToken } from "@/lib/moneyforward";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const settingsUrl = new URL("/settings/moneyforward", url.origin);

  if (oauthError) {
    settingsUrl.searchParams.set("error", oauthError);
    return NextResponse.redirect(settingsUrl);
  }

  const cookieStore = cookies();
  const expectedState = cookieStore.get("mf_oauth_state")?.value;
  const codeVerifier = cookieStore.get("mf_code_verifier")?.value;

  if (!code || !state || !expectedState || !codeVerifier || state !== expectedState) {
    settingsUrl.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(settingsUrl);
  }

  try {
    const token = await exchangeCodeForToken({ code, codeVerifier });

    const existing = await prisma.mfConnection.findFirst();
    const data = {
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? null,
      expiresAt: token.expires_in
        ? new Date(Date.now() + token.expires_in * 1000)
        : null,
      scope: token.scope ?? null,
    };

    if (existing) {
      await prisma.mfConnection.update({ where: { id: existing.id }, data });
    } else {
      await prisma.mfConnection.create({ data });
    }

    settingsUrl.searchParams.set("connected", "1");
  } catch (err) {
    console.error(err);
    settingsUrl.searchParams.set("error", "token_exchange_failed");
  }

  cookieStore.delete("mf_oauth_state");
  cookieStore.delete("mf_code_verifier");

  return NextResponse.redirect(settingsUrl);
}
