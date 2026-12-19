import Link from "next/link";

const links = [
  { href: "/", label: "ダッシュボード", icon: "📊" },
  { href: "/tasks", label: "決算タスク", icon: "✅" },
  { href: "/documents", label: "書類・証憑", icon: "📁" },
  { href: "/partners", label: "取引先マスタ", icon: "🏢" },
  { href: "/marketing", label: "発信戦略", icon: "📣" },
  { href: "/marketing/posts", label: "活動記録・投稿", icon: "📝" },
  { href: "/settings/sns", label: "SNS・HP連携", icon: "🌐" },
  { href: "/settings/moneyforward", label: "MoneyForward連携", icon: "🔗" },
];

export default function Sidebar() {
  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 min-h-screen">
      <div className="px-5 py-6 border-b border-slate-100">
        <p className="text-xs text-slate-400">決算サポート株式会社</p>
        <h1 className="text-lg font-bold text-slate-800 leading-tight">
          GrowthPassionPlanning
        </h1>
      </div>
      <nav className="p-3 space-y-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
          >
            <span aria-hidden>{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
