import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MONTHLY_CHECKLIST: { title: string; category: any }[] = [
  { title: "現金・預金残高の確認", category: "OTHER" },
  { title: "売掛金残高の確認・消込", category: "SALES" },
  { title: "買掛金残高の確認・消込", category: "PURCHASE" },
  { title: "経費精算の締め処理", category: "EXPENSE" },
  { title: "給与仕訳の計上", category: "PAYROLL" },
  { title: "減価償却費の計上", category: "FIXED_ASSET" },
  { title: "消費税の中間チェック", category: "TAX" },
  { title: "月次試算表の作成", category: "REPORT" },
];

async function main() {
  const existing = await prisma.closingPeriod.count();
  if (existing > 0) {
    console.log("既にデータが存在するためシードをスキップします。");
    return;
  }

  const partner1 = await prisma.partner.create({
    data: { name: "株式会社サンプル商事", type: "得意先", contactName: "佐藤様" },
  });
  const partner2 = await prisma.partner.create({
    data: { name: "有限会社テスト工業", type: "仕入先", contactName: "鈴木様" },
  });

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0);
  const dueDate = new Date(year, month + 1, 10);

  const period = await prisma.closingPeriod.create({
    data: {
      name: `${year}年${month + 1}月度 月次決算`,
      type: "MONTHLY",
      startDate,
      endDate,
      dueDate,
      status: "IN_PROGRESS",
    },
  });

  await prisma.closingTask.createMany({
    data: MONTHLY_CHECKLIST.map((item, i) => ({
      periodId: period.id,
      title: item.title,
      category: item.category,
      status: i < 2 ? "DONE" : i < 4 ? "IN_PROGRESS" : "NOT_STARTED",
      assignee: i % 2 === 0 ? "山田" : "田中",
      dueDate: new Date(year, month + 1, 5 + i),
      partnerId: item.category === "SALES" ? partner1.id : item.category === "PURCHASE" ? partner2.id : null,
    })),
  });

  console.log("サンプルデータを投入しました。");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
