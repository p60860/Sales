import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ruleSchema } from "@/lib/validation";

export async function GET() {
  const rules = await prisma.rule.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(rules);
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = ruleSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid rule", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.rule.create({
    data: {
      name: parsed.data.name,
      enabled: parsed.data.enabled,
      sourceApp: parsed.data.sourceApp,
      targetApp: parsed.data.targetApp,
      conditionsJson: parsed.data.conditionsJson,
      actionsJson: parsed.data.actionsJson,
    },
  });
  return NextResponse.json(created, { status: 201 });
}
