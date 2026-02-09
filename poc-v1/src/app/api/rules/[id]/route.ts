import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ruleSchema } from "@/lib/validation";
import { z } from "zod";

const updateSchema = ruleSchema.partial().extend({
  id: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const payload = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid rule update", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.rule.update({
    where: { id: params.id },
    data: parsed.data,
  });
  return NextResponse.json(updated);
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const rule = await prisma.rule.findUnique({ where: { id: params.id } });
  if (!rule) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(rule);
}
