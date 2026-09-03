"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const periodSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["MONTHLY", "YEARLY"]),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  dueDate: z.string().min(1),
});

export async function createPeriod(formData: FormData) {
  const parsed = periodSchema.parse({
    name: formData.get("name"),
    type: formData.get("type"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    dueDate: formData.get("dueDate"),
  });

  await prisma.closingPeriod.create({
    data: {
      name: parsed.name,
      type: parsed.type,
      startDate: new Date(parsed.startDate),
      endDate: new Date(parsed.endDate),
      dueDate: new Date(parsed.dueDate),
    },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
}

export async function updatePeriodStatus(formData: FormData) {
  const periodId = String(formData.get("periodId"));
  const status = String(formData.get("status"));
  await prisma.closingPeriod.update({
    where: { id: periodId },
    data: { status },
  });
  revalidatePath("/tasks");
  revalidatePath("/");
}

const taskSchema = z.object({
  periodId: z.string().min(1),
  title: z.string().min(1),
  category: z.enum([
    "SALES",
    "PURCHASE",
    "EXPENSE",
    "PAYROLL",
    "FIXED_ASSET",
    "TAX",
    "REPORT",
    "OTHER",
  ]),
  assignee: z.string().optional(),
  dueDate: z.string().optional(),
  partnerId: z.string().optional(),
  memo: z.string().optional(),
});

export async function createTask(formData: FormData) {
  const parsed = taskSchema.parse({
    periodId: formData.get("periodId"),
    title: formData.get("title"),
    category: formData.get("category") || "OTHER",
    assignee: formData.get("assignee") || undefined,
    dueDate: formData.get("dueDate") || undefined,
    partnerId: formData.get("partnerId") || undefined,
    memo: formData.get("memo") || undefined,
  });

  await prisma.closingTask.create({
    data: {
      periodId: parsed.periodId,
      title: parsed.title,
      category: parsed.category,
      assignee: parsed.assignee || null,
      dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
      partnerId: parsed.partnerId || null,
      memo: parsed.memo || null,
    },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
}

export async function updateTaskStatus(formData: FormData) {
  const taskId = String(formData.get("taskId"));
  const status = String(formData.get("status"));
  await prisma.closingTask.update({
    where: { id: taskId },
    data: { status },
  });
  revalidatePath("/tasks");
  revalidatePath("/");
}

export async function deleteTask(formData: FormData) {
  const taskId = String(formData.get("taskId"));
  await prisma.closingTask.delete({ where: { id: taskId } });
  revalidatePath("/tasks");
  revalidatePath("/");
}
