import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CHANNEL_STRATEGY } from "@/lib/sns/channels";
import { PublicationBadge } from "@/components/PublicationBadge";
import { createActivityPost } from "../actions";

export const dynamic = "force-dynamic";

export default async function ActivityPostsPage() {
  const posts = await prisma.activityPost.findMany({
    orderBy: { activityDate: "desc" },
    include: { publications: true },
  });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">活動記録</h2>
        <p className="text-slate-500 text-sm mt-1">
          活動内容をメモするだけで、Instagram・Facebook・ブログそれぞれの原稿たたき台を自動で作成します。
        </p>
      </div>

      <form
        action={createActivityPost}
        className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <h3 className="sm:col-span-2 font-semibold text-slate-700">＋ 新しい活動を記録</h3>
        <div className="sm:col-span-2">
          <label className="text-xs text-slate-500">活動タイトル</label>
          <input
            name="title"
            required
            placeholder="例: 経営者向け「決算前チェック」勉強会を開催"
            className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-slate-500">活動日</label>
          <input
            type="date"
            name="activityDate"
            required
            defaultValue={today}
            className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-slate-500">場所(任意)</label>
          <input name="place" placeholder="例: 〇〇商工会議所" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs text-slate-500">活動メモ(何をしたか・誰と・どうだったか)</label>
          <textarea
            name="summary"
            required
            rows={4}
            placeholder="例: 地元の経営者12名が参加。決算前に確認すべき項目をワーク形式で解説。参加者から「自社の課題が整理できた」との声。"
            className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs text-slate-500">
            写真の公開URL(任意・Instagram API投稿時は必須。https:// から始まるURL)
          </label>
          <input name="imageUrl" placeholder="https://..." className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700"
          >
            記録して3チャネルの原稿を作る
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200">
        {posts.length === 0 ? (
          <p className="p-5 text-sm text-slate-400">まだ活動記録がありません。</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-4 py-2">活動日</th>
                <th className="px-4 py-2">タイトル</th>
                {Object.values(CHANNEL_STRATEGY).map((s) => (
                  <th key={s.key} className="px-4 py-2">
                    {s.icon} {s.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 text-slate-500 whitespace-nowrap">
                    {p.activityDate.toISOString().slice(0, 10)}
                  </td>
                  <td className="px-4 py-2">
                    <Link href={`/marketing/posts/${p.id}`} className="text-slate-700 hover:text-brand-700 font-medium">
                      {p.title}
                    </Link>
                  </td>
                  {Object.values(CHANNEL_STRATEGY).map((s) => {
                    const pub = p.publications.find((x) => x.channel === s.key);
                    return (
                      <td key={s.key} className="px-4 py-2">
                        <PublicationBadge status={pub?.status ?? "DRAFT"} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
