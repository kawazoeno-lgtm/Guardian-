import { prisma } from "@/lib/prisma";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { uploadDocument, deleteDocument } from "./actions";

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function formatSize(bytes: number | null) {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function DocumentsPage() {
  const [documents, periods, tasks] = await Promise.all([
    prisma.document.findMany({
      include: { period: true, task: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.closingPeriod.findMany({ orderBy: { startDate: "desc" } }),
    prisma.closingTask.findMany({ orderBy: { title: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">書類・証憑管理</h2>
        <p className="text-slate-500 text-sm mt-1">
          決算に必要な請求書・証憑などのファイルを保管します。
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 mb-3">ファイルをアップロード</h3>
        <form
          action={uploadDocument}
          encType="multipart/form-data"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-500">ファイル</label>
            <input
              type="file"
              name="file"
              required
              className="w-full border border-slate-200 rounded px-2 py-1 text-sm bg-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">関連する決算期間</label>
            <select name="periodId" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
              <option value="">(なし)</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500">関連するタスク</label>
            <select name="taskId" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
              <option value="">(なし)</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500">アップロード者</label>
            <input name="uploadedBy" placeholder="例: 山田" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700">
              アップロード
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 mb-3">アップロード済みファイル</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                <th className="py-2 pr-2">ファイル名</th>
                <th className="py-2 pr-2">関連期間</th>
                <th className="py-2 pr-2">関連タスク</th>
                <th className="py-2 pr-2">サイズ</th>
                <th className="py-2 pr-2">アップロード日時</th>
                <th className="py-2 pr-2"></th>
              </tr>
            </thead>
            <tbody>
              {documents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    ファイルがまだありません。
                  </td>
                </tr>
              )}
              {documents.map((d) => (
                <tr key={d.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-2 pr-2">
                    <a
                      href={`/api/documents/${d.id}`}
                      className="text-brand-600 font-medium hover:underline"
                    >
                      {d.fileName}
                    </a>
                  </td>
                  <td className="py-2 pr-2 text-slate-500">{d.period?.name ?? "-"}</td>
                  <td className="py-2 pr-2 text-slate-500">{d.task?.title ?? "-"}</td>
                  <td className="py-2 pr-2 text-slate-500">{formatSize(d.size)}</td>
                  <td className="py-2 pr-2 text-slate-500">{formatDateTime(d.createdAt)}</td>
                  <td className="py-2 pr-2 text-right">
                    <form action={deleteDocument}>
                      <input type="hidden" name="id" value={d.id} />
                      <ConfirmSubmitButton
                        message="このファイルを削除しますか？"
                        className="text-xs text-red-500 hover:underline"
                      >
                        削除
                      </ConfirmSubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
