import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const runs = await prisma.ruleRunLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { rule: true },
  });
  return NextResponse.json(runs);
}
