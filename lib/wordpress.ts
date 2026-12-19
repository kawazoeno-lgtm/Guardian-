// ホームページ(WordPress)のブログ連携。
// WordPress標準のREST API + 「アプリケーションパスワード」で認証する。
// 認証情報は秘密情報なのでDBではなく .env にだけ置く。
// 安全のため、記事は常に「下書き」として送り、公開はWordPress側で確認してから行う。

export function wordpressConfig() {
  const siteUrl = (process.env.WP_SITE_URL ?? "").replace(/\/+$/, "");
  const username = process.env.WP_USERNAME ?? "";
  const appPassword = process.env.WP_APP_PASSWORD ?? "";
  return {
    siteUrl,
    username,
    appPassword,
    isConfigured: Boolean(siteUrl && username && appPassword),
  };
}

function authHeader() {
  const { username, appPassword } = wordpressConfig();
  return "Basic " + Buffer.from(`${username}:${appPassword}`).toString("base64");
}

// 接続確認:ログインユーザー情報が取れればOK
export async function checkWordpressConnection() {
  const config = wordpressConfig();
  if (!config.isConfigured) return { ok: false as const, message: "未設定" };
  try {
    const res = await fetch(`${config.siteUrl}/wp-json/wp/v2/users/me`, {
      headers: { Authorization: authHeader() },
      cache: "no-store",
    });
    if (!res.ok) return { ok: false as const, message: `接続エラー (${res.status})` };
    const me = await res.json();
    return { ok: true as const, message: `${me?.name ?? config.username} として接続済み` };
  } catch (err) {
    return { ok: false as const, message: (err as Error).message };
  }
}

export async function createWordpressDraft(params: { title: string; content: string }) {
  const config = wordpressConfig();
  const res = await fetch(`${config.siteUrl}/wp-json/wp/v2/posts`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ title: params.title, content: params.content, status: "draft" }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`WordPress API error (${res.status}): ${json?.message ?? ""}`);
  }
  const editUrl = `${config.siteUrl}/wp-admin/post.php?post=${json.id}&action=edit`;
  return { id: String(json.id), url: editUrl };
}
