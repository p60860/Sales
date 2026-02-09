import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildActions, evaluateConditions } from "@/lib/rule-engine";
import { actionsSchema, conditionsSchema, gmailEventSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsedEvent = gmailEventSchema.safeParse(payload);
  if (!parsedEvent.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsedEvent.error.flatten() },
      { status: 400 },
    );
  }

  const rules = await prisma.rule.findMany({
    where: { enabled: true, sourceApp: "gmail" },
  });

  const matchedRuleIds: string[] = [];
  const actions: Record<string, unknown[]> = {};

  await Promise.all(
    rules.map(async (rule) => {
      try {
        const conditions = conditionsSchema.parse(rule.conditionsJson);
        const actionDefs = actionsSchema.parse(rule.actionsJson);
        const matches = evaluateConditions(conditions, parsedEvent.data);
        const resolved = matches
          ? (buildActions(actionDefs, parsedEvent.data) as Record<string, unknown[]>)
          : {};
        if (matches) {
          matchedRuleIds.push(rule.id);
          Object.entries(resolved).forEach(([key, value]) => {
            if (!actions[key]) actions[key] = [];
            actions[key].push(...value);
          });
        }

        await prisma.ruleRunLog.create({
          data: {
            ruleId: rule.id,
            inputJson: parsedEvent.data,
            outputJson: resolved,
            status: matches ? "matched" : "not_matched",
          },
        });
      } catch (err) {
        await prisma.ruleRunLog.create({
          data: {
            ruleId: rule.id,
            inputJson: parsedEvent.data,
            outputJson: { error: (err as Error).message },
            status: "error",
          },
        });
      }
    }),
  );

  return NextResponse.json({ matchedRuleIds, actions });
}
