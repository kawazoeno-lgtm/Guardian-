import { prisma } from "@/lib/prisma";
import { metaConfig, type MetaPage } from "@/lib/meta";
import { checkWordpressConnection, wordpressConfig } from "@/lib/wordpress";
import { CHANNEL_STRATEGY } from "@/lib/sns/channels";
import { ensureChannels } from "@/lib/sns/store";
import AutoSubmitSelect from "@/components/AutoSubmitSelect";
import { selectMetaPage, updateChannel } from "./actions";

const ERROR_MESSAGE: Record<string, string> = {
  not_configured: "META_APP_ID / META_APP_SECRET が設定されていません。.env に登録してください。",
  invalid_state: "認証に失敗しました(state不一致)。もう一度お試しください。",
  token_exchange_failed: "トークン取得に失敗しました。Metaアプリの設定・リダイレクトURIをご確認ください。",
  access_denied: "Facebook側で連携が許可されませんでした。",
};

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
        ok ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

export default async function SnsSettingsPage({
  searchParams,
}: {
  searchParams: { connected?: string; error?: string };
}) {
  const channels = await ensureChannels();
  const meta = await prisma.metaConnection.findFirst();
  const metaCfg = metaConfig();
  const wpCfg = wordpressConfig();
  const wpStatus = await checkWordpressConnection();
  const pages: MetaPage[] = meta ? JSON.parse(meta.pagesJson) : [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">SNS・ホームページ連携</h2>
        <p className="text-slate-500 text-sm mt-1">
          Instagram・Facebook・ホームページ(ブログ)の3チャネルをつなげて、活動記録から各チャネルへ発信します。
        </p>
      </div>

      {searchParams.connected === "1" && (
        <div className="bg-emerald-50 text-emerald-700 text-sm rounded-lg p-3 border border-emerald-200">
          Facebook / Instagram との連携が完了しました。
        </div>
      )}
      {searchParams.connected === "nopage" && (
        <div className="bg-amber-50 text-amber-700 text-sm rounded-lg p-3 border border-amber-200">
          ログインは完了しましたが、管理しているFacebookページが見つかりませんでした。ページの管理者権限をご確認ください。
        </div>
      )}
      {searchParams.error && (
        <div className="bg-red-50 text-red-700 text-sm rounded-lg p-3 border border-red-200">
          {ERROR_MESSAGE[searchParams.error] ?? "エラーが発生しました。"}
        </div>
      )}

      {/* ① アカウント情報(URL・役割・目標本数) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 className="font-semibold text-slate-700">① アカウント情報と役割</h3>
          <p className="text-xs text-slate-400 mt-1">
            各チャネルのURLと役割を登録します。API連携が無くても、ここを埋めればダッシュボードからすぐ開けます。
          </p>
        </div>
        {channels.map((c) => {
          const s = CHANNEL_STRATEGY[c.key];
          return (
            <form
              key={c.key}
              action={updateChannel}
              className="border border-slate-100 rounded-lg p-4 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              <input type="hidden" name="key" value={c.key} />
              <p className="sm:col-span-2 font-medium text-slate-700">
                {s.icon} {s.displayName}
              </p>
              <div>
                <label className="text-xs text-slate-500">URL</label>
                <input
                  name="profileUrl"
                  defaultValue={c.profileUrl ?? ""}
                  placeholder={
                    c.key === "INSTAGRAM"
                      ? "https://www.instagram.com/xxxx/"
                      : c.key === "FACEBOOK"
                        ? "https://www.facebook.com/xxxx"
                        : "https://example.com/blog/"
                  }
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">アカウント名 / ページ名</label>
                <input
                  name="handle"
                  defaultValue={c.handle ?? ""}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-500">役割(このチャネルで何を伝えるか)</label>
                <input
                  name="purpose"
                  defaultValue={c.purpose ?? ""}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">月間目標本数</label>
                <input
                  type="number"
                  min={0}
                  name="targetPerMonth"
                  defaultValue={c.targetPerMonth}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700"
                >
                  保存
                </button>
              </div>
            </form>
          );
        })}
      </section>

      {/* ② Meta(Facebook + Instagram) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-700">② Facebook / Instagram 投稿連携(Meta)</h3>
            <p className="text-xs text-slate-400 mt-1">
              Facebookログイン1回で、Facebookページと紐づくInstagramプロアカウントの両方に投稿できるようになります。
            </p>
          </div>
          <StatusPill ok={Boolean(meta)} label={meta ? "連携中" : "未連携"} />
        </div>

        {!metaCfg.isConfigured && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
            META_APP_ID / META_APP_SECRET が未設定です。Meta for Developers でアプリを作成し、
            <code>.env</code> に設定してください(手順は README を参照)。
          </p>
        )}

        {meta && (
          <div className="text-sm text-slate-600 space-y-2">
            <p>
              Facebookページ: <strong>{meta.pageName ?? "(未選択)"}</strong>
            </p>
            <p>
              Instagram:{" "}
              {meta.igUserId ? (
                <strong>@{meta.igUsername ?? meta.igUserId}</strong>
              ) : (
                <span className="text-amber-600">
                  このページにInstagramプロアカウントが紐づいていません(Instagramアプリ側で「プロアカウント」に切替え、Facebookページとリンクしてください)
                </span>
              )}
            </p>
            {meta.expiresAt && (
              <p className="text-xs text-slate-400">
                トークン有効期限:{" "}
                {new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium" }).format(meta.expiresAt)}
                (期限前に再連携してください)
              </p>
            )}
            {pages.length > 1 && (
              <form action={selectMetaPage} className="flex items-center gap-2">
                <label className="text-xs text-slate-500">投稿先ページ</label>
                <AutoSubmitSelect
                  name="pageId"
                  defaultValue={meta.pageId ?? ""}
                  options={pages.map((p) => ({
                    value: p.id,
                    label: `${p.name}${p.instagram_business_account ? "(Instagramあり)" : ""}`,
                  }))}
                  className="border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </form>
            )}
          </div>
        )}

        <div className="flex gap-3">
          <a
            href="/api/meta/authorize"
            className={`inline-block rounded px-4 py-1.5 text-sm font-medium text-white ${
              metaCfg.isConfigured ? "bg-brand-600 hover:bg-brand-700" : "bg-slate-300 pointer-events-none"
            }`}
          >
            {meta ? "再連携する" : "Facebookでログインして連携する"}
          </a>
          {meta && (
            <form action="/api/meta/disconnect" method="post">
              <button
                type="submit"
                className="border border-red-300 text-red-600 rounded px-4 py-1.5 text-sm font-medium hover:bg-red-50"
              >
                連携を解除する
              </button>
            </form>
          )}
        </div>
      </section>

      {/* ③ ホームページ(WordPress) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-700">③ ホームページ / ブログ連携(WordPress)</h3>
            <p className="text-xs text-slate-400 mt-1">
              活動記録からブログ記事を「下書き」としてWordPressに送ります。公開はWordPress上で最終確認してから行います。
            </p>
          </div>
          <StatusPill ok={wpStatus.ok} label={wpStatus.ok ? "連携中" : "未連携"} />
        </div>
        <p className="text-sm text-slate-600">
          {wpCfg.isConfigured ? (
            <>
              {wpCfg.siteUrl} — {wpStatus.message}
            </>
          ) : (
            <span className="text-xs text-amber-600">
              WP_SITE_URL / WP_USERNAME / WP_APP_PASSWORD が未設定です。WordPress管理画面「ユーザー → プロフィール →
              アプリケーションパスワード」で発行し、<code>.env</code> に設定してください。
              WordPress以外(Wix・ペライチ等)の場合は、生成した原稿をコピーして貼り付ける運用になります。
            </span>
          )}
        </p>
      </section>
    </div>
  );
}
