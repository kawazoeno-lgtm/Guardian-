"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

export async function uploadDocument(formData: FormData) {
  const file = formData.get("file") as File | null;
  const periodId = String(formData.get("periodId") || "") || null;
  const taskId = String(formData.get("taskId") || "") || null;
  const uploadedBy = String(formData.get("uploadedBy") || "") || null;

  if (!file || file.size === 0) {
    throw new Error("ファイルを選択してください");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const safeName = file.name.replace(/[/\\]/g, "_");
  const storedName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, storedName), buffer);

  await prisma.document.create({
    data: {
      fileName: file.name,
      filePath: storedName,
      mimeType: file.type || null,
      size: file.size,
      periodId,
      taskId,
      uploadedBy,
    },
  });

  revalidatePath("/documents");
  revalidatePath("/");
}

export async function deleteDocument(formData: FormData) {
  const id = String(formData.get("id"));
  const doc = await prisma.document.findUnique({ where: { id } });
  if (doc) {
    await unlink(path.join(UPLOAD_DIR, doc.filePath)).catch(() => {});
    await prisma.document.delete({ where: { id } });
  }
  revalidatePath("/documents");
  revalidatePath("/");
}
