const TASK_STATUS_LABEL: Record<string, string> = {
  NOT_STARTED: "未着手",
  IN_PROGRESS: "進行中",
  IN_REVIEW: "確認中",
  DONE: "完了",
};

const TASK_STATUS_STYLE: Record<string, string> = {
  NOT_STARTED: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  IN_REVIEW: "bg-blue-100 text-blue-700",
  DONE: "bg-emerald-100 text-emerald-700",
};

export function TaskStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        TASK_STATUS_STYLE[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {TASK_STATUS_LABEL[status] ?? status}
    </span>
  );
}

const PERIOD_STATUS_LABEL: Record<string, string> = {
  OPEN: "未着手",
  IN_PROGRESS: "決算中",
  CLOSED: "確定済み",
};

const PERIOD_STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  CLOSED: "bg-emerald-100 text-emerald-700",
};

export function PeriodStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        PERIOD_STATUS_STYLE[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {PERIOD_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export const TASK_CATEGORY_LABEL: Record<string, string> = {
  SALES: "売上",
  PURCHASE: "仕入",
  EXPENSE: "経費",
  PAYROLL: "給与",
  FIXED_ASSET: "固定資産",
  TAX: "税務",
  REPORT: "報告書",
  OTHER: "その他",
};
