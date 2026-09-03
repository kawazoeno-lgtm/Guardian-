"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const partnerSchema = z.object({
  name: z.string().min(1),
  kana: z.string().optional(),
  type: z.string().min(1),
  contactName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  memo: z.string().optional(),
});

export async function createPartner(formData: FormData) {
  const parsed = partnerSchema.parse({
    name: formData.get("name"),
    kana: formData.get("kana") || undefined,
    type: formData.get("type") || "取引先",
    contactName: formData.get("contactName") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    memo: formData.get("memo") || undefined,
  });

  await prisma.partner.create({
    data: {
      name: parsed.name,
      kana: parsed.kana || null,
      type: parsed.type,
      contactName: parsed.contactName || null,
      email: parsed.email || null,
      phone: parsed.phone || null,
      memo: parsed.memo || null,
    },
  });

  revalidatePath("/partners");
}

export async function deletePartner(formData: FormData) {
  const id = String(formData.get("id"));
  await prisma.partner.delete({ where: { id } });
  revalidatePath("/partners");
}
