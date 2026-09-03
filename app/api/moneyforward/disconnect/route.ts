import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  await prisma.mfConnection.deleteMany({});
  const url = new URL("/settings/moneyforward", req.url);
  return NextResponse.redirect(url, { status: 303 });
}
