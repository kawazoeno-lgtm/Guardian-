import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CHANNEL_STRATEGY } from "@/lib/sns/channels";
import { ensureChannels } from "@/lib/sns/store";
import { wordpressConfig } from "@/lib/wordpress";
import { PublicationBadge } from "@/components/PublicationBadge";

const FLOW = [
  { step: "1", title: "活動する・撮る", body: "活動のたびに写真を3枚以上撮り、30秒でメモを残す。" },
  { step: "2", title: "Instagramで速報", body: "当日〜翌日に写真中心で投稿。雰囲気を伝える。" },
  { step: "3", title: "ブログで詳しく", body: "1〜2週間以内に、学び・成果を含めて記事化してHPに蓄積。" },
  { step: "4", title: "Facebookで届ける", body: "ブログ記事のリンクを付けて、ビジネス向けに成果を報告。" },
];

const BLOG_PROPOSALS = [
  {
    title: "ブログは「母艦」にする",
    body: "SNSの投稿は流れて消えますが、ブログ記事は検索に残り続けます。Instagram・Facebookのプロフィールや投稿から常にブログへ誘導し、最終的な問い合わせはホームページで受けます。",
  },
  {
    title: "記事は2種類で回す",
    body: "①活動レポート(SNSの内容を詳しくまとめたもの)と ②お役立ち記事(「月次決算の進め方」「決算前に確認すべき10項目」など検索される悩みに答える記事)。目安は各月1本ずつ。",
  },
  {
    title: "カテゴリを最初に決める",
    body: "「活動レポート」「決算・経理のコツ」「お客様事例」「お知らせ」の4つから始めると、記事が増えても整理された状態を保てます。",
  },
  {
    title: "全記事の最後に問い合わせ導線",
    body: "記事末尾に「ご相談はこちら」ボタンと、関連記事2本へのリンクを必ず置きます。読んで終わりにしないことが成果につながります。",
  },
  {
    title: "ホームページ側の改善提案",
    body: "トップページにInstagramの最新投稿の埋め込みと「最新の活動」欄を設けると、更新されている会社という印象になります。サービス・料金・代表挨拶・よくある質問・問い合わせフォームの5ページは最低限そろえましょう。",
  },
];

function startOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  const channels = await ensureChannels();
  const meta = await prisma.metaConnection.findFirst();
  const wpConfigured = wordpressConfig().isConfigured;

  const monthly = await prisma.channelPublication.groupBy({
    by: ["channel"],
    where: { status: "PUBLISHED", publishedAt: { gte: startOfMonth() } },
    _count: { _all: true },
  });

  const recent = await prisma.activityPost.findMany({
    orderBy: { activityDate: "desc" },
    take: 5,
    include: { publications: true },
  });

  const apiStatus = {
    INSTAGRAM: Boolean(meta?.igUserId),
    FACEBOOK: Boolean(meta?.pageId),
    BLOG: wpConfigured,
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">発信戦略</h2>
          <p className="text-slate-500 text-sm mt-1">
            Instagram・Facebook・ホームページ(ブログ)の役割を分け、1つの活動を3つのチャネルで活かします。
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/settings/sns"
            className="border border-slate-200 rounded px-4 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            連携設定
          </Link>
          <Link
            href="/marketing/posts"
            className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700"
          >
            ＋ 活動を記録する
          </Link>
        </div>
      </div>

      {/* チャネルごとの役割と今月の進捗 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {channels.map((c) => {
          const s = CHANNEL_STRATEGY[c.key];
          const done = monthly.find((m) => m.channel === c.key)?._count._all ?? 0;
          const pct = c.targetPerMonth ? Math.min(100, Math.round((done / c.targetPerMonth) * 100)) : 0;
          return (
            <div key={c.key} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  {s.icon} {s.displayName}
                </h3>
                <span
                  className={`text-xs rounded-full px-2 py-0.5 ${
                    apiStatus[c.key] ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {apiStatus[c.key] ? "API連携中" : "手動運用"}
                </span>
              </div>
              <p className="text-sm text-slate-600">{c.purpose ?? s.role}</p>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>今月の投稿</span>
                  <span>
                    {done} / {c.targetPerMonth} 本
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <dl className="text-xs text-slate-500 space-y-1">
                <div>
                  <dt className="inline font-medium text-slate-600">対象: </dt>
                  <dd className="inline">{s.audience}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-slate-600">トーン: </dt>
                  <dd className="inline">{s.tone}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-slate-600">形式: </dt>
                  <dd className="inline">{s.format}</dd>
                </div>
              </dl>
              <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                {s.contents.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="text-xs text-slate-400">KPI: {s.kpi.join(" / ")}</p>
              {c.profileUrl ? (
                <a
                  href={c.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-sm text-brand-600 font-medium hover:underline"
                >
                  {c.handle || c.profileUrl} を開く ↗
                </a>
              ) : (
                <Link href="/settings/sns" className="inline-block text-sm text-amber-600 hover:underline">
                  URLが未登録です → 登録する
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* 1つの活動を3チャネルに展開する流れ */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-semibold text-slate-700">1つの活動を3チャネルに展開する流れ</h3>
        <ol className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {FLOW.map((f) => (
            <li key={f.step} className="rounded-lg bg-brand-50 p-4">
              <p className="text-xs font-bold text-brand-700">STEP {f.step}</p>
              <p className="font-medium text-slate-800 mt-1">{f.title}</p>
              <p className="text-xs text-slate-600 mt-1">{f.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ブログ・ホームページの提案 */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-semibold text-slate-700">ホームページ・ブログの進め方(提案)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BLOG_PROPOSALS.map((p) => (
            <div key={p.title} className="rounded-lg border border-slate-100 p-4">
              <p className="font-medium text-slate-800">{p.title}</p>
              <p className="text-sm text-slate-600 mt-1">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 最近の活動記録 */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-700">最近の活動記録</h3>
          <Link href="/marketing/posts" className="text-sm text-brand-600 font-medium">
            すべて見る →
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-400">まだ活動記録がありません。</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((p) => (
              <li key={p.id} className="py-2 flex items-center justify-between gap-3">
                <Link href={`/marketing/posts/${p.id}`} className="text-sm text-slate-700 hover:text-brand-700">
                  {p.title}
                </Link>
                <div className="flex gap-2">
                  {p.publications.map((pub) => (
                    <span key={pub.id} className="flex items-center gap-1 text-xs text-slate-500">
                      {CHANNEL_STRATEGY[pub.channel as keyof typeof CHANNEL_STRATEGY]?.icon}
                      <PublicationBadge status={pub.status} />
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
