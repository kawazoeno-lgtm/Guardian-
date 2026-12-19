import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  await prisma.metaConnection.deleteMany({});
  return NextResponse.redirect(new URL("/settings/sns", req.url), { status: 303 });
}
