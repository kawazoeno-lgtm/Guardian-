import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeCodeForLongLivedToken, fetchManagedPages } from "@/lib/meta";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const settingsUrl = new URL("/settings/sns", url.origin);
  const cookieStore = cookies();
  const expectedState = cookieStore.get("meta_oauth_state")?.value;
  cookieStore.delete("meta_oauth_state");

  if (oauthError) {
    settingsUrl.searchParams.set("error", "access_denied");
    return NextResponse.redirect(settingsUrl);
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    settingsUrl.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(settingsUrl);
  }

  try {
    const token = await exchangeCodeForLongLivedToken(code);
    const pages = await fetchManagedPages(token.access_token);

    // Instagramが紐づいているページを優先して初期選択
    const initial = pages.find((p) => p.instagram_business_account) ?? pages[0];

    const data = {
      userToken: token.access_token,
      expiresAt: token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null,
      pagesJson: JSON.stringify(pages),
      pageId: initial?.id ?? null,
      pageName: initial?.name ?? null,
      pageToken: initial?.access_token ?? null,
      igUserId: initial?.instagram_business_account?.id ?? null,
      igUsername: initial?.instagram_business_account?.username ?? null,
    };

    const existing = await prisma.metaConnection.findFirst();
    if (existing) {
      await prisma.metaConnection.update({ where: { id: existing.id }, data });
    } else {
      await prisma.metaConnection.create({ data });
    }
    settingsUrl.searchParams.set("connected", pages.length ? "1" : "nopage");
  } catch (err) {
    console.error(err);
    settingsUrl.searchParams.set("error", "token_exchange_failed");
  }

  return NextResponse.redirect(settingsUrl);
}
