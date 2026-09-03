import { prisma } from "@/lib/prisma";
import { mfConfig } from "@/lib/moneyforward";

const ERROR_MESSAGE: Record<string, string> = {
  not_configured:
    "MF_CLIENT_ID / MF_CLIENT_SECRET が設定されていません。.env に登録してください。",
  invalid_state: "認証に失敗しました(state不一致)。もう一度お試しください。",
  token_exchange_failed:
    "トークン取得に失敗しました。クライアント情報・エンドポイントの設定をご確認ください。",
  access_denied: "MoneyForward側で連携が許可されませんでした。",
};

export default async function MoneyForwardSettingsPage({
  searchParams,
}: {
  searchParams: { connected?: string; error?: string };
}) {
  const connection = await prisma.mfConnection.findFirst();
  const config = mfConfig();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">MoneyForward連携</h2>
        <p className="text-slate-500 text-sm mt-1">
          MoneyForwardクラウド会計とOAuth連携し、決算データの取得・突合を行います。
        </p>
      </div>

      {searchParams.connected && (
        <div className="bg-emerald-50 text-emerald-700 text-sm rounded-lg p-3 border border-emerald-200">
          MoneyForwardとの連携が完了しました。
        </div>
      )}
      {searchParams.error && (
        <div className="bg-red-50 text-red-700 text-sm rounded-lg p-3 border border-red-200">
          {ERROR_MESSAGE[searchParams.error] ?? "エラーが発生しました。"}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700">連携ステータス</p>
            <p className="text-xs text-slate-400 mt-1">
              {connection
                ? `接続済み(最終更新: ${new Intl.DateTimeFormat("ja-JP", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(connection.updatedAt)})`
                : "未接続"}
            </p>
          </div>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
              connection
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {connection ? "連携中" : "未連携"}
          </span>
        </div>

        {!config.isConfigured && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
            現在 MF_CLIENT_ID / MF_CLIENT_SECRET が未設定のため連携できません。
            MoneyForwardの開発者/パートナープログラムでアプリを登録し、発行された
            クライアント情報を <code>.env</code> に設定してください。
          </p>
        )}

        <div className="flex gap-3">
          {connection ? (
            <form action="/api/moneyforward/disconnect" method="post">
              <button
                type="submit"
                className="border border-red-300 text-red-600 rounded px-4 py-1.5 text-sm font-medium hover:bg-red-50"
              >
                連携を解除する
              </button>
            </form>
          ) : (
            <a
              href="/api/moneyforward/authorize"
              className={`inline-block rounded px-4 py-1.5 text-sm font-medium text-white ${
                config.isConfigured
                  ? "bg-brand-600 hover:bg-brand-700"
                  : "bg-slate-300 pointer-events-none"
              }`}
            >
              MoneyForwardと連携する
            </a>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 text-sm text-slate-500 space-y-2">
        <h3 className="font-semibold text-slate-700">連携の仕組みについて</h3>
        <p>
          このアプリはOAuth 2.0(PKCE)を用いてMoneyForwardと連携します。
          「MoneyForwardと連携する」を押すとMoneyForward側のログイン・認可画面に
          遷移し、ユーザー自身がMoneyForward上でログイン・許可操作を行います。
          このアプリがID・パスワードを直接扱うことはありません。
        </p>
        <p>
          なお、MoneyForwardの会計クラウド製品(accounting.moneyforward.com)の
          ログイン画面(id.moneyforward.com)は同社の自社サービス向けのID基盤であり、
          外部アプリ連携用のAPIとは別物です。実際に連携する際は
          MoneyForward Developer Center等でパートナー/API利用申請を行い、
          発行されたclient_id・client_secret・エンドポイントURLを
          <code>.env</code> の <code>MF_CLIENT_ID</code> / <code>MF_CLIENT_SECRET</code> /
          <code>MF_AUTHORIZE_URL</code> / <code>MF_TOKEN_URL</code> に設定してください。
        </p>
      </div>
    </div>
  );
}
