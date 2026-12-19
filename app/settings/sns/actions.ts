"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { MetaPage } from "@/lib/meta";

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || /^https?:\/\//.test(v), "URLは http(s):// から入力してください");

const channelSchema = z.object({
  key: z.enum(["INSTAGRAM", "FACEBOOK", "BLOG"]),
  profileUrl: optionalUrl,
  handle: z.string().trim().transform((v) => v || null),
  purpose: z.string().trim().transform((v) => v || null),
  targetPerMonth: z.coerce.number().int().min(0).max(100),
});

export async function updateChannel(formData: FormData) {
  const parsed = channelSchema.parse({
    key: formData.get("key"),
    profileUrl: formData.get("profileUrl") ?? "",
    handle: formData.get("handle") ?? "",
    purpose: formData.get("purpose") ?? "",
    targetPerMonth: formData.get("targetPerMonth") ?? 0,
  });
  const { key, ...data } = parsed;
  await prisma.channel.update({ where: { key }, data });
  revalidatePath("/settings/sns");
  revalidatePath("/marketing");
}

export async function selectMetaPage(formData: FormData) {
  const pageId = String(formData.get("pageId") ?? "");
  const conn = await prisma.metaConnection.findFirst();
  if (!conn) return;
  const pages = JSON.parse(conn.pagesJson) as MetaPage[];
  const page = pages.find((p) => p.id === pageId);
  if (!page) return;
  await prisma.metaConnection.update({
    where: { id: conn.id },
    data: {
      pageId: page.id,
      pageName: page.name,
      pageToken: page.access_token,
      igUserId: page.instagram_business_account?.id ?? null,
      igUsername: page.instagram_business_account?.username ?? null,
    },
  });
  revalidatePath("/settings/sns");
  revalidatePath("/marketing");
}
