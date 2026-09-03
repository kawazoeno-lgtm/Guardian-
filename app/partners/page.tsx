import { prisma } from "@/lib/prisma";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { createPartner, deletePartner } from "./actions";

export default async function PartnersPage() {
  const partners = await prisma.partner.findMany({
    include: { _count: { select: { tasks: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">取引先マスタ</h2>
        <p className="text-slate-500 text-sm mt-1">
          決算業務に関連する取引先の情報を管理します。
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 mb-3">取引先を追加</h3>
        <form action={createPartner} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-500">名称</label>
            <input name="name" required className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">フリガナ</label>
            <input name="kana" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">区分</label>
            <select name="type" className="w-full border border-slate-200 rounded px-2 py-1 text-sm">
              <option value="取引先">取引先</option>
              <option value="得意先">得意先</option>
              <option value="仕入先">仕入先</option>
              <option value="金融機関">金融機関</option>
              <option value="その他">その他</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500">担当者名</label>
            <input name="contactName" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">メールアドレス</label>
            <input name="email" type="email" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">電話番号</label>
            <input name="phone" className="w-full border border-slate-200 rounded px-2 py-1 text-sm" />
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
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 mb-3">取引先一覧</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                <th className="py-2 pr-2">名称</th>
                <th className="py-2 pr-2">区分</th>
                <th className="py-2 pr-2">担当者</th>
                <th className="py-2 pr-2">連絡先</th>
                <th className="py-2 pr-2">関連タスク数</th>
                <th className="py-2 pr-2"></th>
              </tr>
            </thead>
            <tbody>
              {partners.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    取引先がまだ登録されていません。
                  </td>
                </tr>
              )}
              {partners.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-2 pr-2 font-medium text-slate-700">
                    {p.name}
                    {p.kana && <p className="text-xs text-slate-400">{p.kana}</p>}
                  </td>
                  <td className="py-2 pr-2 text-slate-500">{p.type}</td>
                  <td className="py-2 pr-2 text-slate-500">{p.contactName ?? "-"}</td>
                  <td className="py-2 pr-2 text-slate-500">
                    {p.email && <div>{p.email}</div>}
                    {p.phone && <div>{p.phone}</div>}
                    {!p.email && !p.phone && "-"}
                  </td>
                  <td className="py-2 pr-2 text-slate-500">{p._count.tasks}</td>
                  <td className="py-2 pr-2 text-right">
                    <form action={deletePartner}>
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmSubmitButton
                        message="この取引先を削除しますか？"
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
