import { prisma } from "@/lib/prisma";
import { CHANNEL_KEYS, CHANNEL_STRATEGY, type ChannelKey } from "./channels";

// チャネル行が無ければ提案内容をもとに作成して返す
export async function ensureChannels() {
  const existing = await prisma.channel.findMany();
  const missing = CHANNEL_KEYS.filter((k) => !existing.some((c) => c.key === k));
  for (const key of missing) {
    const s = CHANNEL_STRATEGY[key];
    // 同時アクセスでも重複作成エラーにならないよう upsert
    await prisma.channel.upsert({
      where: { key },
      update: {},
      create: {
        key,
        displayName: s.displayName,
        purpose: s.role,
        targetPerMonth: s.targetPerMonth,
      },
    });
  }
  const all = missing.length ? await prisma.channel.findMany() : existing;
  return CHANNEL_KEYS.map((k) => all.find((c) => c.key === k)!) as {
    key: ChannelKey;
    displayName: string;
    profileUrl: string | null;
    handle: string | null;
    purpose: string | null;
    targetPerMonth: number;
    updatedAt: Date;
  }[];
}
