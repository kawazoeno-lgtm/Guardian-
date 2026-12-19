// Meta Graph API(Facebookページ + Instagramビジネスアカウント)連携。
// 1つのMetaアプリ・1回のFacebookログインで、Facebookページと
// そこに紐づくInstagramプロアカウントの両方を扱える。

import crypto from "crypto";

export type MetaPage = {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: { id: string; username?: string };
};

export function metaConfig() {
  const appId = process.env.META_APP_ID ?? "";
  const appSecret = process.env.META_APP_SECRET ?? "";
  const redirectUri =
    process.env.META_REDIRECT_URI ?? "http://localhost:3000/api/meta/callback";
  const graphVersion = process.env.META_GRAPH_VERSION ?? "v21.0";
  const scope =
    process.env.META_SCOPE ??
    [
      "pages_show_list",
      "pages_read_engagement",
      "pages_manage_posts",
      "business_management",
      "instagram_basic",
      "instagram_content_publish",
    ].join(",");

  return {
    appId,
    appSecret,
    redirectUri,
    graphVersion,
    scope,
    graphBase: `https://graph.facebook.com/${graphVersion}`,
    dialogUrl: `https://www.facebook.com/${graphVersion}/dialog/oauth`,
    isConfigured: Boolean(appId && appSecret),
  };
}

export function generateState() {
  return crypto.randomBytes(16).toString("hex");
}

async function graphGet<T>(path: string, params: Record<string, string>) {
  const { graphBase } = metaConfig();
  const url = new URL(`${graphBase}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `Meta API error (${res.status}): ${json?.error?.message ?? JSON.stringify(json)}`
    );
  }
  return json as T;
}

async function graphPost<T>(path: string, params: Record<string, string>) {
  const { graphBase } = metaConfig();
  const res = await fetch(`${graphBase}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `Meta API error (${res.status}): ${json?.error?.message ?? JSON.stringify(json)}`
    );
  }
  return json as T;
}

// 認可コード → 短期ユーザートークン → 長期ユーザートークン(約60日)
export async function exchangeCodeForLongLivedToken(code: string) {
  const config = metaConfig();
  const short = await graphGet<{ access_token: string }>("/oauth/access_token", {
    client_id: config.appId,
    client_secret: config.appSecret,
    redirect_uri: config.redirectUri,
    code,
  });
  const long = await graphGet<{ access_token: string; expires_in?: number }>(
    "/oauth/access_token",
    {
      grant_type: "fb_exchange_token",
      client_id: config.appId,
      client_secret: config.appSecret,
      fb_exchange_token: short.access_token,
    }
  );
  return long;
}

// ログインユーザーが管理するFacebookページと、紐づくInstagramアカウント
export async function fetchManagedPages(userToken: string) {
  const res = await graphGet<{ data: MetaPage[] }>("/me/accounts", {
    fields: "id,name,access_token,instagram_business_account{id,username}",
    access_token: userToken,
  });
  return res.data ?? [];
}

// Facebookページに投稿(画像があれば写真投稿、なければテキスト投稿)
export async function publishToFacebookPage(params: {
  pageId: string;
  pageToken: string;
  message: string;
  imageUrl?: string | null;
}) {
  if (params.imageUrl) {
    const res = await graphPost<{ id: string; post_id?: string }>(
      `/${params.pageId}/photos`,
      { url: params.imageUrl, caption: params.message, access_token: params.pageToken }
    );
    const postId = res.post_id ?? res.id;
    return { id: postId, url: `https://www.facebook.com/${postId}` };
  }
  const res = await graphPost<{ id: string }>(`/${params.pageId}/feed`, {
    message: params.message,
    access_token: params.pageToken,
  });
  return { id: res.id, url: `https://www.facebook.com/${res.id}` };
}

// Instagramに画像投稿(コンテナ作成 → 公開)。画像は公開URLが必須。
export async function publishToInstagram(params: {
  igUserId: string;
  pageToken: string;
  caption: string;
  imageUrl: string;
}) {
  const container = await graphPost<{ id: string }>(`/${params.igUserId}/media`, {
    image_url: params.imageUrl,
    caption: params.caption,
    access_token: params.pageToken,
  });
  const published = await graphPost<{ id: string }>(
    `/${params.igUserId}/media_publish`,
    { creation_id: container.id, access_token: params.pageToken }
  );
  const media = await graphGet<{ permalink?: string }>(`/${published.id}`, {
    fields: "permalink",
    access_token: params.pageToken,
  }).catch(() => ({ permalink: undefined }));
  return { id: published.id, url: media.permalink ?? null };
}
