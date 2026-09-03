import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PeriodStatusBadge, TaskStatusBadge } from "@/components/StatusBadge";

function formatDate(d: Date | null | undefined) {
  if (!d) return "-";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export default async function DashboardPage() {
  const periods = await prisma.closingPeriod.findMany({
    include: { tasks: true },
    orderBy: { dueDate: "desc" },
  });

  const activePeriod =
    periods.find((p) => p.status === "IN_PROGRESS") ?? periods[0] ?? null;

  const allTasks = periods.flatMap((p) => p.tasks);
  const doneCount = allTasks.filter((t) => t.status === "DONE").length;
  const totalCount = allTasks.length;
  const progressRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const now = new Date();
  const upcoming = allTasks
    .filter((t) => t.status !== "DONE" && t.dueDate)
    .sort((a, b) => (a.dueDate!.getTime() - b.dueDate!.getTime()))
    .slice(0, 5);

  const overdueCount = allTasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now
  ).length;

  const pendingDocsCount = totalCount - doneCount;
  const documentCount = await prisma.document.count();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">ダッシュボード</h2>
        <p className="text-slate-500 text-sm mt-1">
          決算業務の進捗状況をひと目で確認できます。
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="現在の決算期間"
          value={activePeriod ? activePeriod.name : "未登録"}
          sub={activePeriod ? `期限 ${formatDate(activePeriod.dueDate)}` : ""}
        />
        <StatCard
          label="タスク進捗率"
          value={`${progressRate}%`}
          sub={`${doneCount} / ${totalCount} 件完了`}
        />
        <StatCard
          label="期限超過タスク"
          value={`${overdueCount} 件`}
          sub={overdueCount > 0 ? "至急対応してください" : "問題なし"}
          alert={overdueCount > 0}
        />
        <StatCard
          label="登録書類数"
          value={`${documentCount} 件`}
          sub={`未完了タスク ${pendingDocsCount} 件`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 mb-3">直近の期限タスク</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-400">期限が近いタスクはありません。</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((t) => (
                <li key={t.id} className="py-2 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-700">{t.title}</p>
                    <p className="text-slate-400 text-xs">
                      期限: {formatDate(t.dueDate)} {t.assignee ? `／担当: ${t.assignee}` : ""}
                    </p>
                  </div>
                  <TaskStatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/tasks"
            className="inline-block mt-4 text-sm text-brand-600 font-medium hover:underline"
          >
            すべてのタスクを見る →
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 mb-3">決算期間一覧</h3>
          {periods.length === 0 ? (
            <p className="text-sm text-slate-400">
              決算期間が登録されていません。`npm run db:seed` を実行するとサンプルデータが投入されます。
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {periods.slice(0, 5).map((p) => {
                const done = p.tasks.filter((t) => t.status === "DONE").length;
                return (
                  <li key={p.id} className="py-2 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-slate-700">{p.name}</p>
                      <p className="text-slate-400 text-xs">
                        {formatDate(p.startDate)} 〜 {formatDate(p.endDate)}(期限 {formatDate(p.dueDate)})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        {done}/{p.tasks.length}
                      </span>
                      <PeriodStatusBadge status={p.status} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  alert,
}: {
  label: string;
  value: string;
  sub?: string;
  alert?: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs text-slate-400">{label}</p>
      <p
        className={`text-2xl font-bold mt-1 ${
          alert ? "text-red-600" : "text-slate-800"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}
