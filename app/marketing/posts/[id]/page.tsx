import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CHANNEL_KEYS, CHANNEL_STRATEGY, type ChannelKey } from "@/lib/sns/channels";
import { wordpressConfig } from "@/lib/wordpress";
import { PublicationBadge, PUBLICATION_STATUS_LABEL } from "@/components/PublicationBadge";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import {
  deleteActivityPost,
  publishViaApi,
  regenerateDrafts,
  updateActivityPost,
  updatePublication,
} from "../../actions";

const FIELD: Record<ChannelKey, { name: string; rows: number }> = {
  INSTAGRAM: { name: "igCaption", rows: 10 },
  FACEBOOK: { name: "fbBody", rows: 12 },
  BLOG: { name: "blogBody", rows: 16 },
};

const API_LABEL: Record<ChannelKey, string> = {
  INSTAGRAM: "Instagramに投稿する",
  FACEBOOK: "Facebookページに投稿する",
  BLOG: "WordPressに下書き作成",
};

export default async function ActivityPostDetailPage({ params }: { params: { id: string } }) {
  const post = await prisma.activityPost.findUnique({
    where: { id: params.id },
    include: { publications: true },
  });
  if (!post) notFound();

  const meta = await prisma.metaConnection.findFirst();
  const apiReady: Record<ChannelKey, boolean> = {
    INSTAGRAM: Boolean(meta?.igUserId && post.imageUrl),
    FACEBOOK: Boolean(meta?.pageId),
    BLOG: wordpressConfig().isConfigured,
  };
  const values: Record<ChannelKey, string> = {
    INSTAGRAM: post.igCaption ?? "",
    FACEBOOK: post.fbBody ?? "",
    BLOG: post.blogBody ?? "",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/marketing/posts" className="text-xs text-brand-600">
            ← 活動記録一覧
          </Link>
          <h2 className="text-2xl font-bold text-slate-800 mt-1">{post.title}</h2>
          <p className="text-slate-500 text-sm mt-1">
            {post.activityDate.toISOString().slice(0, 10)}
            {post.place ? ` / ${post.place}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <form action={regenerateDrafts}>
            <input type="hidden" name="id" value={post.id} />
            <ConfirmSubmitButton
              message="手直しした原稿がテンプレートで上書きされます。よろしいですか?"
              className="border border-slate-200 rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              原稿を作り直す
            </ConfirmSubmitButton>
          </form>
          <form action={deleteActivityPost}>
            <input type="hidden" name="id" value={post.id} />
            <ConfirmSubmitButton
              message="この活動記録を削除しますか?"
              className="border border-red-200 rounded px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              削除
            </ConfirmSubmitButton>
          </form>
        </div>
      </div>

      {/* 原稿の編集(1つのフォームでまとめて保存) */}
      <form action={updateActivityPost} className="space-y-4">
        <input type="hidden" name="id" value={post.id} />
        <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <h3 className="sm:col-span-2 font-semibold text-slate-700">活動の基本情報</h3>
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-500">タイトル</label>
            <input name="title" required defaultValue={post.title} className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">活動日</label>
            <input
              type="date"
              name="activityDate"
              required
              defaultValue={post.activityDate.toISOString().slice(0, 10)}
              className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">場所</label>
            <input name="place" defaultValue={post.place ?? ""} className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-500">活動メモ</label>
            <textarea name="summary" required rows={3} defaultValue={post.summary} className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-500">写真の公開URL</label>
            <input name="imageUrl" defaultValue={post.imageUrl ?? ""} className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {CHANNEL_KEYS.map((key) => {
            const s = CHANNEL_STRATEGY[key];
            return (
              <div key={key} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                <h3 className="font-semibold text-slate-700">
                  {s.icon} {s.displayName}
                </h3>
                <p className="text-xs text-slate-400">{s.format}</p>
                {key === "BLOG" && (
                  <input
                    name="blogTitle"
                    defaultValue={post.blogTitle ?? ""}
                    placeholder="記事タイトル"
                    className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                  />
                )}
                <textarea
                  name={FIELD[key].name}
                  rows={FIELD[key].rows}
                  defaultValue={values[key]}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm font-mono"
                />
                <p className="text-xs text-slate-400 text-right">{values[key].length} 文字</p>
              </div>
            );
          })}
        </div>

        <button type="submit" className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700">
          原稿を保存
        </button>
      </form>

      {/* 投稿・公開状況 */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-semibold text-slate-700">投稿状況</h3>
        <p className="text-xs text-slate-400">
          API連携済みならボタンで投稿できます。未連携の場合は原稿をコピーして各アプリから投稿し、URLを記録してください。
          (原稿を編集した場合は先に「原稿を保存」してください)
        </p>
        <div className="divide-y divide-slate-100">
          {CHANNEL_KEYS.map((key) => {
            const s = CHANNEL_STRATEGY[key];
            const pub = post.publications.find((p) => p.channel === key);
            return (
              <div key={key} className="py-3 space-y-2">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-700">
                      {s.icon} {s.displayName}
                    </span>
                    <PublicationBadge status={pub?.status ?? "DRAFT"} />
                    {pub?.externalUrl && (
                      <a href={pub.externalUrl} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline">
                        投稿を開く ↗
                      </a>
                    )}
                  </div>
                  <form action={publishViaApi}>
                    <input type="hidden" name="postId" value={post.id} />
                    <input type="hidden" name="channel" value={key} />
                    <ConfirmSubmitButton
                      message={`${s.displayName} に送信します。よろしいですか?`}
                      className={`rounded px-3 py-1.5 text-sm font-medium text-white ${
                        apiReady[key] ? "bg-brand-600 hover:bg-brand-700" : "bg-slate-300 pointer-events-none"
                      }`}
                    >
                      {API_LABEL[key]}
                    </ConfirmSubmitButton>
                  </form>
                </div>
                {pub?.error && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2">{pub.error}</p>
                )}
                <form action={updatePublication} className="flex items-center gap-2 flex-wrap">
                  <input type="hidden" name="postId" value={post.id} />
                  <input type="hidden" name="channel" value={key} />
                  <select
                    name="status"
                    defaultValue={pub?.status ?? "DRAFT"}
                    className="border border-slate-200 rounded px-2 py-1 text-xs"
                  >
                    {Object.entries(PUBLICATION_STATUS_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    name="externalUrl"
                    defaultValue={pub?.externalUrl ?? ""}
                    placeholder="投稿URL(手動投稿した場合)"
                    className="flex-1 min-w-[200px] border border-slate-200 rounded px-2 py-1 text-xs"
                  />
                  <button type="submit" className="border border-slate-200 rounded px-3 py-1 text-xs text-slate-600 hover:bg-slate-50">
                    記録
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
