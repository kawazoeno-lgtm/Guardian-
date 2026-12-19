export const PUBLICATION_STATUS_LABEL: Record<string, string> = {
  DRAFT: "下書き",
  READY: "投稿待ち",
  PUBLISHED: "投稿済み",
  SKIPPED: "見送り",
};

const STYLE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  READY: "bg-amber-100 text-amber-700",
  PUBLISHED: "bg-emerald-100 text-emerald-700",
  SKIPPED: "bg-slate-50 text-slate-400 line-through",
};

export function PublicationBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STYLE[status] ?? STYLE.DRAFT
      }`}
    >
      {PUBLICATION_STATUS_LABEL[status] ?? status}
    </span>
  );
}
