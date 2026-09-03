import { prisma } from "@/lib/prisma";
import { TASK_CATEGORY_LABEL, PeriodStatusBadge } from "@/components/StatusBadge";
import AutoSubmitSelect from "@/components/AutoSubmitSelect";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import {
  createPeriod,
  createTask,
  deleteTask,
  updatePeriodStatus,
  updateTaskStatus,
} from "./actions";

const TASK_STATUS_OPTIONS = [
  { value: "NOT_STARTED", label: "未着手" },
  { value: "IN_PROGRESS", label: "進行中" },
  { value: "IN_REVIEW", label: "確認中" },
  { value: "DONE", label: "完了" },
];

const PERIOD_STATUS_OPTIONS = [
  { value: "OPEN", label: "未着手" },
  { value: "IN_PROGRESS", label: "決算中" },
  { value: "CLOSED", label: "確定済み" },
];

const CATEGORY_OPTIONS = Object.entries(TASK_CATEGORY_LABEL);

function formatDateInput(d: Date | null | undefined) {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const periods = await prisma.closingPeriod.findMany({
    orderBy: { startDate: "desc" },
  });

  const selectedPeriod =
    periods.find((p) => p.id === searchParams.period) ?? periods[0] ?? null;

  const partners = await prisma.partner.findMany({ orderBy: { name: "asc" } });

  const tasks = selectedPeriod
    ? await prisma.closingTask.findMany({
        where: { periodId: selectedPeriod.id },
        include: { partner: true },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">決算タスク管理</h2>
          <p className="text-slate-500 text-sm mt-1">
            決算期間ごとにタスクの進捗を管理します。
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-700">決算期間</h3>
          <details className="relative">
            <summary className="cursor-pointer text-sm text-brand-600 font-medium list-none">
              ＋ 新しい決算期間を追加
            </summary>
            <form
              action={createPeriod}
              className="absolute right-0 z-10 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg p-4 space-y-2"
            >
              <div>
                <label className="text-xs text-slate-500">名称</label>
                <input
                  name="name"
                  required
                  placeholder="例: 2026年3月度月次決算"
                  className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">種別</label>
                <select name="type" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
                  <option value="MONTHLY">月次</option>
                  <option value="YEARLY">年次</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">開始日</label>
                  <input type="date" name="startDate" required className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
                </div>
                <div>
                  <label className="text-xs text-slate-500">終了日</label>
                  <input type="date" name="endDate" required className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">決算確定期限</label>
                <input type="date" name="dueDate" required className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
              </div>
              <button
                type="submit"
                className="w-full bg-brand-600 text-white rounded py-1.5 text-sm font-medium hover:bg-brand-700"
              >
                追加する
              </button>
            </form>
          </details>
        </div>

        {periods.length === 0 ? (
          <p className="text-sm text-slate-400">決算期間がまだありません。</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {periods.map((p) => (
              <a
                key={p.id}
                href={`/tasks?period=${p.id}`}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  selectedPeriod?.id === p.id
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-brand-300"
                }`}
              >
                {p.name}
              </a>
            ))}
          </div>
        )}
      </div>

      {selectedPeriod && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="font-semibold text-slate-700">{selectedPeriod.name}</h3>
              <p className="text-xs text-slate-400">
                期限: {formatDateInput(selectedPeriod.dueDate)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <PeriodStatusBadge status={selectedPeriod.status} />
              <form action={updatePeriodStatus}>
                <input type="hidden" name="periodId" value={selectedPeriod.id} />
                <AutoSubmitSelect
                  name="status"
                  defaultValue={selectedPeriod.status}
                  options={PERIOD_STATUS_OPTIONS}
                  className="border border-slate-200 rounded px-2 py-1 text-sm"
                />
              </form>
            </div>
          </div>

          <details>
            <summary className="cursor-pointer text-sm text-brand-600 font-medium list-none">
              ＋ タスクを追加
            </summary>
            <form action={createTask} className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-100 rounded-lg p-4 bg-slate-50">
              <input type="hidden" name="periodId" value={selectedPeriod.id} />
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-500">タスク名</label>
                <input name="title" required placeholder="例: 売掛金残高確認" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500">分類</label>
                <select name="category" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
                  {CATEGORY_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500">担当者</label>
                <input name="assignee" placeholder="例: 山田" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500">期限</label>
                <input type="date" name="dueDate" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500">関連取引先</label>
                <select name="partnerId" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
                  <option value="">(なし)</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-500">メモ</label>
                <input name="memo" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="bg-brand-600 text-white rounded px-4 py-1.5 text-sm font-medium hover:bg-brand-700">
                  追加する
                </button>
              </div>
            </form>
          </details>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                  <th className="py-2 pr-2">タスク</th>
                  <th className="py-2 pr-2">分類</th>
                  <th className="py-2 pr-2">担当</th>
                  <th className="py-2 pr-2">取引先</th>
                  <th className="py-2 pr-2">期限</th>
                  <th className="py-2 pr-2">ステータス</th>
                  <th className="py-2 pr-2"></th>
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      タスクがまだありません。
                    </td>
                  </tr>
                )}
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 pr-2 font-medium text-slate-700">
                      {t.title}
                      {t.memo && <p className="text-xs text-slate-400">{t.memo}</p>}
                    </td>
                    <td className="py-2 pr-2 text-slate-500">{TASK_CATEGORY_LABEL[t.category]}</td>
                    <td className="py-2 pr-2 text-slate-500">{t.assignee ?? "-"}</td>
                    <td className="py-2 pr-2 text-slate-500">{t.partner?.name ?? "-"}</td>
                    <td className="py-2 pr-2 text-slate-500">{formatDateInput(t.dueDate) || "-"}</td>
                    <td className="py-2 pr-2">
                      <form action={updateTaskStatus}>
                        <input type="hidden" name="taskId" value={t.id} />
                        <AutoSubmitSelect
                          name="status"
                          defaultValue={t.status}
                          options={TASK_STATUS_OPTIONS}
                          className="border border-slate-200 rounded px-2 py-1 text-xs"
                        />
                      </form>
                    </td>
                    <td className="py-2 pr-2 text-right">
                      <form action={deleteTask}>
                        <input type="hidden" name="taskId" value={t.id} />
                        <ConfirmSubmitButton
                          message="このタスクを削除しますか？"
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
      )}
    </div>
  );
}
